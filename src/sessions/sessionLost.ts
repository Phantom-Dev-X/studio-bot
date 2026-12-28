import { forgetSession } from './session.repository.ts'
import { pool as studioPool } from '../database/studio-index-pg.ts'
import { clearStoreConnection } from '../modules/stores/store.status.ts'

// WhatsApp unlinked this device. Nothing about the session survives: the
// credentials are dead, so the row and the auth rows are deleted, and the
// seller is told the truth on their dashboard instead of being left looking
// at a green "Stop AI" button for a bot that is gone.
export async function handleSessionLost(
    sessionId: string,
    sellerId?: string,
): Promise<void> {
    const seller = (await forgetSession(sessionId)) ?? sellerId ?? null

    if (!seller) {
        console.error('A session was unlinked but its seller is unknown.')
        return
    }

    const result = await studioPool.query(
        `
        UPDATE public.pairing_requests
        SET status = 'failed',
            error = 'WhatsApp unlinked this device. Connect it again.',
            updated_at = now()
        WHERE seller_id = $1
          AND status IN ('waiting', 'code_ready', 'connected')
        `,
        [seller],
    )

    // The store is no longer connected, and the dashboard must stop saying it is.
    await clearStoreConnection(seller)

    console.log(
        `Session ${sessionId} was unlinked by WhatsApp (${result.rowCount} request(s) closed).`,
    )
}
