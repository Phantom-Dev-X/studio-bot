import type { Permission } from '../../permissions/permission.types.ts'
import { describePermissions } from '../../permissions/permission.labels.ts'
// Everything about how this message LOOKS lives here.
// Change this file to change what people see — no logic in here.

export interface ConnectedAccountRow {
    session_id: string
    slot: number | null
    whatsapp_id: string | null
    role: string
}
export function formatEmployeeRemoved(number: string, slot: number): string {
    return `🗑️ Removed ${number} (slot ${slot}). They can no longer use this bot.`
}
export function formatEmployeeList(rows: ConnectedAccountRow[]): string {
    if (rows.length === 0) {
        return 'No connected accounts yet.'
    }

    const lines = rows.map((row) => {
        const number = row.whatsapp_id?.split('@')[0] ?? 'unknown number'
        return `Slot ${row.slot} · ${number} (${row.role})`
    })

    return '*CONNECTED ACCOUNTS*\n\n' + lines.join('\n')
}
export function formatSudoQuestion(number: string): string {
    return [
        '*Add an employee*',
        `Number: ${number}`,
        '',
        'Which pack?',
        '1 — Starter (view products, orders, customers, analytics)',
        '2 — Advanced (Starter + add/edit products, update orders)',
        '',
        'Reply 1 or 2, or cancel.',
    ].join('\n')
}

export function formatSudoConfirmed(
    number: string,
    packName: string,
    permissions: Permission[],
): string {
    return [
        `✅ ${number} will get *${packName}* access.`,
        `They can: ${describePermissions(permissions)}`,
        '',
        'Pairing is not built yet — nothing was saved.',
    ].join('\n')
}

export function formatSudoTimeout(): string {
    return '⏳ That setup expired — I waited 5 minutes for an answer.\nStart again with .sudo 2348012345678'
}

export function formatSudoOwnNumber(): string {
    return "⛔ That is this account's own number."
}

export function formatSudoAlreadyConnected(number: string): string {
    return `⛔ ${number} is already connected as an employee.`
}


export function formatSudoSaved(
    number: string,
    packName: string,
    sessionId: string,
): string {
    return [
        `✅ Saved ${number} for *${packName}* access.`,
        '',
        `Session: ${sessionId}`,
        '',
        'Next step is the pairing code — not built yet.',
    ].join('\n')
}

export function formatEmployeeRemovedNotice(): string {
    return '⚠️ Your access to this bot has been removed by the owner.'
}


export function formatEmployeeWelcome(slot: number): string {
    return [
        '👋 *You are connected.*',
        '',
        `You are slot ${slot} on this account.`,
        'Type .menu to see what you can do.',
    ].join('\n')
}

export function formatEmployeeConnected(number: string, slot: number): string {
    return `✅ ${number} is connected as slot ${slot}.`
}


export function formatPairingExpired(): string {
    return '⌛ No pairing code was entered, so I cancelled that employee. Run .sudo again to retry.'
}