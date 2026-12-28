import { pool } from '../database/db.js'
import type {
    Permission,
    SessionAccess,
    SessionRole,
} from '../permissions/permission.types.ts'
import { isKnownPermission } from '../permissions/permission.list.ts'
import type { ConnectedAccountRow } from '../modules/employees/employee.formatter.ts'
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
    whatsappId: string | null = null,
): Promise<void> {
    await pool.query(
        `
        INSERT INTO bot_private.sessions
            (session_id, seller_id, whatsapp_id, role, permissions)
        VALUES ($1, $2, $3, $4, $5)
        `,
        [sessionId, sellerId, whatsappId, role, permissions],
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


// Every active account belonging to one seller. Used by .employees.
export async function findActiveSessionsBySeller(
    sellerId: string,
): Promise<ConnectedAccountRow[]> {
    const result = await pool.query<ConnectedAccountRow>(
        `
        SELECT session_id, whatsapp_id, role, permissions, slot
        FROM bot_private.sessions
        WHERE seller_id = $1
          AND authorization_status = 'active'
        ORDER BY slot
        `,
        [sellerId],
    )

    return result.rows
}



// Which slot is free for a new employee? The primary owns slot 1,
// so this is really "2 or 3, whichever is empty".
export async function findFreeSlot(
    sellerId: string,
): Promise<1 | 2 | 3 | null> {
    const result = await pool.query<{ slot: number }>(
        `
        SELECT slot
        FROM bot_private.sessions
        WHERE seller_id = $1
          AND slot IS NOT NULL
        `,
        [sellerId],
    )

    // pg hands SMALLINT back as a number, but be explicit — it has bitten us before.
    const taken = result.rows.map((row) => Number(row.slot))

    for (const slot of [1, 2, 3] as const) {
        if (!taken.includes(slot)) {
            return slot
        }
    }

    return null
}


// Take an employee away: they keep their row for history, but lose the slot
// and the right to run anything. Only ever a secondary.
export async function revokeSession(sessionId: string): Promise<void> {
    const result = await pool.query(
        `
        UPDATE bot_private.sessions
        SET authorization_status = 'revoked',
            slot = NULL
        WHERE session_id = $1
          AND role = 'secondary'
        RETURNING session_id
        `,
        [sessionId],
    )

    if (result.rowCount !== 1) {
        throw new Error('No removable session matched that id')
    }
}



export interface PendingRow {
    session_id: string
    whatsapp_id: string | null
}

// Half-finished pairings for one seller. Used to refuse a duplicate .sudo.
export async function findPendingSessionsBySeller(
    sellerId: string,
): Promise<PendingRow[]> {
    const result = await pool.query<PendingRow>(
        `
        SELECT session_id, whatsapp_id
        FROM bot_private.sessions
        WHERE seller_id = $1
          AND authorization_status = 'pending'
        `,
        [sellerId],
    )

    return result.rows
}

// An abandoned pairing leaves nothing behind: no keys, no row.
export async function deletePendingSession(sessionId: string): Promise<void> {
    await pool.query(
        `
        DELETE FROM bot_private.auth_entries
        WHERE session_id = $1
        `,
        [sessionId],
    )

    await pool.query(
        `
        DELETE FROM bot_private.sessions
        WHERE session_id = $1
          AND authorization_status = 'pending'
        `,
        [sessionId],
    )
}




export interface StartupRow {
    session_id: string
    authorization_status: 'active' | 'revoked'
}

// Everyone who should be online when the process starts. A demoted customer
// still chats with the bot, so 'revoked' belongs on this list too. Only
// 'pending' is excluded: a row nobody finished pairing never runs.
export async function findSessionsToStart(): Promise<StartupRow[]> {
    const result = await pool.query<StartupRow>(
        `
        SELECT session_id, authorization_status
        FROM bot_private.sessions
        WHERE authorization_status IN ('active', 'revoked')
        ORDER BY slot NULLS LAST, created_at
        `,
    )

    return result.rows
}

// Pending rows no running process is waiting on any more. The pairing timer
// only lives as long as the process; a restart leaves these behind.
export async function deleteStalePendingSessions(
    minutes = 60,
): Promise<number> {
    const stale = await pool.query<{ session_id: string }>(
        `
        SELECT session_id
        FROM bot_private.sessions
        WHERE authorization_status = 'pending'
          AND created_at < now() - ($1 || ' minutes')::interval
        `,
        [minutes],
    )

    for (const row of stale.rows) {
        await deletePendingSession(row.session_id)
    }

    return stale.rows.length
}

// A device WhatsApp unlinked cannot be used again: its credentials are dead.
// The row has to go with them, or every boot retries a session that can never
// open — and the seller can never pair that number again.
export async function forgetSession(sessionId: string): Promise<string | null> {
    const deleted = await pool.query<{ seller_id: string }>(
        `
        DELETE FROM bot_private.sessions
        WHERE session_id = $1
        RETURNING seller_id
        `,
        [sessionId],
    )

    await pool.query(
        `
        DELETE FROM bot_private.auth_entries
        WHERE session_id = $1
        `,
        [sessionId],
    )

    return deleted.rows[0]?.seller_id ?? null
}
