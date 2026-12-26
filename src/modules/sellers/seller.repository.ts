import { pool } from '../../database/studio-index-pg.ts'

export interface SellerSummary {
    storeName: string | null
    businessName: string | null
    tagline: string | null
    productCount: number
}

export async function findSellerSummary(
    sellerId: string,
): Promise<SellerSummary | null> {
    const result = await pool.query(
        `
        SELECT
            s.store_name,
            s.business_name,
            s.tagline,
            (SELECT count(*) FROM public.products p WHERE p.seller_id = s.id) AS product_count
        FROM public.sellers s
        WHERE s.id = $1
        `,
        [sellerId],
    )

    const row = result.rows[0]

    if (!row) {
        return null
    }

    return {
        storeName: row.store_name,
        businessName: row.business_name,
        tagline: row.tagline,
        // count() comes back from pg as a string too, same reason NUMERIC does.
        productCount: Number(row.product_count),
    }
}
