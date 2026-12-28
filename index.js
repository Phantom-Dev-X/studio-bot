import {
    deleteStalePendingSessions,
    findSessionsToStart,
} from './src/sessions/session.repository.ts'
import { startSession } from './src/sessions/sessionManager.js'
import { startPairingQueue } from './src/sessions/pairingQueue.ts'
import { reconcileStoreMirror } from './src/modules/stores/store.status.ts'
import { startConsole } from './src/cli/console.js'

async function main() {
    // Nothing is waiting on an abandoned pairing after a restart — clear them.
    const swept = await deleteStalePendingSessions()

    if (swept > 0) {
        console.log(`Cleaned up ${swept} abandoned pairing(s).`)
    }

    const rows = await findSessionsToStart()

    // Zero sessions is a valid state now: the bot exists to wait for the first
    // one. Throwing here would stop the pairing queue from ever starting.
    if (rows.length === 0) {
        console.log('No sessions to start yet. Waiting for the first pairing.')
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

    // No running primary session means the store is not connected — say so,
    // whatever the dashboard was told last time.
    try {
        const cleared = await reconcileStoreMirror()

        if (cleared > 0) {
            console.log(`${cleared} store(s) marked disconnected: no running session.`)
        }
    } catch (error) {
        console.error('Could not reconcile the store mirror:', error.message)
    }

    // The website writes rows; this watches them.
    startPairingQueue()

    // Dev console: send a message from the terminal, without WhatsApp.
    startConsole()

    console.log(`Bot up with ${rows.length} session(s). Watching for pairing requests.`)
}

main().catch((error) => {
    console.error('Could not start the bot:', error.message)
    process.exitCode = 1
})