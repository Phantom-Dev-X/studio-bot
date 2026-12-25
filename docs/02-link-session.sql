-- 02 — Link one WhatsApp session to one seller (manual, temporary)
--
-- Where: Supabase SQL editor for the **Studio-Index-Bot** project (schema `bot_private`).
--        NOT the Studio Index project.
-- Why:  `.listproducts` needs a seller id, and the bot only learns it from this table.
--        Milestone 2 replaces this file with the website's pairing API.
--
-- Four placeholders to replace. None of them is a secret.
--
--   PASTE_SESSION_ID   same value as TEST_SESSION_ID in your .env
--   PASTE_SELLER_UUID  your Studio Index sellers.id (Supabase Auth user id)
--   PASTE_WHATSAPP     your number, digits only, no + and no spaces
--
-- The checks on this table will reject obvious mistakes: an active row needs a
-- whatsapp_id AND a slot, slot must be 1..3, and one stored WhatsApp id cannot be
-- active in two rows at once.

insert into bot_private.sessions (
    session_id,
    seller_id,
    whatsapp_id,
    role,
    permissions,
    authorization_status,
    slot
)
values (
    'PASTE_SESSION_ID',
    'PASTE_SELLER_UUID'::uuid,
    'PASTE_WHATSAPP@s.whatsapp.net',
    'primary',
    '{}'::text[],          -- a primary has implicit access; permissions stay empty
    'active',
    1
)
returning
    session_id,
    seller_id,
    whatsapp_id,
    role,
    authorization_status,
    slot;


-- ---------------------------------------------------------------------------
-- Optional: a SECONDARY session with no permissions at all.
--
-- This is how you prove `.listproducts` goes through the authorization layer and
-- not straight to SQL: pair a second phone, then bind it with slot 2, role
-- 'secondary' and an empty permissions array. Its `.listproducts` must be refused.
--
-- Then grant it products.read and restart the bot: the same command must work.
-- ---------------------------------------------------------------------------
-- insert into bot_private.sessions (
--     session_id, seller_id, whatsapp_id, role, permissions, authorization_status, slot
-- )
-- values (
--     'PASTE_SECOND_SESSION_ID',
--     'PASTE_SELLER_UUID'::uuid,
--     'PASTE_SECOND_WHATSAPP@s.whatsapp.net',
--     'secondary',
--     '{}'::text[],
--     'active',
--     2
-- )
-- returning session_id, role, permissions, slot;


-- ---------------------------------------------------------------------------
-- Verification queries (read-only)
-- ---------------------------------------------------------------------------

-- What sessions exist?
-- select session_id, seller_id, whatsapp_id, role, permissions,
--        authorization_status, slot, created_at
-- from bot_private.sessions
-- order by created_at desc;

-- Does the seller actually have products for the bot to find?
-- (Run this in the *Studio Index* project, schema public.)
-- select count(*) as product_count
-- from public.products
-- where seller_id = 'PASTE_SELLER_UUID'::uuid;
