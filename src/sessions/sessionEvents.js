import { handleMessage } from '../messages/messageHandler.js'
import { classifyDisconnect } from './disconnect.js'

// Only display message text when explicitly enabled for a private debugging session.
function getText(message) {
    let content = message.message
    for (let depth = 0; depth < 4 && content; depth++) {
        const nested = content.ephemeralMessage?.message
            ?? content.viewOnceMessage?.message
            ?? content.viewOnceMessageV2?.message
            ?? content.viewOnceMessageV2Extension?.message
            ?? content.documentWithCaptionMessage?.message
        if (!nested) break
        content = nested
    }

    const text = content?.conversation
        ?? content?.extendedTextMessage?.text
        ?? content?.imageMessage?.caption
        ?? content?.videoMessage?.caption
        ?? content?.documentMessage?.caption

    return typeof text === 'string' ? text.slice(0, 160) : undefined
}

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
        const text = getText(message)
        if (text !== undefined) details.text = text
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

    socket.ev.on('messages.upsert', ({ type, messages }) => {
        for (const message of messages) {
            const sequence = ++messageSequence
            const details = describeMessage(message, type, sequence)

            if (type !== 'notify') {
                logMessage(details, { outcome: 'ignored', reason: 'not-notify' })
                continue
            }

            if (saveFailed) {
                logMessage(details, { outcome: 'ignored', reason: 'credential-save-failed' })
                continue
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