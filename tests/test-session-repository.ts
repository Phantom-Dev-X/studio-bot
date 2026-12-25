import { pool } from '../src/database/db.js'
import { findSessionById } from '../src/sessions/session.repository.ts'

try {
    const sessionId = process.env.TEST_SESSION_ID

    if (!sessionId) {
        throw new Error('TEST_SESSION_ID is missing')
    }

    const session = await findSessionById(sessionId)
    console.log('Session metadata:', session)
} finally {
    await pool.end()
}