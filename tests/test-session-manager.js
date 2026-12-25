import { randomUUID } from 'node:crypto'
import { pool } from '../src/database/db.js'
import {
    prepareSession,
    getSession,
    removeSession,
} from '../src/sessions/sessionManager.js'

const unknownSessionId = randomUUID()

try {
    // 1. Fail closed: no metadata row means no session at all.
    try {
        await prepareSession(unknownSessionId)
        console.error('UNEXPECTED: an unlinked session was prepared.')
        process.exitCode = 1
    } catch (error) {
        console.log('Unlinked session rejected:', error.message)
    }

    console.log('Unlinked session cleaned out of Map:', getSession(unknownSessionId) === undefined)

    // 2. A linked, active session prepares and carries its seller identity.
    const sessionId = process.env.TEST_SESSION_ID

    if (!sessionId) {
        throw new Error('TEST_SESSION_ID is missing')
    }

    const session = await prepareSession(sessionId)

    console.log('Session status:', session.status)
    console.log('Seller id:', session.sellerId)
    console.log('Role:', session.role)
    console.log('Permissions:', session.permissions)
    console.log('Authorization status:', session.authorizationStatus)

    // 3. A duplicate of the same session id is still rejected.
    try {
        await prepareSession(sessionId)
        console.error('UNEXPECTED: a duplicate session was accepted.')
        process.exitCode = 1
    } catch (error) {
        console.log('Duplicate rejected:', error.message)
    }

    console.log('Original still in Map:', getSession(sessionId) === session)

    removeSession(sessionId)
} catch (error) {
    console.error('Session test failed:', error.message)
    process.exitCode = 1
} finally {
    removeSession(unknownSessionId)
    await pool.end()
}
