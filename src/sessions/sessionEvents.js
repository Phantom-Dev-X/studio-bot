import { handleMessage } from '../messages/messageHandler.ts'
import { classifyDisconnect } from './disconnect.js'
import { handleSessionLost } from './sessionLost.ts'
import { markStoreConnected } from '../modules/stores/store.status.ts'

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
        console.log('upsert:', type, messages.map((m) => ({
            jid: m.key?.remoteJid,
            fromMe: m.key?.fromMe,
            hasBody: Boolean(m.message),
            text: m.message?.conversation ?? m.message?.extendedTextMessage?.text,
        })));

        const now = Date.now()
        if (saveFailed) {
            return
        }

        for (const message of messages) {
            // 'notify' is a live message. 'append' is history, or a sync of the
            // messages we sent ourselves — WhatsApp delivers self-chat that way
            // on some builds. Only recent, self-sent appends are treated as
            // live, otherwise a reconnect would replay months of commands.
            if (type !== 'notify') {
                const sentAt = Number(message.messageTimestamp) * 1000
                const recent = Number.isFinite(sentAt) && now - sentAt < 60_000
                const own = Boolean(message.key?.fromMe)

                if (type !== 'append' || !own || !recent) {
                    console.log('[msg] skipped upsert', { type, own, recent })
                    continue
                }
            }

            handleMessage(socket, message, now, session).catch((error) => {
                console.error('Could not handle an incoming message.', error)
            })
        }
    })

    return {
        waitForCredentialSaves: () => saveQueue,
    }
}