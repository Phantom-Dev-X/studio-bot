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
