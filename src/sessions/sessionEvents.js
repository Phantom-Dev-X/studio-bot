import { handleMessage } from '../messages/messageHandler.js'
import { classifyDisconnect } from './disconnect.js'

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

    socket.ev.on('messages.upsert', ({ type, messages }) => {
        console.log('Message event:', {
            type,
            messages: messages.map((message) => {
                const chatId = message.key?.remoteJid

                return {
                    fromMe: message.key?.fromMe ?? null,
                    hasContent: Boolean(message.message),
                    chatType: chatId?.endsWith('@g.us')
                        ? 'group'
                        : chatId?.endsWith('@s.whatsapp.net') || chatId?.endsWith('@lid')
                            ? 'individual'
                            : 'other',
                }
            }),
        })
        console.log('Message event:', {
            type,
            count: messages.length,
            fromMe: messages.map((message) => message.key?.fromMe ?? null),
        })
        if (type !== 'notify' || saveFailed) {
            return
        }

        for (const message of messages) {
            handleMessage(socket, message).catch(() => {
                console.error('Could not handle an incoming message.')
            })
        }
    })

    return {
        waitForCredentialSaves: () => saveQueue,
    }
}