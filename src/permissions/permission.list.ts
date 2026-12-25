import type { Permission } from './permission.types.ts'

/**
 * The permissions the bot understands *at runtime*.
 *
 * `permission.types.ts` only defines a TypeScript union, and types vanish when the
 * code runs. The database column is a plain TEXT[] and cannot check values either.
 * So this object is the single runtime list, and `satisfies` makes the compiler
 * complain if a value is added to the union and forgotten here.
 */
export const KNOWN_PERMISSIONS = {
    'products.read': true,
    'products.create': true,
    'products.update': true,
    'products.delete': true,
    'orders.read': true,
    'orders.update': true,
    'customers.read': true,
    'analytics.read': true,
} as const satisfies Record<Permission, true>

export function isKnownPermission(value: unknown): value is Permission {
    return (
        typeof value === 'string' &&
        Object.prototype.hasOwnProperty.call(KNOWN_PERMISSIONS, value)
    )
}
