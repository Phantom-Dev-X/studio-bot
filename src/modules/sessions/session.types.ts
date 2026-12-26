import type { SessionAccess } from '../../permissions/permission.types.ts'

// The in-memory session that commands receive: what they may do + whose store it is.
export type CommandSession = SessionAccess & { sellerId: string }