# Walkthrough — Milestone 1

One entry per slice. Each entry is: **what changed**, **why it had to**, **what breaks
silently if it is wrong**, **the concept**, and a question to answer before moving on.
Review this with the diff open, not instead of the diff.

---

## 01 — Test cleanup stopped leaking rows

**Files:** `tests/test-session-repository-write.ts`

**What changed.** The cleanup used to be:

```sql
DELETE FROM bot_private.sessions
WHERE session_id = $1 AND authorization_status = 'pending'
```

Now it is:

```sql
DELETE FROM bot_private.sessions
WHERE session_id = $1
RETURNING session_id
```

and the script checks `rowCount === 1` before saying "row removed".

**Why.** The test creates a row as `pending`, then calls `activatePendingSession()`,
which flips it to `active`. Only *then* does cleanup run. So the `AND authorization_status
= 'pending'` predicate matched **zero rows** — the test passed, printed a happy message,
and left a real row behind in the database every single run.

**Silent failure mode.** A cleanup that deletes nothing still *succeeds*. SQL does not
throw when a `DELETE` matches no rows. Without `RETURNING`, the script cannot tell
"deleted a row" apart from "found nothing" — both look like success.

**Concept.** `rowCount` / `RETURNING` is how you check that a write actually happened.
Rule of thumb: every `UPDATE` and `DELETE` you care about should either use `RETURNING`
or assert `rowCount`. A write that reports nothing is not a write you can trust.

**Check yourself.** Why does a `DELETE` that removes 0 rows not throw an error?

---

## 02 — One manual row linking a session to a seller

**Files:** `docs/02-link-session.sql` (you run it in Supabase; no application code)

**What changed.** Nothing in the repo. One row is inserted into `bot_private.sessions`
with `authorization_status = 'active'`, `role = 'primary'`, `slot = 1`.

**Why.** `.listproducts` cannot work until the bot knows which seller the connected
WhatsApp account belongs to. Until Milestone 2's pairing API exists, this insert is the
stand-in. It is **scaffolding**, not architecture: the pairing API will write this same
row, and nothing else in the codebase changes when it does.

**Why not a script.** Because the table's own checks are the lesson. An active row
without a `whatsapp_id`, or a slot of `4`, or two active primaries for one seller — the
constraints reject each of those, and the error messages tell you what the schema
believes. That is the schema teaching you its rules.

**Failure modes to expect.**
- `whatsapp_id` must be digits + `@s.whatsapp.net`, no `+`, no spaces.
- Slot must be 1..3, and active rows require one.
- `one_active_primary_per_seller` rejects a second active primary for the same seller.
- A seller id that does not exist in the *other* project still inserts fine. There is
  no cross-database foreign key, so a typo'd seller id is silent here and shows up later
  as `.listproducts` returning "You have no products yet."

**Concept.** Foreign keys only protect you inside one database. Across two Supabase
projects, *your code* is the foreign key.

**Check yourself.** Why can't Postgres enforce that `seller_id` points at a real seller?

---

## 03 — The session now loads a seller identity, and fails closed

**Files:** `src/sessions/sessionManager.js`, `src/sessions/session.repository.ts`,
`src/permissions/permission.list.ts`

**What changed.**

1. `prepareSession()` calls `findSessionById(sessionId)` before doing anything else.
2. No row → throw. Row not `active` → throw. Either way the session is removed from the
   Map and startup stops with a readable message.
3. `sellerId`, `role`, `permissions`, `authorizationStatus` are copied onto the
   in-memory session.
4. The repository drops permissions it does not recognise, using a runtime list in
   `permission.list.ts`.

**Why.** The in-memory session previously knew its auth credentials but not whose
business it was. Anything it did would have had to guess a seller id — and the only
places a seller id could come from are the browser or the chat, neither of which can be
trusted.

**Fail closed vs. fail open.** A missing row is not a warning, it is a refusal. The
alternative — start anyway, "sort out permissions later" — is how a bot ends up running
commands with `sellerId = undefined`, which in a query like `WHERE seller_id = $1`
returns *nothing* and looks like "you have no products", not like a bug.

**Why drop unknown permissions instead of throwing?** The `TEXT[]` column accepts any
string. A row could contain `'products.reed'` from a typo. Dropping it denies access
(safe direction); throwing would crash a session over a bad string. Deny quietly, but
`assert` loudly at the place where permissions are *written* (Milestone 2).

**Consequence to remember.** Because a `pending` row now stops startup, a brand-new
unpaired session cannot start through `prepareSession()`. Milestone 2 needs an explicit
pairing entry point (`startPairingSession()`) that allows `pending` only while a code is
being issued. That is deliberate: pairing and normal operation should not share one
door.

**Concept.** Load authorization state once at startup into memory, not per message.
A `SELECT` on every WhatsApp message is a database round-trip you cannot afford, and it
also means a permission change mid-run would apply instantly in some places and not
others.

**Check yourself.** Why is `sellerId = undefined` worse than a thrown error in a
`WHERE seller_id = $1` query?

---

## 04 — The command path became async and carries the session

**Files:** `src/messages/messageHandler.ts`, `src/messages/commandHandler.ts`,
`src/sessions/sessionEvents.js`

**What changed.**

1. `handleMessage(socket, message, now, session)` — the session is now an argument.
2. `CommandHandler(text)` returning a string is replaced by `runCommand(text, session)`
   returning a `Promise<string>`.
3. Commands live in a `Record<string, Command>` table instead of a `switch`.
4. A command that throws is logged and answered with a safe message instead of silence.
5. A command attempted with no `sellerId` is refused before it can reach a query.

**Why a router table.** `.listproducts` has to wait for Postgres, so every command has
to be `async` — a `switch` that returns strings cannot await. Once commands are async,
a lookup table is clearer than a `switch`, and each command becomes a small named
function you can read in one screen.

**Why pass `session` instead of importing it.** Commands should receive what they are
allowed to know. A command that gets `{ sellerId, role, permissions }` cannot accidentally
reach for a global "current session" and act on the wrong seller when three sessions are
running in one process.

**Silent failure mode we removed.** `handleMessage(...).catch(() => console.error('Could
not handle an incoming message.'))` threw away the error object. You would see "could not
handle" and have no idea why. Now the error is logged, *and* the chat gets a neutral
message — the user sees a failure, the developer sees the cause, and no stack trace leaks
into WhatsApp.

**Concept.** Do not swallow errors. Either handle them or let them surface, but never
`catch(() => {})` in a path a human is waiting on.

**Check yourself.** Why can't `.listproducts` live in a `switch` that returns a string?

---

## 05 — `.listproducts`, behind the permission gate

**Files:** `src/messages/commandHandler.ts` (plus the existing
`product.repository.ts` / `product.formatter.ts`, unchanged)

**What changed.** `.listproducts` first asks `hasPermission(session, 'products.read')`.
Denied → a plain refusal, and the database is never touched. Allowed →
`findProductsBySeller(session.sellerId)` → `formatProductList()`.

**Why the order matters.** Permission check first, query second. If you query and then
filter, you have already moved another seller's rows into your process.

**Why the seller id is safe here.** It came from `bot_private.sessions` at startup, not
from the message text. Nobody can type `.listproducts <someone-elses-uuid>` and get
anything, because the argument is ignored.

**The `numeric` detail.** `pg` returns `NUMERIC` as a **string** so large decimals do not
lose precision. `formatProductList()` handles this with `Number(product.price)`. Do not
"simplify" that away — dropping it prints `₦1500` as `₦1500` maybe, or breaks on
formatting, depending on the value.

**What this does not protect against.** The bot DB pool connects as `postgres`, which can
bypass RLS. So the `WHERE seller_id = $1` in the query is the *only* thing keeping
sellers apart. Any future query that forgets it is a data leak, not a bug. Milestone 3
fixes the role; until then, every query gets an explicit seller scope.

**Concept.** Deny by default. Access is something granted, never something assumed —
and the permission check is a gate in front of the data, not a filter after it.

**Check yourself.** A secondary session has `products.update` but not `products.read`.
What does `.listproducts` return, and why is that the correct answer?
