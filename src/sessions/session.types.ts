import type { SessionAccess } from '../permissions/permission.types.ts'

// A question the bot asked and is waiting on an answer for.
export interface PendingSudo {
    phoneNumber: string
    startedAt: number
    chatId: string
}


// The in-memory session that commands receive: what they may do + whose store it is.
export type CommandSession = SessionAccess & {
    sellerId: string
    pendingSetup?: PendingSudo
    socket?: any
    chatId?: string
}