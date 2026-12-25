import type { SessionAccess } from '../permissions/permission.types.ts'
import { hasPermission } from '../permissions/hasPermission.ts'
import { findProductsBySeller } from '../modules/products/product.repository.ts'
import { formatProductList } from '../modules/products/product.formatter.ts'

/**
 * The part of the in-memory session that a command is allowed to look at.
 * Commands get sellerId, never a raw seller id from the chat or the browser.
 */
export interface CommandSession extends SessionAccess {
    sellerId: string
}

export interface CommandContext {
    session: CommandSession
}

// A command is async because it may need to wait for Postgres.
type Command = (context: CommandContext) => Promise<string>

async function menu(): Promise<string> {
    return [
        '*STUDIO BOT*',
        '',
        '.menu — show this list',
        '.ping — check the bot is awake',
        '.listproducts — show this seller\'s products',
    ].join('\n')
}

async function ping(): Promise<string> {
    return 'pong'
}

async function listProducts({ session }: CommandContext): Promise<string> {
    // Ask the permission layer first. A secondary session with no products.read
    // stops here and never reaches the database.
    if (!hasPermission(session, 'products.read')) {
        return 'You do not have permission to view products on this account.'
    }

    // Every query is scoped by the session's own seller id.
    const products = await findProductsBySeller(session.sellerId)

    return formatProductList(products)
}

const commands: Record<string, Command> = {
    '.menu': menu,
    '.ping': ping,
    '.listproducts': listProducts,
}

export async function runCommand(
    text: string,
    session: CommandSession,
): Promise<string> {
    // ".listproducts now" and ".listproducts" both resolve to the same command.
    const commandName = text.trim().split(/\s+/)[0].toLowerCase()
    const command = commands[commandName]

    if (!command) {
        return 'Unknown command. Send .menu to see what this bot can do.'
    }

    return command({ session })
}
