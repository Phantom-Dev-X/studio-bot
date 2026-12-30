import type { CommandSession } from '../../sessions/session.types.ts'
import { findStoreLinks } from './store.links.ts'

// These exist so the welcome's buttons can be quick replies: a tap sends the
// command, the command answers with the link. One message, three working taps.
export async function storefront(session: CommandSession): Promise<string> {
    const links = await findStoreLinks(session.sellerId)

    if (!links.storefront) {
        return '🏪 Your storefront link is not ready yet. Set a username on your dashboard and try again.'
    }

    return `🏪 *Your storefront*\n${links.storefront}`
}

export async function dashboard(session: CommandSession): Promise<string> {
    const links = await findStoreLinks(session.sellerId)

    return `📊 *Your dashboard*\n${links.dashboard}`
}
