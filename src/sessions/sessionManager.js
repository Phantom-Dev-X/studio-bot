import { createPostgresAuthState } from './authState.js'
import makeWASocket, { DisconnectReason } from '@whiskeysockets/baileys'
import { attachSessionEvents } from './sessionEvents.js'
import { attachPairingListener } from './pairing.js'
import { findSessionById } from './session.repository.ts'
import pino from 'pino'

const sessions = new Map()

export function addSession(sessionId, session) {
    if (sessions.has(sessionId)) {
        throw new Error('This session is already running')
    }

    sessions.set(sessionId, session)
}

export function getSession(sessionId) {
    return sessions.get(sessionId)
}

export function removeSession(sessionId) {
    sessions.delete(sessionId)
}
// Stop a running session for good. Used when an employee is removed.
// Deleting it from the map first means the restart logic ignores the close.
export function endSession(sessionId) {
    const session = sessions.get(sessionId)

    if (!session) {
        return
    }

    sessions.delete(sessionId)

    Promise.resolve()
        .then(() => session.socket?.end(new Error('Session removed')))
        .catch(() => console.error('Could not close a removed session.'))
}



export async function prepareSession(sessionId) {
    const session = {
        id: sessionId,
        status: 'preparing',
        auth: null,

        // Who this session works for, and what it is allowed to do.
        // Filled from bot_private.sessions and never from the browser or the chat.
        sellerId: null,
        role: null,
        permissions: [],
        authorizationStatus: null,
    }

    // Register first so this process rejects a duplicate session ID.
    addSession(sessionId, session)

    try {
        const record = await findSessionById(sessionId)

        if (!record) {
            throw new Error(
                `No bot session metadata for "${sessionId}". Link it to a seller first.`,
            )
        }

        // Who may come online: active employees and demoted ones (they still
        // chat with the bot, just without business permissions). Anything
        // else — pending, or a status we do not know — fails closed.
        const startable =
            record.authorizationStatus === 'active' ||
            record.authorizationStatus === 'revoked'

        if (!startable) {
            throw new Error(
                `Session "${sessionId}" is "${record.authorizationStatus}", so it does not start.`,
            )
        }

        session.sellerId = record.sellerId
        session.role = record.role
        session.permissions = record.permissions
        session.authorizationStatus = record.authorizationStatus

        session.auth = await createPostgresAuthState(sessionId)
        session.status = 'ready'

        return session
    } catch (error) {
        // Remove the entry if preparation fails.
        removeSession(sessionId)
        throw error
    }
}


function openSessionSocket(session, options = {}, dependencies = {}) {
    const isLinked = session.auth.state.creds.registered

    if (!isLinked) {
        if (
            !options.phoneNumber ||
            typeof options.onCode !== 'function' ||
            typeof options.onError !== 'function'
        ) {
            throw new Error('Pairing details are required for an unlinked session')
        }
    }

    const createSocket = dependencies.createSocket ?? makeWASocket

    const socket = createSocket({
        auth: session.auth.state,
        logger: pino({ level: 'silent' }),
    })
    session.socket = socket

    if (!isLinked) {
        attachPairingListener(
            session,
            options.phoneNumber,
            options.onCode,
            options.onError,
        )
    }

    session.events = attachSessionEvents(socket, session)
    let restartRequested = false

    // socket.ev.on('connection.update', ({ connection }) => {
    //     // Ignore events from an old socket or a removed session.
    //     if (session.socket !== socket || getSession(session.id) !== session) {
    //         return
    //     }

    //     if (connection === 'open') {
    //         session.restartAttempts = 0
    //         return
    //     }

    //     if (
    //         connection !== 'close' ||
    //         session.disconnectKind !== 'restart-required' ||
    //         session.status !== 'disconnected' ||
    //         restartRequested
    //     ) {
    //         return
    //     }

    //     restartRequested = true
    //     session.restartAttempts = (session.restartAttempts ?? 0) + 1

    //     if (session.restartAttempts > 3) {
    //         session.status = 'restart-error'
    //         console.error('Session restart limit reached.')
    //         return
    //     }

    //     restartSession(session.id, options, dependencies).catch(() => {
    //         console.error('Could not restart the session.')
    //     })
    // })

    return session
}

export async function startSession(sessionId, options = {}, dependencies = {}) {
    const session = await prepareSession(sessionId)

    try {
        return openSessionSocket(session, options, dependencies)
    } catch (error) {
        removeSession(sessionId)
        throw error
    }
}



export async function restartSession(sessionId, options = {}, dependencies = {}) {
    const session = getSession(sessionId)

    if (!session) {
        throw new Error('Session not found')
    }

    if (
        session.status !== 'disconnected' ||
        session.disconnectKind !== 'restart-required'
    ) {
        throw new Error('Session is not ready for a restart')
    }

    const previousEvents = session.events
    session.status = 'restarting'

    try {
        await previousEvents.waitForCredentialSaves()

        if (getSession(sessionId) !== session) {
            throw new Error('Session was removed during restart')
        }

        return openSessionSocket(session, options, dependencies)
    } catch (error) {
        if (session.status !== 'auth-error') {
            session.status = 'restart-error'
        }

        throw error
    }
}



// The pairing door. Normal startup refuses a pending row; this one requires it.
export async function startPairingSession(
    sessionId,
    phoneNumber,
    onCode,
    onError,
    onPaired,
) {
    const record = await findSessionById(sessionId)

    if (!record) {
        throw new Error(`No bot session metadata for "${sessionId}".`)
    }

    if (record.authorizationStatus !== 'pending') {
        throw new Error(
            `Session "${sessionId}" is "${record.authorizationStatus}", not pending.`,
        )
    }

    const session = {
        id: sessionId,
        status: 'pairing',
        auth: null,
        sellerId: record.sellerId,
        role: record.role,
        permissions: record.permissions,
        authorizationStatus: record.authorizationStatus,
        whatsappId: record.whatsappId,
    }

    addSession(sessionId, session)

    let activationAsked = false
    let reconnects = 0

    try {
        // Created once: every socket below shares this credentials object.
        session.auth = await createPostgresAuthState(sessionId)

        // A pairing socket is told to restart at the exact moment the phone
        // accepts the code (statusCode 515). Reconnect, or the pairing is
        // dropped: the row stays "code_ready" and the sweep later deletes a
        // session that is holding real credentials.
        const openSocket = () => {
            session.socket = makeWASocket({
                auth: session.auth.state,
                logger: pino({ level: 'silent' }),
            })

            session.events = attachSessionEvents(session.socket, session)

            // Reuses the listener that already works: waits for the QR event,
            // requests a pairing code, hands it to onCode.
            attachPairingListener(session, phoneNumber, onCode, onError)

            // The phone entered the code. The socket is live now — hand it back
            // so the caller can activate the row and send the welcome.
            if (typeof onPaired === 'function') {
                session.socket.ev.on('connection.update', ({ connection }) => {
                    if (connection !== 'open') {
                        return
                    }

                    if (!session.auth.state.creds.registered) {
                        return
                    }

                    // 'open' can fire more than once. Only activate once.
                    if (activationAsked) {
                        return
                    }

                    activationAsked = true

                    Promise.resolve(onPaired(session)).catch((error) => {
                        console.error('Could not activate the paired session.', error)
                    })
                })
            }

            session.socket.ev.on(
                'connection.update',
                ({ connection, lastDisconnect }) => {
                    if (connection !== 'close') {
                        return
                    }

                    const reason = lastDisconnect?.error?.output?.statusCode

                    // Only "restart required" is worth another attempt. A
                    // logged-out socket must not loop forever.
                    if (reason !== DisconnectReason.restartRequired) {
                        return
                    }

                    if (reconnects >= 3) {
                        console.error('Gave up reconnecting the pairing socket.')
                        return
                    }

                    reconnects += 1
                    console.log(`Reconnecting the pairing socket (${reconnects}/3).`)

                    // Two sockets holding the same credentials is what makes
                    // WhatsApp unlink a device, so close this one first.
                    try {
                        session.socket?.end?.(new Error('restart required'))
                    } catch {
                        // already closed — nothing to do
                    }

                    openSocket()
                },
            )
        }

        openSocket()

        return session
    } catch (error) {
        removeSession(sessionId)
        throw error
    }
}