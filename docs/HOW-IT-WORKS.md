# How Studio Bot works, start to finish

Plain-language map of the whole system as it exists right now. Read this before the
code. If this doc and the code ever disagree, the code is right — tell me and I'll fix
the doc.

---

## The one-sentence version

A WhatsApp account connects to the bot, the bot looks up **which seller that account
belongs to** in the database, and every command then acts only on that seller's data.

---

## The picture

```text
        YOUR PHONE                THE BOT PROCESS                  TWO DATABASES
        ─────────                 ───────────────                  ─────────────

   you type ".listproducts"  →  Baileys socket
                                     │
                                     ▼
                            messages.upsert event
                                     │
                                     ▼
                             handleMessage()
                                     │  "is this a dot command from me?"
                                     ▼
                             runCommand(text, session)
                                     │
                                     ▼
                          hasPermission(session, 'products.read')
                                     │  yes?
                                     ▼
                    findProductsBySeller(session.sellerId)
                                     │                          ┌──────────────────┐
                                     └─────────────────────────►│ Studio Index     │
                                                                │ products, sellers│
                                                                └──────────────────┘
                                     │
                                     ▼
                          formatProductList(products)
                                     │
                                     ▼
                             sendMessage()  →  back to your phone

   Where did session.sellerId come from?  ──► ┌──────────────────┐
                                              │ Studio-Index-Bot │
                                              │ bot_private      │
                                              │   .sessions      │
                                              │   .auth_entries  │
                                              └──────────────────┘
```

Two databases, and they never talk to each other directly. The bot process is the only
thing that touches both.

---

## The two databases, and why there are two

| | Studio-Index-Bot | Studio Index |
|---|---|---|
| project ref | `eefmoqshvefwrggjvrab` | `ckycsvzpiqfunieftxhx` |
| env var | `DATABASE_URL` | `STUDIO_INDEX_DATABASE_URL` |
| code | `src/database/db.js` | `src/database/studio-index-pg.ts` |
| holds | WhatsApp credentials + bot session metadata | sellers, products, orders |
| schema | `bot_private` | `public` |

They are separate Supabase projects, so Postgres cannot enforce "this `seller_id` is a
real seller" with a foreign key — different databases don't see each other. **Your code
is the foreign key.** That is why every query has to be written carefully by hand.

You just lived through the practical consequence of having two: pasting the Studio Index
URL into `DATABASE_URL` gave `relation "bot_private.sessions" does not exist`, because
that other project has no `bot_private` schema at all.

---

## Part 1 — Boot

```bash
node --env-file=.env index.js
```

`--env-file=.env` loads your secrets into `process.env` before any code runs. There is no
`dotenv` package in this project, so if you forget that flag, `DATABASE_URL` is missing
and the process dies immediately with a clear message. That is on purpose: fail loud at
startup, not silently at 2am.

Node 24 can run `.ts` files directly (type stripping), which is why `index.js` is allowed
to import `messageHandler.ts`.

### What `index.js` does

1. Reads `TEST_SESSION_ID` from the environment (your paired session id).
2. Prompts you for a phone number in the terminal.
3. Calls `startSession(sessionId, { phoneNumber, onCode, onError })`.

Small wart: it asks for the phone number even when the session is *already* paired and
doesn't need it. Harmless, but it's why you keep seeing that prompt.

---

## Part 2 — `prepareSession()`: the most important function

This is where the bot learns who it works for.

```js
const session = {
    id: sessionId,
    status: 'preparing',
    auth: null,
    sellerId: null,          // ← filled from the database below
    role: null,
    permissions: [],
    authorizationStatus: null,
}
```

Then, in order:

1. **Register it in a `Map`** keyed by session id. Two sessions with the same id in one
   process is a bug, so `addSession` throws.
2. **`findSessionById(sessionId)`** — one `SELECT` from `bot_private.sessions`.
3. **Fail closed.** No row → throw. Row exists but status is `pending` or `revoked` →
   throw. The session is removed from the `Map` and startup stops.
4. **Copy the facts onto the in-memory session**: `sellerId`, `role`, `permissions`,
   `authorizationStatus`.
5. **`createPostgresAuthState(sessionId)`** — loads the encrypted WhatsApp credentials and
   builds the key store Baileys needs.
6. `status = 'ready'`.

### Why in memory?

Because doing a `SELECT` on every WhatsApp message is a database round-trip you cannot
afford, and because you want *one* consistent picture of who this session is for the life
of the process. If permissions change in the database, you restart the bot. Multi-process
synchronisation is a later problem.

### Why "fail closed"?

The alternative — start anyway and work it out later — gives you a session with
`sellerId = null`. And `WHERE seller_id = $1` with a `null` parameter returns **zero
rows**, not an error. So a bug would look exactly like "this seller has no products",
which is the worst kind of wrong: silent, plausible, and it hides the real problem.

---

## Part 3 — The WhatsApp connection

`openSessionSocket(session)`:

1. Checks `session.auth.state.creds.registered`.
   - **Already paired** → just connect.
   - **Not paired** → needs `phoneNumber` + callbacks, else throws. Then
     `attachPairingListener` waits for a QR event, requests a pairing code, prints it.
2. Creates the Baileys socket, passing `auth: session.auth.state`.
3. Attaches event listeners.

### Where credentials actually live

Baileys expects an auth *shape*:

```js
{ state: { creds, keys }, saveCreds }
```

`creds` and `keys` are **inside** `state`; `saveCreds` is **outside** it. Getting that
nesting wrong is a classic Baileys mistake.

Behind that shape, `authState.js` stores everything in `bot_private.auth_entries`:

- one row for `creds`
- one row per key (`key:pre-key`, `key:session`, `key:app-state-sync-key`, …)

Each value is JSON-encoded (`BufferJSON`, which round-trips `Buffer`s), then encrypted
with **AES-256-GCM** using `SESSION_ENCRYPTION_KEY`, then stored. So the database never
holds plaintext credentials, and the encryption key lives only in `.env`. Your paired
session currently has 3,842 of these rows.

Nice detail worth knowing: `saveCreds` closes over the `creds` object that was loaded at
startup. It still works even though Baileys *mutates* credentials later, because objects
are passed by reference — Baileys changes properties on the same object the closure is
holding. It would break if someone replaced the whole object instead of mutating it.

### Events

| event | what happens |
|---|---|
| `creds.update` | save to Postgres, queued so saves never overlap; a save failure sets `status = 'auth-error'` and closes the socket |
| `connection.update` → `open` | `status = 'connected'` |
| `connection.update` → `close` | classify the reason: `restart-required` / `logged-out` / `other` |
| `messages.upsert`, `type === 'notify'` | new messages → `handleMessage()` |

`type === 'notify'` means "this just arrived". The other type, `append`, is history sync —
old messages. Handling those without care means replying to conversations from last week.

Reconnection only happens for `restart-required` disconnects, up to 3 attempts. That
recreates the socket **inside the same Node process** — it is not a process restart, and
it does not cover ordinary network drops. Baileys is also unofficial, so "works" and
"production-ready" are different words.

---

## Part 4 — One message, step by step

`handleMessage(socket, message, now, session)`:

1. **`chatId = message.key.remoteJid`** — where it came from. No message body → stop.
2. **Extract text** — WhatsApp has two places for it: `conversation` (plain text) or
   `extendedTextMessage.text` (text with formatting/links).
3. **`BOT_MARKER` check** — the bot puts invisible characters at the start of every reply.
   If an incoming message starts with them, it's the bot's own message coming back, so
   ignore it. This is how the bot avoids talking to itself.
4. **Channel path** (`@newsletter`) — experimental. It replies to `> .` messages. There is
   **no allowlist**, so treat this as a known hole, not a feature. Not part of the
   milestone.
5. **`fromMe` required** for normal chats. Only *your own* messages from your own account
   can command the bot. That is the current trust model: whoever holds the phone holds the
   bot. It is why you type `.listproducts` into your own chat and the reply comes back
   there.
6. **Must start with `.`** — otherwise it's just conversation and gets ignored.
7. **Fail closed if there's no `sellerId`** — a command without a seller identity is
   refused before it can reach a query.
8. **`runCommand(text, session)`** inside a `try/catch`. On error: log the real error for
   you, send a neutral "something went wrong" to WhatsApp. Never a stack trace in the chat,
   never silence in the terminal.

---

## Part 5 — The command layer

```ts
const commands: Record<string, Command> = {
    '.menu': menu,
    '.ping': ping,
    '.listproducts': listProducts,
}
```

- `runCommand` takes the first word, lowercases it, and looks it up. So `.listproducts`,
  `.LISTPRODUCTS` and `.listproducts now` are the same command — **arguments are ignored**.
  That's deliberate: no command can be steered by what you type.
- Each command is `async` and receives `{ session }`. Async because it may wait for
  Postgres; a `switch` returning a string cannot await.
- Commands receive the session rather than importing a global, so a command physically
  cannot act on a different seller than the one it was handed.

---

## Part 6 — The permission layer

Three inputs decide access: **role**, **permissions**, **authorizationStatus**.

```ts
function hasPermission(session, permission) {
    if (session.authorizationStatus !== 'active') return false   // 1. pending/revoked: no
    if (session.role === 'primary') return true                 // 2. primary: yes to everything
    return session.permissions.includes(permission)              // 3. secondary: only what's listed
}
```

Read the order. Status first, then role, then the list.

That is why your primary session works with `permissions = []` — it never reaches step 3.
An *empty* array means two completely different things depending on role:

- primary + `[]` → full access (implicit)
- secondary + `[]` → access to nothing (deny by default)

The permission union is exactly eight values: `products.read`, `products.create`,
`products.update`, `products.delete`, `orders.read`, `orders.update`, `customers.read`,
`analytics.read`.

The database column is `TEXT[]`, which accepts **any** string — including
`'products.reed'`. So `permission.list.ts` is the runtime allowlist, and
`findSessionById` drops values it doesn't recognise. Dropping means denying, which is the
safe direction. (A `satisfies Record<Permission, true>` in that file makes the compiler
complain if you add a permission to the type and forget the list.)

---

## Part 7 — The product query and formatter

```ts
SELECT id, name, price, status
FROM public.products
WHERE seller_id = $1
ORDER BY created_at DESC
LIMIT 20
```

- `$1` is a **parameter**, never string concatenation. That's what stops SQL injection.
- Only 4 columns. Reading 30 columns when you show 3 is wasted work and more data to leak.
- `ORDER BY created_at DESC LIMIT 20` — newest 20 only. Silent truncation for big sellers.
- `seller_id` comes from the session, never from the message.

`formatProductList`:

- empty → `'You have no products yet.'` (a real branch, not a fallback)
- `Number(product.price)` — `pg` returns `NUMERIC` as a **string** to avoid precision
  loss, so this converts it before `toLocaleString('en-NG')` can add the `₦` and thousands
  separators. Drop the `Number()` and formatting quietly stops working.

---

## Part 8 — Sending the reply

`sendMessage({ chatId, reply, socket, message, now })`:

- prepends `BOT_MARKER` so the bot can recognise its own message later
- appends `Prepared in X seconds` — cosmetic, and it's the same number as the terminal log
- sends with `quoted: message` so the reply threads under yours

The 3–6 seconds you see is `socket.sendMessage` — network to WhatsApp's servers, not your
code. The first send after connecting is always the slowest.

---

## The state machine of a session row

```text
   pending ──────────► active ──────────► revoked
   (created, no        (paired, has a      (switched off)
    whatsapp_id yet)    whatsapp_id+slot)
```

Rules the database enforces on `bot_private.sessions`:

- active rows **require** a `whatsapp_id` and a `slot`; pending/revoked have no slot
- `slot` is 1–3, and `UNIQUE (seller_id, slot)` → max 3 accounts per seller
- at most one active **primary** per seller
- one stored `whatsapp_id` can only be active in one row
- `authorization_status` is only `pending` / `active` / `revoked`

RLS is on and direct grants were revoked, but the bot connects as `postgres`, which can
bypass RLS. **So RLS is not protecting you here.** The `WHERE seller_id = $1` is.

---

## What is still missing

- **Website → bot pairing API.** The pair button needs a server that verifies the Supabase
  login and derives `seller_id` server-side. Never trust a seller id sent from a browser.
- **`.sudo <number>` flow.** Primary asks for a code, gives it to the employee. Because
  `prepareSession` now refuses `pending` rows, this needs its own entry point
  (`startPairingSession()`) — pairing and normal operation should not share one door.
- **`activatePendingSession()` is not wired** to a real `connection: 'open'` event. Right
  now the session row was created by hand.
- **Revocation, promotion, slot allocation over HTTP.** Not built.
- **Least-privilege database role.** Currently `postgres`.
- **`sessions` DDL is not in the repo** as a versioned migration. The only copy of that
  schema is the live database.
- **Writes.** `products.create` / `products.update` exist as permission names and nothing
  else. Reads first, on purpose.

---

## If you remember only five things

1. The seller id comes from `bot_private.sessions` at startup — never from the chat or a
   browser.
2. Missing row or non-active status = refuse. Fail closed, always.
3. Permission check happens **before** the query, not after it.
4. Two databases = your code is the foreign key.
5. `postgres` bypasses RLS, so every query must carry `WHERE seller_id = $1` forever.
