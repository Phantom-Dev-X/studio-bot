import type { SessionAccess } from '../permissions/permission.types.ts'
import { hasPermission } from '../permissions/hasPermission.ts'
import { findProductsBySeller } from '../modules/products/product.repository.ts'
import { formatProductList } from '../modules/products/product.formatter.ts'
import { findActiveSessionsBySeller } from '../sessions/session.repository.ts'
import { formatEmployeeList } from '../modules/sessions/employee.formatter.ts'

// ─── Our session ─────────────────────────────────────────────────────────────
// The object prepareSession() builds: who the bot works for + what it may do.
// sellerId comes from the database, never from a chat message.

type CommandSession = SessionAccess & { sellerId: string }

// ─── Commands ────────────────────────────────────────────────────────────────
// One command = one named function. Keeps the switch below short and readable.

function menu(): string {
    return [
        '*STUDIO BOT*',
        '────────────────',
        '.menu .......... this list',
        '.ping .......... check I am awake',
        '.listproducts .. your products',
        '.employees ..... who is connected',
    ].join('\n')
}

// async, because it has to wait for Postgres to answer
async function listProducts(session: CommandSession): Promise<string> {
    // Permission first, database second.
    // A secondary account without products.read stops here and never reaches a query.
    if (!hasPermission(session, 'products.read')) {
        return '⛔ You do not have permission to view products on this account.'
    }

    const products = await findProductsBySeller(session.sellerId)

    return formatProductList(products)
}

async function employees(session: CommandSession): Promise<string> {
    // Only the owner of the store may see who is connected.
    if (session.role !== 'primary') {
        return '⛔ Only the primary account can see connected accounts.'
    }

    const rows = await findActiveSessionsBySeller(session.sellerId)

    return formatEmployeeList(rows)
}

// ─── Router ──────────────────────────────────────────────────────────────────

export async function runCommand(
    text: string,
    session: CommandSession,
): Promise<string> {
    // "  .LISTPRODUCTS now  "  ->  ".listproducts"
    const command = text.trim().split(' ')[0].toLowerCase()

    switch (command) {
        // aliases: stack them like this, never as a separate case further down
        case '.listproducts':
        case '.lp':
            return listProducts(session)

        case '.employees':
        case '.emp':
            return employees(session)

        case '.menu':
            return menu()

        case '.ping':
            return '🏓 pong'

        default:
            return 'Unknown command. Send .menu to see what this bot can do.'
    }
}
