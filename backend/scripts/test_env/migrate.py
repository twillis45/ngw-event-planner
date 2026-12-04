"""Apply every migration from this checkout to the TEST Supabase project.

    cd backend
    TEST_DATABASE_URL='postgresql://...test project...' \
      python scripts/test_env/migrate.py --project-ref <test project ref>

Order (backend/MIGRATIONS.md, "A NEW database"; supabase/migrations/README.md):
  1. supabase/migrations/*.sql, in numeric order (the canonical schema);
  2. backend/migrations: 0001, 0002, then 0003b (NOT 0003), then 0004 onward.

Each file runs once, in its own transaction, and is recorded in
test_env.applied, so a re-run applies only what is new. Refuses to touch any
database that is not an empty test project (guard.py). Never reads
DATABASE_URL. Production is migrated by the Supabase GitHub integration and
by hand (backend/MIGRATIONS.md), never by this script.
"""
import argparse
import asyncio
import pathlib
import re
import sys

import asyncpg

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import guard  # noqa: E402

REPO = pathlib.Path(__file__).resolve().parents[3]
SUPA = REPO / "supabase" / "migrations"
BACK = REPO / "backend" / "migrations"

# Stand-ins for what a Supabase project already has. ONLY with --local-shim,
# for a plain local PostgreSQL (tests, a laptop); a real Supabase project has
# the real ones and must never get these.
LOCAL_SHIM = r"""
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create extension if not exists pgcrypto;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text,
  created_at timestamptz default now(), raw_app_meta_data jsonb default '{}', raw_user_meta_data jsonb default '{}');
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create or replace function auth.role() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.role', true), '') $$;
create or replace function auth.email() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.email', true), '') $$;
grant usage on schema auth to anon, authenticated, service_role;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[], owner uuid, created_at timestamptz default now(),
  updated_at timestamptz default now());
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text,
  name text, owner uuid, owner_id text, metadata jsonb, created_at timestamptz default now(),
  updated_at timestamptz default now(), last_accessed_at timestamptz);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
"""


def ordered_files() -> list:
    def num(p):
        m = re.match(r"(\d+)", p.name)
        return (int(m.group(1)) if m else 10**6, p.name)
    supa = sorted((p for p in SUPA.glob("*.sql")), key=num)
    back = sorted((p for p in BACK.glob("*.sql") if p.name != "0003_studios.sql"), key=num)
    return supa + back


async def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--project-ref", default="")
    ap.add_argument("--local-shim", action="store_true",
                    help="a plain local PostgreSQL only: add stand-ins for Supabase's roles, auth and storage")
    args = ap.parse_args(argv)
    url = guard.database_url()
    conn = await asyncpg.connect(url)
    try:
        await guard.refuse_unless_test_project(conn, url, args.project_ref, args.local_shim)
        if args.local_shim:
            await conn.execute(LOCAL_SHIM)
        await conn.execute("create schema if not exists test_env; "
                           "revoke all on schema test_env from public; "
                           "create table if not exists test_env.applied (file text primary key, at timestamptz default now())")
        done = {r["file"] for r in await conn.fetch("select file from test_env.applied")}
        applied = 0
        for f in ordered_files():
            key = f"{f.parent.parent.name}/{f.parent.name}/{f.name}"
            if key in done:
                continue
            try:
                async with conn.transaction():
                    await conn.execute(f.read_text(encoding="utf-8"))
                    await conn.execute("insert into test_env.applied (file) values ($1)", key)
            except Exception as e:  # noqa: BLE001
                print(f"FAILED at {key}: {type(e).__name__}: {e}", file=sys.stderr)
                print(f"{applied} applied before it; fix and re-run, the applied ones are skipped.", file=sys.stderr)
                return 1
            applied += 1
            print(f"applied {key}")
        print(f"done: {applied} applied, {len(done)} already applied")
        return 0
    finally:
        await conn.close()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
