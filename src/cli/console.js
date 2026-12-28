import readline from 'node:readline'
import { listSessions } from '../sessions/sessionManager.js'

// A dev console attached to the bot's own terminal. It answers one question
// WhatsApp cannot: can this socket SEND at all? If "send" works but typing in
// WhatsApp produces no upsert, the problem is delivery, not the bot.
export function startConsole() {
    const rl = readline.createInterface({ input: process.stdin })

    console.log('Console: "send <number> <text>" or "sessions".')

    rl.on('line', (line) => {
        const trimmed = line.trim()

        if (!trimmed) {
            return
        }

        if (trimmed === 'sessions') {
            const open = listSessions()

            if (open.length === 0) {
                console.log('No sessions in memory — nothing is connected.')
                return
            }

            for (const session of open) {
                console.log({
                    id: session.id,
                    status: session.status,
                    role: session.role,
                    whatsappId: session.whatsappId,
                    authorizationStatus: session.authorizationStatus,
                })
            }

            return
        }

        if (!trimmed.startsWith('send ')) {
            console.log('usage: send <number> <text>   |   sessions')
            return
        }

        const rest = trimmed.slice(5).trim()
        const spaceAt = rest.indexOf(' ')

        if (spaceAt === -1) {
            console.log('usage: send <number> <text>')
            return
        }

        const number = rest.slice(0, spaceAt).replace(/[^0-9]/g, '')
        const text = rest.slice(spaceAt + 1)
        const session = listSessions().find((open) => open.socket)

        if (!session) {
            console.log('No connected session — pair a number first.')
            return
        }

        const jid = `${number}@s.whatsapp.net`

        Promise.resolve()
            .then(() => session.socket.sendMessage(jid, { text }))
            .then(() => console.log(`Sent to ${jid}: ${text}`))
            .catch((error) => console.error('Send failed:', error.message))
    })
}
