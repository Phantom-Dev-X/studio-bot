import { createPostgresAuthState } from './authState.js'
import makeWASocket from '@whiskeysockets/baileys'
import { attachSessionEvents } from './sessionEvents.js'
import { attachPairingListener } from './pairing.js'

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



export async function prepareSession(sessionId) {
    const session = {
        id: sessionId,
        status: 'preparing',
        auth: null,
    }

    // Register first so this process rejects a duplicate session ID.
    addSession(sessionId, session)

    try {
        session.auth = await createPostgresAuthState(sessionId)
        session.status = 'ready'

        return session
    } catch (error) {
        // Remove the entry if preparation fails.
        removeSession(sessionId)
        throw error
    }
}


export async function startSession(sessionId, options = {}, dependencies = {}) {
    const session = await prepareSession(sessionId)

    try {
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

        return session
    } catch (error) {
        removeSession(sessionId)
        throw error
    }
}