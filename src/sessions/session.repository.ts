import { pool } from '../database/db.js'
import type {
    Permission,
    SessionAccess,
    SessionRole,
} from '../permissions/permission.types.ts'




interface SessionRow {
    session_id: string
    seller_id: string
    whatsapp_id: string | null
    role: SessionRole
    permissions: Permission[]
    authorization_status: SessionAccess['authorizationStatus']
}

export interface SessionRecord extends SessionAccess {
    sessionId: string
    sellerId: string
    whatsappId: string | null
}

export async function createPendingSession(
    sessionId: string,
    sellerId: string,
    role: SessionRole,
    permissions: Permission[] = [],
): Promise<void> {
    await pool.query(
        `
        INSERT INTO bot_private.sessions
            (session_id, seller_id, role, permissions)
        VALUES ($1, $2, $3, $4)
        `,
        [sessionId, sellerId, role, permissions],
    )
}
export async function findSessionById(
    sessionId: string
): Promise<SessionRecord | null> {
    const result = await pool.query<SessionRow>(
        `
        SELECT
            session_id,
            seller_id,
            whatsapp_id,
            role,
            permissions,
            authorization_status
        FROM bot_private.sessions
        WHERE session_id = $1
        `,
        [sessionId]
    )

    const row = result.rows[0]

    if (!row) {
        return null
    }

    return {
        sessionId: row.session_id,
        sellerId: row.seller_id,
        whatsappId: row.whatsapp_id,
        role: row.role,
        permissions: row.permissions,
        authorizationStatus: row.authorization_status,
    }
}