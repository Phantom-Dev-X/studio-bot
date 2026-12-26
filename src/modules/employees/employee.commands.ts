import type { CommandSession } from '../../sessions/session.types.ts'
import { findActiveSessionsBySeller } from '../../sessions/session.repository.ts'
import {
    formatEmployeeList,
    formatSudoQuestion,
    formatSudoConfirmed,
    formatSudoAlreadyConnected,
    formatSudoOwnNumber,
    formatSudoTimeout
} from './employee.formatter.ts'
import {
    starterPermissions,
    advancedPermissions,
} from '../../permissions/permission.presets.ts'
import type { Permission } from '../../permissions/permission.types.ts'

// How long we wait for an answer before forgetting the question.
const SUDO_TIMEOUT_MS = 5 * 60 * 1000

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

    if (answer === 'cancel') {
        delete session.pendingSetup
        return 'Setup cancelled. Nothing was saved.'
    }

    const pack = packFromAnswer(answer)

    if (!pack) {
        return 'Reply 1 for Starter, 2 for Advanced — or cancel.'
    }

    delete session.pendingSetup

    return formatSudoConfirmed(pending.phoneNumber, pack.name, pack.permissions)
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

        delete session.pendingSetup

        session.socket
            ?.sendMessage(session.chatId, { text: formatSudoTimeout() })
            .catch(() => console.error('Could not send the timeout message.'))
    }, ms)

    timer.unref?.()
}