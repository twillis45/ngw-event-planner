-- The minimum of Supabase that supabase/migrations/ assumes, on vanilla Postgres.
-- The ONE stub file for test_rls_on_postgres.py (CI job "RLS on Postgres").
-- Fake data only. Never run this against a real project: it creates roles and
-- replaces auth.* functions.
--
-- Mirrors what Supabase ships, so the policies see what they see in production:
--   * roles anon / authenticated (NOLOGIN) and service_role (BYPASSRLS);
--   * default privileges that give all three roles every table, function and
--     sequence created in public (the very default that makes 018's
--     "RLS on, no policy" posture necessary);
--   * auth.uid() / auth.role() / auth.jwt() reading the request.jwt.claims
--     setting PostgREST sets per request (definitions as in Supabase's auth schema);
--   * auth.users, storage.buckets, storage.objects with the columns the
--     migrations reference.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon')          then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role')  then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;
create schema if not exists storage;
grant usage on schema public, auth, storage to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

create table if not exists auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb,
  raw_app_meta_data  jsonb
);

create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim', true), ''),
                  nullif(current_setting('request.jwt.claims', true), ''))::jsonb $$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;
grant execute on all functions in schema auth to anon, authenticated, service_role;

create table if not exists storage.buckets (
  id text primary key,
  name text,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  owner uuid,
  owner_id text
);
alter table storage.objects enable row level security;   -- as on Supabase
grant all on all tables in schema storage to anon, authenticated, service_role;

-- The event-files bucket was made by hand in the dashboard, not by a migration
-- (022 only tightens it), so the stub plays that part.
insert into storage.buckets (id, name, public) values ('event-files', 'event-files', true)
on conflict (id) do nothing;
