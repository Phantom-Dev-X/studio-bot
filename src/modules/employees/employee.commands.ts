import { randomUUID } from 'node:crypto'
import {
    activatePendingSession,
    createPendingSession,
    findActiveSessionsBySeller,
    findFreeSlot,
    findPendingSessionsBySeller,
    revokeSession,
    deletePendingSession
} from '../../sessions/session.repository.ts'
import type { CommandSession } from '../../sessions/session.types.ts'
import {
    startPairingSession,
    endSession,
    getSession,
} from '../../sessions/sessionManager.js'
import {
    formatEmployeeList,
    formatSudoQuestion,
    formatSudoAlreadyConnected,
    formatSudoOwnNumber,
    formatSudoTimeout,
    formatSudoSaved,
    formatEmployeeWelcome,
    formatEmployeeConnected,
    formatEmployeeRemoved,
    formatEmployeeRemovedNotice,
    formatPairingExpired
} from './employee.formatter.ts'
import {
    starterPermissions,
    advancedPermissions,
} from '../../permissions/permission.presets.ts'
import type { Permission } from '../../permissions/permission.types.ts'
// How long we wait for an answer before forgetting the question.
const SUDO_TIMEOUT_MS = 5 * 60 * 1000
// How long we wait for someone to actually enter the pairing code.
const PAIRING_TIMEOUT_MS = 10 * 60 * 1000
// No regex: spread the string into characters, check each one.
function isAllDigits(value: string): boolean {
    return [...value].every((character) => character >= '0' && character <= '9')
}

function packFromAnswer(
    answer: string,
): { name: string; permissions: Permission[] } | null {
    if (answer === '1') return { name: 'Starter', permissions: starterPermissions }
    if (answer === '2') return { name: 'Advanced', permissions: advancedPermissions }
    return null
}

export async function employees(session: CommandSession): Promise<string> {
    if (session.role !== 'primary') {
        return '⛔ Only the primary account can see connected accounts.'
    }

    const rows = await findActiveSessionsBySeller(session.sellerId)

    return formatEmployeeList(rows)
}

export async function sudo(
    args: string[],
    session: CommandSession,
): Promise<string> {
    if (session.role !== 'primary') {
        return '⛔ Only the primary account can add employees.'
    }

    const number = args[0]

    if (!number) {
        return 'Usage: .sudo 2348012345678'
    }

    if (!isAllDigits(number) || number.length < 10 || number.length > 15) {
        return 'That does not look like a phone number. Digits only, with country code.'
    }

    // One read of the store's active accounts answers two questions at once:
    // is this our own number, and is it already an employee?
    const active = await findActiveSessionsBySeller(session.sellerId)
    const taken = active.find((row) => row.whatsapp_id?.split('@')[0] === number)

    if (taken?.role === 'primary') {
        return formatSudoOwnNumber()
    }

    if (taken) {
        return formatSudoAlreadyConnected(number)
    }


    // Do we have room? Checking now saves the whole pairing dance.
    const freeSlot = await findFreeSlot(session.sellerId)

    if (!freeSlot) {
        return '⚠️ All 3 slots are full. Remove an employee first.'
    }

    // Is this number already half-way through pairing? Then do not open a
    // second socket for it — finish or cancel the first one.
    const pendingRows = await findPendingSessionsBySeller(session.sellerId)
    const alreadyPending = pendingRows.find(
        (row) => row.whatsapp_id?.split('@')[0] === number,
    )

    if (alreadyPending) {
        return `⏳ ${number} is already waiting for a pairing code.`
    }


    const askedAt = Date.now()
    session.pendingSetup = { phoneNumber: number, startedAt: askedAt, chatId: session.chatId ?? '' }

    scheduleSudoTimeout(session, askedAt)

    return formatSudoQuestion(number)
}

// Returns a reply if this text answers an open question, or null if there is none.
export async function continueSudo(
    text: string,
    session: CommandSession,
): Promise<string | null> {
    const pending = session.pendingSetup

    if (!pending) {
        return null
    }
    // Only answer in the chat where the question was asked.
    if (pending.chatId !== session.chatId) {
        return null
    }

    if (Date.now() - pending.startedAt > SUDO_TIMEOUT_MS) {
        delete session.pendingSetup
        return formatSudoTimeout()
    }

    const answer = text.trim().toLowerCase()
    // A fresh .sudo replaces this question instead of being a wrong answer.
    if (answer.startsWith('.sudo')) {
        delete session.pendingSetup
        return sudo(answer.split(' ').slice(1), session)
    }
    if (answer === 'cancel') {
        delete session.pendingSetup
        return 'Setup cancelled. Nothing was saved.'
    }

    const pack = packFromAnswer(answer)

    if (!pack) {
        return 'Reply 1 for Starter, 2 for Advanced — or cancel.'
    }

    // A fresh random id: this employee is a separate session with its own creds.
    const sessionId = randomUUID()

    await createPendingSession(
        sessionId,
        session.sellerId,
        'secondary',
        pack.permissions,
        `${pending.phoneNumber}@s.whatsapp.net`,
    )

    delete session.pendingSetup

    // Remember where the code should go: this callback fires later, and by then
    // you may have messaged in a different chat.
    const replyTo = session.chatId

    try {
        const pairing = await startPairingSession(
            sessionId,
            pending.phoneNumber,
            (code: number) => {
                session.socket?.sendMessage(replyTo, {
                    text: `🔗 Pairing code for ${pending.phoneNumber}: *${code}*\n\nThey enter it in WhatsApp → Linked devices → Link with phone number.`,
                })
            },
            (error: { message: string }) => {
                session.socket?.sendMessage(replyTo, {
                    text: `⚠️ Could not get a pairing code: ${error.message}`,
                })
            },
            async (paired: any) => {
                const slot = await findFreeSlot(session.sellerId)

                if (!slot) {
                    await session.socket?.sendMessage(replyTo, {
                        text: '⚠️ All 3 slots are full. Remove an employee first.',
                    })
                    return
                }

                const jid = paired.auth.state.creds.me?.id

                if (!jid) {
                    throw new Error('The paired socket has no WhatsApp id')
                }

                await activatePendingSession(sessionId, jid, slot)

                // The socket is already live and reading messages.
                // Flip the status and this employee works right away.
                paired.authorizationStatus = 'active'

                await paired.socket?.sendMessage(
                    `${pending.phoneNumber}@s.whatsapp.net`,
                    { text: formatEmployeeWelcome(slot) },
                )

                await session.socket?.sendMessage(replyTo, {
                    text: formatEmployeeConnected(pending.phoneNumber, slot),
                })
            },
        )
        schedulePairingTimeout(pairing, sessionId, session, replyTo)
    } catch (error: any) {
        console.error('Could not start pairing:', error)
        return `⚠️ Saved, but pairing did not start: ${error.message}`
    }

    return formatSudoSaved(pending.phoneNumber, pack.name, sessionId)
}


// Speaks up on its own when nobody answers, instead of waiting for the next message.
export function scheduleSudoTimeout(
    session: CommandSession,
    askedAt: number,
    ms = SUDO_TIMEOUT_MS,
): void {
    const timer = setTimeout(() => {
        // Only fire if the same question is still open.
        if (session.pendingSetup?.startedAt !== askedAt) {
            return
        }

        // Answer in the chat that asked, even if we have moved on since.
        const askedIn = session.pendingSetup.chatId

        delete session.pendingSetup

        session.socket
            ?.sendMessage(askedIn, { text: formatSudoTimeout() })
            .catch(() => console.error('Could not send the timeout message.'))
    }, ms)

    timer.unref?.()
}

export async function removeEmployee(
    args: string[],
    session: CommandSession,
): Promise<string> {
    if (session.role !== 'primary') {
        return '⛔ Only the primary account can remove employees.'
    }

    const target = args[0]

    if (!target) {
        return 'Usage: .removeemployee 2348012345678 — or .removeemployee 2'
    }

    const rows = await findActiveSessionsBySeller(session.sellerId)

    // One character is a slot number, anything longer is a phone number.
    const match =
        target.length === 1
            ? rows.find((row) => String(row.slot) === target)
            : rows.find((row) => row.whatsapp_id?.split('@')[0] === target)

    if (!match) {
        return `No connected account matches ${target}.`
    }

    if (match.role === 'primary') {
        return '⛔ The primary account cannot be removed.'
    }

    await revokeSession(match.session_id)

    const number = match.whatsapp_id?.split('@')[0] ?? 'unknown number'
    const running = getSession(match.session_id)

    if (running) {
        running.authorizationStatus = 'revoked'

        // Tell them first. Once the socket closes we have no way to reach them.
        try {
            await running.socket?.sendMessage(match.whatsapp_id, {
                text: formatEmployeeRemovedNotice(),
            })
        } catch (error) {
            console.error('Could not tell the demoted employee.', error)
        }
    }

    return formatEmployeeRemoved(number, match.slot ?? 0)
}









// A pairing nobody finished. Close the socket, throw the row away, and say so.
export function schedulePairingTimeout(
    paired: any,
    sessionId: string,
    session: CommandSession,
    replyTo: string | undefined,
    ms = PAIRING_TIMEOUT_MS,
): void {
    const timer = setTimeout(() => {
        // They entered the code in time — nothing to clean up.
        if (paired.authorizationStatus === 'active') {
            return
        }

        endSession(sessionId)

        deletePendingSession(sessionId).catch(() => {
            console.error('Could not delete the abandoned session row.')
        })

        session.socket
            ?.sendMessage(replyTo, { text: formatPairingExpired() })
            .catch(() => console.error('Could not send the pairing timeout message.'))
    }, ms)

    timer.unref?.()
}