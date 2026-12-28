import { pool as botPool } from '../../database/db.js'
import { pool as studioPool } from '../../database/studio-index-pg.ts'

// The dashboard can only read the website's database, so the bot mirrors the
// two facts it owns into public.sellers. Without this the button on the
// dashboard lies: it cannot tell "connected" from "was connected yesterday".

export async function markStoreConnected(
    sellerId: string,
    whatsappJid: string,
): Promise<void> {
    const number = whatsappJid.split('@')[0]

    await studioPool.query(
        `
        UPDATE public.sellers
        SET whatsapp_connected_number = $2,
            whatsapp_connected_at = now()
        WHERE id = $1
        `,
        [sellerId, number],
    )
}

export async function clearStoreConnection(sellerId: string): Promise<void> {
    await studioPool.query(
        `
        UPDATE public.sellers
        SET whatsapp_connected_number = NULL,
            whatsapp_connected_at = NULL
        WHERE id = $1
        `,
        [sellerId],
    )
}

export async function isAiPaused(sellerId: string): Promise<boolean> {
    const result = await studioPool.query<{ paused: boolean }>(
        `
        SELECT (ai_paused_at IS NOT NULL) AS paused
        FROM public.sellers
        WHERE id = $1
        `,
        [sellerId],
    )

    return result.rows[0]?.paused ?? false
}

// At boot, anything claiming to be connected whose session is not there is a
// lie — the unlink may have happened while the bot was off, or the row may
// have been deleted by hand. The two tables live in different projects, so the
// list comes from here and the update goes there.
export async function reconcileStoreMirror(): Promise<number> {
    const primaries = await botPool.query<{ seller_id: string }>(
        `
        SELECT DISTINCT seller_id
        FROM bot_private.sessions
        WHERE role = 'primary'
          AND authorization_status = 'active'
        `,
    )

    const connected = primaries.rows.map((row) => row.seller_id)

    const result = await studioPool.query(
        `
        UPDATE public.sellers
        SET whatsapp_connected_number = NULL,
            whatsapp_connected_at = NULL
        WHERE whatsapp_connected_at IS NOT NULL
          AND id <> ALL ($1::uuid[])
        `,
        [connected],
    )

    return result.rowCount ?? 0
}
