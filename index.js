import {
    deleteStalePendingSessions,
    findSessionsToStart,
} from './src/sessions/session.repository.ts'
import { startSession } from './src/sessions/sessionManager.js'

async function main() {
    // Nothing is waiting on an abandoned pairing after a restart — clear them.
    const swept = await deleteStalePendingSessions()

    if (swept > 0) {
        console.log(`Cleaned up ${swept} abandoned pairing(s).`)
    }

    const rows = await findSessionsToStart()

    if (rows.length === 0) {
        throw new Error('No sessions to start. Pair one first.')
    }

    // One failure must not stop the others: a single broken session used to
    // be the whole bot.
    for (const row of rows) {
        try {
            await startSession(row.session_id)
            console.log(`Started ${row.session_id} (${row.authorization_status}).`)
        } catch (error) {
            console.error(`Could not start ${row.session_id}:`, error.message)
        }
    }

    console.log(`Bot up with ${rows.length} session(s).`)
}

main().catch((error) => {
    console.error('Could not start the bot:', error.message)
    process.exitCode = 1
})