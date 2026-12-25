import { randomUUID } from 'node:crypto'
import { pool } from '../src/database/db.js'
import {
    activatePendingSession,
    createPendingSession,
    findSessionById,
} from '../src/sessions/session.repository.ts'

const testSessionId = randomUUID()
let inserted = false

try {
    const testSellerId = randomUUID()
    const testWhatsappJid = '1234567890:12@s.whatsapp.net'

    await createPendingSession(testSessionId, testSellerId, 'primary')
    inserted = true

    await activatePendingSession(testSessionId, testWhatsappJid, 1)

    const session = await findSessionById(testSessionId)

    if (
        !session ||
        session.authorizationStatus !== 'active' ||
        session.whatsappId !== '1234567890@s.whatsapp.net'
    ) {
        throw new Error('Session activation or JID normalization failed')
    }

    console.log('Session insert and lookup worked:')
    console.log(session)
} finally {
    try {
        if (inserted) {
            // Delete by the unique test id only. The row is 'active' by now, so
            // filtering on 'pending' here would match nothing and leak the row.
            const removed = await pool.query(
                `DELETE FROM bot_private.sessions
                 WHERE session_id = $1
                 RETURNING session_id`,
                [testSessionId],
            )

            if (removed.rowCount === 1) {
                console.log('Temporary test row removed.')
            } else {
                console.warn(
                    `Cleanup removed ${removed.rowCount} rows instead of 1.`,
                )
            }
        }
    } finally {
        await pool.end()
    }
}
