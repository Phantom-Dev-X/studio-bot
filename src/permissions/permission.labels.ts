import type { Permission } from './permission.types.ts'

// Human words for each permission. Used in WhatsApp messages, never in the database.
// Record<Permission, string> means: every permission in the union MUST have a label,
// so adding 'products.archive' to the union breaks the build until you label it.
export const permissionLabels: Record<Permission, string> = {
    'products.read': 'view products',
    'products.create': 'add products',
    'products.update': 'edit products',
    'products.delete': 'delete products',
    'orders.read': 'view orders',
    'orders.update': 'update orders',
    'customers.read': 'view customers',
    'analytics.read': 'view analytics',
}

export function describePermissions(permissions: Permission[]): string {
    if (permissions.length === 0) {
        return 'nothing yet'
    }

    return permissions.map((permission) => permissionLabels[permission]).join(', ')
}
