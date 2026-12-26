import type { CommandSession } from '../../sessions/session.types.ts'
import { findActiveSessionsBySeller } from '../../sessions/session.repository.ts'
import { formatEmployeeList } from './employee.formatter.ts'

export async function employees(session: CommandSession): Promise<string> {
    if (session.role !== 'primary') {
        return '⛔ Only the primary account can see connected accounts.'
    }

    const rows = await findActiveSessionsBySeller(session.sellerId)

    return formatEmployeeList(rows)
}