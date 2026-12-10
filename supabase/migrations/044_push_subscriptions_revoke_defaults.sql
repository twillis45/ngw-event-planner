-- 044 — push_subscriptions: take back the default grants (found by the attestation, 12/9/2026).
--
-- 033 revoked everything from public and anon and granted select, insert and delete to
-- authenticated, but never revoked what Supabase's default privileges had already given
-- authenticated on the new table. The attestation's 033 check found authenticated holding
-- update, truncate, references and trigger as well. The policies cover only select, insert
-- and delete, so an update matched no rows, but TRUNCATE skips row-level security.
-- The owner ran these two statements by hand on 12/9/2026; this file makes a fresh
-- database match. Safe to re-apply.

revoke all on public.push_subscriptions from authenticated;
grant select, insert, delete on public.push_subscriptions to authenticated;
