# Milestone 1 — `.listproducts` works for a connected session

Written 2026-12-25. This is the one-page plan + recap. Read this first when you come
back to the project after a break; it replaces "what was I doing a week ago?".

---

## 1. Where the project is right now

```text
index.js
  reads TEST_SESSION_ID
  asks for a phone number
  -> startSession(sessionId)

sessionManager.prepareSession()      <-- in-memory session lives here (a Map)
  { id, status, auth }               <-- no sellerId, no role, no permissions
  auth = createPostgresAuthState()   <-- encrypted Baileys creds in Postgres

sessionManager.openSessionSocket()   <-- real Baileys socket, pairing works today
  -> attachPairingListener()         <-- you pair with a code
  -> attachSessionEvents(socket, session)
        messages.upsert -> handleMessage(socket, message, now)
              -> ".menu" / ".ping"  only
```

Meanwhile, in the database, a *second* table already exists and is fully built but
nothing reads it at runtime:

```text
bot_private.sessions   (one row per WhatsApp account)
  session_id, seller_id, whatsapp_id, role,
  permissions[], authorization_status, slot
```

and `src/sessions/session.repository.ts` already has
`findSessionById()` / `createPendingSession()` / `activatePendingSession()` —
**imported only by tests today.**

### The gap, in one sentence

The bot knows *which WhatsApp account* it is (auth entries), but it has no idea
*which seller it works for* or *what that seller allows it to do* (the `sessions` row).
`.listproducts` needs exactly those two things, so the whole milestone is: **give the
in-memory session a seller identity, then read products with it.**

```text
auth_entries  ->  "this is WhatsApp number X"        (works today)
sessions row  ->  "X is seller S, primary, active"   (built, never loaded)
                         |
                         v
                  .listproducts reads products of S
```

---

## 2. Definition of done

All five must be true, and each one is something you can see with your own eyes:

1. `bot_private.sessions` has one **active** row for `TEST_SESSION_ID` with a real
   `seller_id` and `slot` 1.
2. Starting the bot **fails closed with a clear message** if that row is missing,
   `pending`, or `revoked`. (Not a crash, not a silent "unknown command".)
3. `.listproducts` sent from the paired WhatsApp returns **your real products**,
   formatted by `formatProductList()`.
4. A **secondary** session without `products.read` gets a permission denial, not a
   product list. This is the proof that step 3 went through the authorization layer
   and not straight to SQL.
5. `pnpm exec tsc --noEmit` is clean, and the session-repository test leaves **no**
   rows behind.

---

## 3. Build slices (each one reviewable on its own)

Small on purpose. Same 5 files, no sprawling refactor.

| # | Slice | Files | Teaches |
|---|---|---|---|
| 01 | Fix the test cleanup so tests stop leaking rows | `tests/test-session-repository-write.ts` | `DELETE ... WHERE status='pending'` matches 0 rows *after* an `UPDATE`; `RETURNING` + `rowCount` is how you tell the truth |
| 02 | Dev script: link one session to one seller (create + activate a row) | `scripts/link-session.ts` (new) | why slot allocation exists; this is **temporary scaffolding** the pairing API will replace later |
| 03 | Load the session record at startup, fail closed | `src/sessions/sessionManager.js` | in-memory vs. database state; fail-closed vs. fail-open; why we don't query the DB on every message |
| 04 | Make the command path able to be async + carry the session | `src/messages/messageHandler.ts`, `commandHandler.ts` | why a `switch` returning strings can't wait for Postgres, and what a command router is |
| 05 | Implement `.listproducts` with the permission gate | `src/messages/commandHandler.ts` + existing product modules | seller-scoped queries, `numeric` → string from `pg`, deny-by-default |

Slice 05 is the only one that touches real data, and it only *reads*.

---

## 4. Deliberately NOT in this milestone

Named so we don't drift into them:

- website → bot pairing API, token verification, deriving `seller_id` server-side
- `activatePendingSession()` wired to a real `connection: 'open'` event
  (slice 02 stands in for it so the milestone can finish without it)
- secondary-session creation flow, revocation, promotion
- AI, caching, billing, credits
- the `postgres`-role / least-privilege database work
- `sessions` DDL checked in as a versioned migration
- write commands (`products.create` / `update`) — read-only first, always

---

## 6. Decisions locked in on 2026-12-25

Things that were open questions and are now answered. Update this list, not just chat.

- **Secondary pairing UX:** the primary types `.sudo 2349XXXXXXXX` in WhatsApp, the bot
  replies with a pairing code, the primary hands that code to the employee, the employee
  pairs. No website step for secondaries. (This closes the handoff's open question about
  how a secondary's pairing code is delivered.)
- **Website pairing:** the Studio Index website is already built. Milestone 2 only wires
  the existing pair button to the bot — it is not a site rebuild.
- **Manual DB writes:** accepted for Milestone 1 (`docs/02-link-session.sql`).
- **Supabase auth for the agent:** deferred. Do not ask for credentials; nothing here
  needs them.
- **`.sudo` implication for slice 03:** because `prepareSession()` now refuses a
  `pending` row, Milestone 2 needs a separate pairing entry point that is allowed to run
  while a row is still `pending`. Pairing and normal operation use different doors.

---

## 7. Known risks / things that may bite

- **Runtime loaders.** `index.js` is JavaScript but imports `.ts` files
  (`messageHandler.ts`). Plain `node` can't do that; it needs `tsx`. Slice 05 pulls in
  two more `.ts` modules, so the start command matters. Confirm how the bot is started.
- **Import-time env checks.** `src/database/studio-index-pg.ts` throws at import time
  if `STUDIO_INDEX_DATABASE_URL` is unset. Once `.listproducts` imports the product
  repository, the bot depends on *both* pools being configured.
- **`pg` returns `numeric` as a string.** `formatProductList()` already handles this
  with `Number(product.price)` — don't "simplify" that away.
- **The existing paired session has 3,842 auth rows and no `sessions` row yet.** Do not
  link it to a seller without an explicit decision from you.
- **The bot DB pool reports `current_user = postgres`,** which can bypass RLS. Every
  query must stay explicitly seller-scoped (`WHERE seller_id = $1`), because RLS is not
  a safety net on this connection.
