import type { SellerSummary } from './seller.repository.ts'
import type { Permission } from '../../permissions/permission.types.ts'
import { describePermissions } from '../../permissions/permission.labels.ts'

// The first message an employee sees after they pair successfully.
export function formatEmployeeWelcome(
    summary: SellerSummary,
    permissions: Permission[],
): string {
    const store = summary.storeName ?? summary.businessName ?? 'this store'

    const lines = [`👋 You are now connected to *${store}*`]

    if (summary.tagline) {
        lines.push(`_${summary.tagline}_`)
    }

    lines.push('', `Products in the store: ${summary.productCount}`)
    lines.push('', '*What you can do:*', `• ${describePermissions(permissions)}`)
    lines.push('', 'Try .listproducts')

    return lines.join('\n')
}
