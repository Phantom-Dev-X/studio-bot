import { randomUUID } from 'node:crypto'
import { pool } from '../src/database/db.js'
import {
    createPendingSession,
    findSessionById,
} from '../src/sessions/session.repository.ts'

const testSessionId = randomUUID()
let inserted = false

try {
    const sellerId = process.env.TEST_SELLER_ID

    if (!sellerId) {
        throw new Error('TEST_SELLER_ID is missing')
    }

    await createPendingSession(testSessionId, sellerId, 'primary')
    inserted = true

    const session = await findSessionById(testSessionId)

    if (!session) {
        throw new Error('Created session was not found')
    }

    console.log('Session insert and lookup worked:')
    console.log(session)
} finally {
    try {
        if (inserted) {
            await pool.query(
                `DELETE FROM bot_private.sessions
                 WHERE session_id = $1
                   AND authorization_status = 'pending'`,
                [testSessionId],
            )
            console.log('Temporary test row removed.')
        }
    } finally {
        await pool.end()
    }
}
