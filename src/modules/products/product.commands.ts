import type { CommandSession } from '../../sessions/session.types.ts'
import { hasPermission } from '../../permissions/hasPermission.ts'
import { findProductsBySeller } from './product.repository.ts'
import { formatProductList } from './product.formatter.ts'

export async function listProducts(session: CommandSession): Promise<string> {
    if (!hasPermission(session, 'products.read')) {
        return '⛔ You do not have permission to view products on this account.'
    }

    const products = await findProductsBySeller(session.sellerId)

    return formatProductList(products)
}