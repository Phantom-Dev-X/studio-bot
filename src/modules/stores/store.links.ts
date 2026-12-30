import { pool } from '../../database/studio-index-pg.ts'

// Where a seller's shop and dashboard live. One place, so a domain change is an
// .env edit rather than a hunt through messages.
const APP_URL = (process.env.STUDIO_INDEX_APP_URL ?? 'https://studioindex.ng').replace(/\/$/, '')

export interface StoreLinks {
    username: string | null
    storefront: string | null
    dashboard: string
}

export async function findStoreLinks(sellerId: string): Promise<StoreLinks> {
    const result = await pool.query<{ username: string | null }>(
        'SELECT username FROM public.sellers WHERE id = $1 LIMIT 1',
        [sellerId],
    )

    const username = result.rows[0]?.username ?? null

    return {
        username,
        storefront: username ? `${APP_URL}/${username}` : null,
        dashboard: `${APP_URL}/dashboard`,
    }
}
