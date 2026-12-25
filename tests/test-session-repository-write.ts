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
