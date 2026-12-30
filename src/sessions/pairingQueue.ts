import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import {
    activatePendingSession,
    createPendingSession,
    deletePendingSession,
    findActiveSessionsBySeller,
} from './session.repository.ts'
import { endSession, startPairingSession } from './sessionManager.js'
import { sendPairingWelcome } from '../messages/welcome.ts'

if (
    !process.env.STUDIO_INDEX_SUPABASE_URL ||
    !process.env.STUDIO_INDEX_SERVICE_ROLE_KEY
) {
    throw new Error(
        'STUDIO_INDEX_SUPABASE_URL / STUDIO_INDEX_SERVICE_ROLE_KEY are missing from your .env file',
    )
}

// A request nobody finished is closed after this long.
const EXPIRE_AFTER_MINUTES = 10

// Housekeeping only — closes abandoned requests. Not a request poll.
const SWEEP_MS = 60_000

const studio = createClient(
    process.env.STUDIO_INDEX_SUPABASE_URL,
    process.env.STUDIO_INDEX_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
)

interface WaitingRequest {
    id: string
    seller_id: string
    phone_number: string
}

async function markCodeReady(id: string, code: string): Promise<void> {
    const { error } = await studio
        .from('pairing_requests')
        .update({
            status: 'code_ready',
            pairing_code: code,
            updated_at: new Date().toISOString(),
        })
        .eq('id', id)

    if (error) {
        console.error('Could not save the pairing code.', error)
    }
}

async function markConnected(id: string): Promise<void> {
    const { error } = await studio
        .from('pairing_requests')
        .update({ status: 'connected', updated_at: new Date().toISOString() })
        .eq('id', id)

    if (error) {
        console.error('Could not mark the request connected.', error)
    }
}

async function markFailed(id: string, message: string): Promise<void> {
    const { error } = await studio
        .from('pairing_requests')
        .update({
            status: 'failed',
            error: message,
            updated_at: new Date().toISOString(),
        })
        .eq('id', id)

    if (error) {
        console.error('Could not mark the request failed.', error)
    }
}

// Only one caller ever wins this. The row itself is the lock.
async function claim(row: WaitingRequest, sessionId: string): Promise<boolean> {
    const { data, error } = await studio
        .from('pairing_requests')
        .update({ session_id: sessionId, updated_at: new Date().toISOString() })
        .eq('id', row.id)
        .eq('status', 'waiting')
        .is('session_id', null)
        .select('id')

    if (error) {
        console.error('Could not claim the pairing request.', error)
        return false
    }

    return (data?.length ?? 0) > 0
}

// Turns one website request into one running WhatsApp session.
async function handleRequest(row: WaitingRequest): Promise<void> {
    const sessionId = randomUUID()

    // Two events can arrive for the same row. Whoever claims it owns it.
    if (!(await claim(row, sessionId))) {
        return
    }

    try {
        // A store gets one WhatsApp number of its own.
        const active = await findActiveSessionsBySeller(row.seller_id)
        const alreadyConnected = active.find(
            (account) => account.role === 'primary',
        )

        if (alreadyConnected) {
            await markFailed(
                row.id,
                'This store already has a WhatsApp number connected.',
            )
            return
        }

        await createPendingSession(
            sessionId,
            row.seller_id,
            'primary',
            [],
            `${row.phone_number}@s.whatsapp.net`,
        )

        await startPairingSession(
            sessionId,
            row.phone_number,
            (code: string) => {
                void markCodeReady(row.id, code)
            },
            (error: { message: string }) => {
                void markFailed(row.id, error.message)
                endSession(sessionId)
            },
            async (paired: any) => {
                const jid = paired.auth.state.creds.me?.id

                if (!jid) {
                    await markFailed(row.id, 'WhatsApp did not report the number.')
                    return
                }

                // The seller's own number is always slot 1.
                await activatePendingSession(sessionId, jid, 1)

                // Already live and reading messages: flip it so it can work.
                paired.authorizationStatus = 'active'

                await markConnected(row.id)

                // The greeting is a courtesy, never a dependency. It runs after
                // the pairing is already saved, and it cannot undo any of it.
                try {
                    await sendPairingWelcome(paired.socket, jid, row.seller_id)
                } catch (error) {
                    console.error('Could not send the pairing welcome.', error)
                }
            },
        )
    } catch (error: any) {
        await markFailed(row.id, error.message)
        endSession(sessionId)
    }
}

// ── catching up, and housekeeping ──────────────────────────────────────

// Anything the socket told us about is re-read here. Payloads are not
// trusted: Supabase may truncate one, or drop it entirely.
async function sweepWaiting(): Promise<void> {
    const { data, error } = await studio
        .from('pairing_requests')
        .select('id, seller_id, phone_number')
        .eq('status', 'waiting')
        .is('session_id', null)
        .order('created_at')
        .limit(20)

    if (error) {
        console.error('Could not read pairing requests.', error)
        return
    }

    // All at once: nobody waits behind the person in front of them.
    await Promise.all(
        (data ?? []).map((row: WaitingRequest) =>
            handleRequest(row).catch((error) => {
                console.error('Pairing request failed.', error)
            }),
        ),
    )
}

async function expireStaleRequests(): Promise<void> {
    const cutoff = new Date(
        Date.now() - EXPIRE_AFTER_MINUTES * 60_000,
    ).toISOString()

    const { data, error } = await studio
        .from('pairing_requests')
        .update({ status: 'expired', updated_at: new Date().toISOString() })
        .in('status', ['waiting', 'code_ready'])
        .lt('created_at', cutoff)
        .select('id, session_id')

    if (error) {
        console.error('Could not expire stale requests.', error)
        return
    }

    for (const row of data ?? []) {
        endSession(row.session_id)

        if (row.session_id) {
            await deletePendingSession(row.session_id)
        }
    }
}

export function startPairingQueue(): void {
    studio
        .channel('website_pairing_requests')
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'pairing_requests' },
            () => {
                void sweepWaiting()
            },
        )
        .subscribe((status) => {
            // Reconnected? Whatever landed while we were away is still sitting
            // there as 'waiting' — this is the only place it gets picked up.
            if (status === 'SUBSCRIBED') {
                void sweepWaiting()
            }
        })

    const timer = setInterval(() => {
        void expireStaleRequests()
    }, SWEEP_MS)

    timer.unref?.()
}
