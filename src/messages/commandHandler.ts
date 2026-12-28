import type { CommandSession } from '../sessions/session.types.ts'
import { listProducts } from '../modules/products/product.commands.ts'
import {
    employees,
    sudo,
    removeEmployee,
} from '../modules/employees/employee.commands.ts'
import { storefront, dashboard } from '../modules/stores/store.commands.ts'

function menu(): string {
    return [
        '*STUDIO BOT*',
        '────────────────',
        '.menu .......... this list',
        '.ping .......... I am awake',
        '.listproducts .. your products',
        '.employees ..... who is connected',
        '.removeemployee  remove a connected account',
        '.store ......... your storefront link',
        '.dashboard ..... your dashboard link',
    ].join('\n')
}

// Every command lives in its own file, grouped by feature.
// This switch is only the table of contents: name -> function.
export async function runCommand(
    text: string,
    session: CommandSession,
): Promise<string> {
    // ".sudo 2348012345678"  ->  parts = ['.sudo', '2348012345678']
    const parts = text.trim().split(' ')
    const command = parts[0].toLowerCase()
    const args = parts.slice(1)

    switch (command) {
        case '.listproducts':
        case '.lp':
            return listProducts(session)

        case '.employees':
            return employees(session)
        case '.sudo':
            return sudo(args, session)
        case '.menu':
            return menu()
        case '.removeemployee':
            return removeEmployee(args, session)
        case '.ping':
            return '🏓 pong'
        case '.store':
            return storefront(session)
        case '.dashboard':
        case '.dash':
            return dashboard(session)

        default:
            return 'Unknown command. Send .menu to see what this bot can do.'
    }
}