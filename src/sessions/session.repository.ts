import { pool } from '../database/db.js'
import type {
    Permission,
    SessionAccess,
    SessionRole,
} from '../permissions/permission.types.ts'
import { isKnownPermission } from '../permissions/permission.list.ts'
import { jidNormalizedUser } from '@whiskeysockets/baileys'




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

export async function activatePendingSession(
    sessionId: string,
    whatsappJid: string,
    slot: 1 | 2 | 3,
): Promise<void> {
    const whatsappId = jidNormalizedUser(whatsappJid)

    if (!whatsappId) {
        throw new Error('Baileys did not provide a valid WhatsApp ID')
    }

    const result = await pool.query(
        `
        UPDATE bot_private.sessions
        SET whatsapp_id = $2,
            authorization_status = 'active',
            slot = $3
        WHERE session_id = $1
          AND authorization_status = 'pending'
        RETURNING session_id
        `,
        [sessionId, whatsappId, slot],
    )

    if (result.rowCount !== 1) {
        throw new Error('Pending session was not found or is no longer pending')
    }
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

    // The TEXT[] column cannot enforce this list, so drop anything we do not know.
    // Dropping a value means denying it, which is the safe direction to fail in.
    const storedPermissions = Array.isArray(row.permissions) ? row.permissions : []
    const permissions = storedPermissions.filter(isKnownPermission)

    return {
        sessionId: row.session_id,
        sellerId: row.seller_id,
        whatsappId: row.whatsapp_id,
        role: row.role,
        permissions,
        authorizationStatus: row.authorization_status,
    }
}
export interface SessionListRow {
    sessionId: string
    whatsappId: string | null
    role: SessionRole
    permissions: Permission[]
    slot: number | null
}

export async function findActiveSessionsBySeller(
    sellerId: string,
): Promise<SessionListRow[]> {
    const result = await pool.query<{
        session_id: string
        whatsapp_id: string | null
        role: SessionRole
        permissions: string[]
        slot: number | null
    }>(
        `
        SELECT session_id, whatsapp_id, role, permissions, slot
        FROM bot_private.sessions
        WHERE seller_id = $1
          AND authorization_status = 'active'
        ORDER BY slot, created_at
        `,
        [sellerId],
    )

    return result.rows.map((row) => ({
        sessionId: row.session_id,
        whatsappId: row.whatsapp_id,
        role: row.role,
        permissions: (row.permissions ?? []).filter(isKnownPermission),
        slot: row.slot,
    }))
}
