import type { SessionListRow } from '../../sessions/session.repository.ts'
import { describePermissions } from '../../permissions/permission.labels.ts'
import { starterPermissions, advancedPermissions } from '../../permissions/permission.presets.ts'

function packName(row: SessionListRow): string {
    if (row.role === 'primary') {
        return 'Primary'
    }

    const same = (pack: string[]) =>
        pack.length === row.permissions.length &&
        pack.every((permission) => row.permissions.includes(permission as never))

    if (same(starterPermissions)) return 'Starter'
    if (same(advancedPermissions)) return 'Advanced'
    return 'Custom'
}

export function formatEmployeeList(rows: SessionListRow[]): string {
    if (rows.length === 0) {
        return 'No connected accounts yet.'
    }

    const accounts = rows.map((row) => {
        const number = row.whatsappId?.split('@')[0] ?? 'unknown number'

        return [
            `*Slot ${row.slot ?? '-'}* · ${number}`,
            `${packName(row)}`,
            // A primary has implicit access, so its permissions array is empty
            // by design. Saying "nothing yet" here would be a lie.
            row.role === 'primary' ? 'all access' : describePermissions(row.permissions),
        ].join('\n')
    })

    return ['*CONNECTED ACCOUNTS*', `Total: ${rows.length} of 3`, '', accounts.join('\n\n')].join('\n')
}
