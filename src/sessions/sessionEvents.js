import { getMessageText, handleMessage } from '../messages/messageHandler.js'
import { classifyDisconnect } from './disconnect.js'

function describeMessage(message, type, sequence) {
    const chatId = message.key?.remoteJid
    const chatType = chatId?.endsWith('@g.us')
        ? 'group'
        : chatId?.endsWith('@s.whatsapp.net') || chatId?.endsWith('@lid')
            ? 'individual'
            : 'other'

    const details = {
        sequence,
        type,
        chatType,
        fromMe: message.key?.fromMe ?? null,
        hasContent: Boolean(message.message),
    }

    if (process.env.DEBUG_MESSAGE_TEXT === 'true') {
        const text = getMessageText(message)
        if (text !== undefined) details.text = text.slice(0, 160)
    }

    return details
}

function logMessage(details, result) {
    console.log('[message]', { ...details, ...result })
}

export function attachSessionEvents(socket, session) {
    let saveQueue = Promise.resolve()
    let saveFailed = false

    socket.ev.on('creds.update', () => {
        if (saveFailed) {
            return
        }

        saveQueue = saveQueue.then(() => session.auth.saveCreds())

        saveQueue.catch(() => {
            if (!saveFailed) {
                saveFailed = true
                session.status = 'auth-error'
                console.error('Could not save session credentials.')
                Promise.resolve()
                    .then(() => socket.end(new Error('Credential persistence failed')))
                    .catch(() => {
                        console.error('Could not stop the socket after the save failure.')
                    })
            }
        })
    })

    socket.ev.on('connection.update', (update) => {
        const { connection } = update

        if (connection === 'open') {
            if (!saveFailed) {
                session.status = 'connected'
            }

            console.log('WhatsApp session connected.')
        }

        if (connection === 'close') {
            const reason = update.lastDisconnect?.error?.output?.statusCode

            session.disconnectReason = reason ?? null
            session.disconnectKind = classifyDisconnect(session.disconnectReason)

            if (!saveFailed) {
                session.status = 'disconnected'
            }

            console.log('WhatsApp session disconnected.')
        }
    })

    let messageSequence = 0
    const listeningSince = Date.now()
    const seenMessageIds = new Set()
    const maxSeenMessages = 5000

    socket.ev.on('messages.upsert', ({ type, messages }) => {
        for (const message of messages) {
            const sequence = ++messageSequence
            const details = describeMessage(message, type, sequence)

            if (type !== 'notify' && type !== 'append') {
                logMessage(details, { outcome: 'ignored', reason: 'unsupported-event-type' })
                continue
            }

            if (saveFailed) {
                logMessage(details, { outcome: 'ignored', reason: 'credential-save-failed' })
                continue
            }

            if (type === 'append') {
                // Appended events can contain old history. Only consider messages
                // timestamped near the current running session, not old history.
                const rawTimestamp = message.messageTimestamp
                const seconds = typeof rawTimestamp?.toNumber === 'function'
                    ? rawTimestamp.toNumber()
                    : Number(rawTimestamp)
                const timestampMs = seconds * 1000
                const now = Date.now()

                if (!Number.isFinite(timestampMs) || timestampMs < listeningSince - 1000 || timestampMs > now + 10000) {
                    logMessage(details, { outcome: 'ignored', reason: 'append-not-current' })
                    continue
                }
            }

            const text = getMessageText(message)
            if (text?.startsWith('.')) {
                const id = message.key?.id
                const chatId = message.key?.remoteJid
                if (!id || !chatId) {
                    logMessage(details, { outcome: 'ignored', reason: 'missing-message-id' })
                    continue
                }

                // In-memory deduplication covers duplicates while this socket lives.
                const identity = JSON.stringify([chatId, id, message.key?.participant ?? '', message.key?.fromMe ?? false])
                if (seenMessageIds.has(identity)) {
                    logMessage(details, { outcome: 'ignored', reason: 'duplicate' })
                    continue
                }
                seenMessageIds.add(identity)
                if (seenMessageIds.size > maxSeenMessages) {
                    seenMessageIds.delete(seenMessageIds.values().next().value)
                }
            }

            // Log that a reply is being considered before the async send starts.
            logMessage(details, { outcome: 'processing' })

            handleMessage(socket, message)
                .then((result) => {
                    logMessage(details, result)
                })
                .catch((error) => {
                    // Raw errors can contain message content or phone numbers.
                    const errorName = typeof error?.name === 'string'
                        ? error.name.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60)
                        : 'Error'
                    logMessage(details, { outcome: 'failed', reason: 'message-handler-error', errorName })
                })
        }
    })

    return {
        waitForCredentialSaves: () => saveQueue,
    }
}