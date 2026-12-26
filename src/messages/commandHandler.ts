import type { CommandSession } from '../modules/sessions/session.types.ts'
import { listProducts } from '../modules/products/product.commands.ts'
import { employees } from '../modules/sessions/employee.commands.ts'

function menu(): string {
    return [
        '*STUDIO BOT*',
        '────────────────',
        '.menu .......... this list',
        '.ping .......... I am awake',
        '.listproducts .. your products',
        '.employees ..... who is connected',
    ].join('\n')
}

// Every command lives in its own file, grouped by feature.
// This switch is only the table of contents: name -> function.
export async function runCommand(
    text: string,
    session: CommandSession,
): Promise<string> {
    const command = text.trim().split(' ')[0].toLowerCase()

    switch (command) {
        case '.listproducts':
        case '.lp':
            return listProducts(session)

        case '.employees':
            return employees(session)

        case '.menu':
            return menu()

        case '.ping':
            return '🏓 pong'

        default:
            return 'Unknown command. Send .menu to see what this bot can do.'
    }
}