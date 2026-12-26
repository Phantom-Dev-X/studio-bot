// Everything about how this message LOOKS lives here.
// Change this file to change what people see — no logic in here.

export interface ConnectedAccountRow {
    slot: number | null
    whatsapp_id: string | null
    role: string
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