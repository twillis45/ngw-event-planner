"""An event's email stops go with the event (owner approval 12/2/2026).

Attorney packet 2026-12, mismatch #8: email_stops (031) kept every emailed
address with its event id, and nothing deleted it, not even account deletion.
Migration 038 on a REAL PostgreSQL. Disposable-database fixture, like
test_retired_event_ids.py: NGW_STOPSDROP_TEST_DATABASE_URL must name an EMPTY
database whose name starts ngw_stopsdrop_test; everything runs in one
transaction that rolls back. Skipped when the variable is unset (CI has no
database). Made-up ids and @example.com addresses only.

It checks both halves of the rule: a deleted event's (or deleted account's
events') rows go; a live event's rows, stopped or not, stay, and so do the
hosts' own 'account/...' stops, even when someone names an event after one.

Red-proofed 12/3/2026: on main (no 038) the run fails; with
NGW_STOPSDROP_UNDER_TEST=none every deletion check fails and the keep checks
pass.
"""
import asyncio
import os
from pathlib import Path
from urllib.parse import urlparse

import pytest

DSN = os.environ.get("NGW_STOPSDROP_TEST_DATABASE_URL")
needs_db = pytest.mark.skipif(not DSN, reason="requires an explicit empty disposable PostgreSQL database")
ROOT = Path(__file__).resolve().parents[2] / "supabase/migrations"
BEFORE = ["001_initial_schema.sql", "002_rls_policies.sql", "004_studio_invitations.sql", "021_account_deletion.sql",
          "029_retired_event_ids.sql", "031_email_stops.sql"]
UNDER_TEST = os.environ.get("NGW_STOPSDROP_UNDER_TEST", "038_email_stops_go_with_event.sql")

SHIM = r"""do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
create schema if not exists storage;
create table if not exists storage.objects (owner uuid, owner_id text);
"""

HOST = "00000000-0000-0000-0000-0000000000a1"      # deletes one event
LEAVER = "00000000-0000-0000-0000-0000000000b2"    # deletes their account
PRANK = "00000000-0000-0000-0000-0000000000c3"     # names an event after an account key
S_HOST = "10000000-0000-0000-0000-000000000001"
S_LEAVER = "20000000-0000-0000-0000-000000000002"
S_PRANK = "30000000-0000-0000-0000-000000000003"

SEED = f"""grant select, insert, update, delete on public.events to authenticated;
insert into auth.users values ('{HOST}','e2e_host@example.com'), ('{LEAVER}','e2e_leaver@example.com'),
  ('{PRANK}','e2e_prank@example.com');
insert into public.studios (id, name) values ('{S_HOST}','E2E host'), ('{S_LEAVER}','E2E leaver'), ('{S_PRANK}','E2E prank');
insert into public.studio_members (studio_id, user_id, role) values
  ('{S_HOST}','{HOST}','owner'), ('{S_LEAVER}','{LEAVER}','owner'), ('{S_PRANK}','{PRANK}','owner');
insert into public.events (id, studio_id, data) values
  ('E2E_ev_del','{S_HOST}','{{"name":"Deleted"}}'),
  ('E2E_ev_keep','{S_HOST}','{{"name":"Kept"}}'),
  ('E2E_ev_leaver_1','{S_LEAVER}','{{"name":"Leaver one"}}'),
  ('E2E_ev_leaver_2','{S_LEAVER}','{{"name":"Leaver two"}}');
insert into public.email_stops (event_id, email, token, stopped_at) values
  ('E2E_ev_del','e2e_ana@example.com','E2E_tok_del_ana_000000001', now()),
  ('E2E_ev_del','e2e_bo@example.com','E2E_tok_del_bo_0000000002', null),
  ('E2E_ev_keep','e2e_ana@example.com','E2E_tok_keep_ana_00000003', now()),
  ('E2E_ev_keep','e2e_cy@example.com','E2E_tok_keep_cy_000000004', null),
  ('E2E_ev_gone','e2e_dee@example.com','E2E_tok_gone_dee_00000005', now()),
  ('E2E_ev_leaver_1','e2e_eli@example.com','E2E_tok_leaver1_00000006', now()),
  ('E2E_ev_leaver_2','e2e_fay@example.com','E2E_tok_leaver2_00000007', null),
  ('account/reminders','e2e_host@example.com','E2E_tok_acct_rem_00000008', now()),
  ('account/promotions','e2e_host@example.com','E2E_tok_acct_pro_00000009', now()),
  ('account/promotions','e2e_leaver@example.com','E2E_tok_acct_pro_00000010', now());
"""


def check(name, cond):
    return f"insert into results(check_name, pass) select {_q(name)}, ({cond});\n"


def _q(s):
    return "'" + s.replace("'", "''") + "'"


def has(event_id, email=None):
    w = f"event_id={_q(event_id)}" + (f" and email={_q(email)}" if email else "")
    return f"exists (select 1 from public.email_stops where {w})"


CHECKS = (
    "create table results(n serial, check_name text, pass boolean);\n"
    "grant all on results to authenticated; grant usage on sequence results_n_seq to authenticated;\n"
    + check("the one-time cleanup drops stops left by an event deleted earlier", f"not {has('E2E_ev_gone')}")
    + check("the cleanup keeps every live event's stops", f"{has('E2E_ev_del')} and {has('E2E_ev_keep')} and {has('E2E_ev_leaver_1')}")
    + check("the cleanup keeps the hosts' account stops",
            f"{has('account/reminders')} and {has('account/promotions', 'e2e_leaver@example.com')}")
    + f"set role authenticated;\nset request.jwt.claim.sub = '{HOST}';\n"
    + "delete from public.events where id='E2E_ev_del';\n"
    + f"set request.jwt.claim.sub = '{PRANK}';\n"
    + f"insert into public.events (id, studio_id, data) values ('account/promotions','{S_PRANK}','{{}}');\n"
    + "delete from public.events where id='account/promotions';\n"
    + "reset role;\n"
    + check("deleting an event drops its stops, stopped or not", f"not {has('E2E_ev_del')}")
    + check("another live event keeps its stops, and a stop stays stopped",
            "exists (select 1 from public.email_stops where event_id='E2E_ev_keep' and email='e2e_ana@example.com' and stopped_at is not null)"
            f" and {has('E2E_ev_keep', 'e2e_cy@example.com')}")
    + check("an event named after an account key cannot erase account stops",
            f"(select count(*) from public.email_stops where event_id='account/promotions') = 2")
    + f"delete from auth.users where id='{LEAVER}';\n"
    + check("account deletion removed the account's events", "not exists (select 1 from public.events where id like 'E2E_ev_leaver_%')")
    + check("account deletion drops every stop for the account's events", f"not {has('E2E_ev_leaver_1')} and not {has('E2E_ev_leaver_2')}")
    + check("account deletion leaves other accounts' stops", f"{has('E2E_ev_keep')} and {has('account/reminders')}")
    + check("the deleted account's own stop is kept (an owner decision, not changed here)",
            f"{has('account/promotions', 'e2e_leaver@example.com')}")
    + check("browser roles still have no privilege on email_stops",
            "not has_table_privilege('authenticated','public.email_stops','select')"
            " and not has_table_privilege('authenticated','public.email_stops','delete')"
            " and not has_table_privilege('anon','public.email_stops','select')"
            " and (select relrowsecurity from pg_class where oid='public.email_stops'::regclass)")
    + check("the trigger function exists and browser roles cannot call it",
            "case when to_regprocedure('public.events_drop_email_stops()') is null then false"
            " else not has_function_privilege('authenticated','public.events_drop_email_stops()','execute')"
            " and not has_function_privilege('anon','public.events_drop_email_stops()','execute') end")
)
N_CHECKS = CHECKS.count("insert into results")


async def _run():
    import asyncpg
    assert urlparse(DSN).path.lstrip("/").startswith("ngw_stopsdrop_test"), "Refusing a non-test database"
    conn = await asyncpg.connect(DSN, statement_cache_size=0)
    tx = conn.transaction(); await tx.start()
    try:
        assert await conn.fetchval("select to_regclass('public.events')") is None, "Disposable database must be empty"
        await conn.execute(SHIM)
        for m in BEFORE:
            await conn.execute((ROOT / m).read_text())
        await conn.execute(SEED)
        if UNDER_TEST != "none":
            sql = (ROOT / UNDER_TEST).read_text()
            await conn.execute(sql)
            await conn.execute(sql)          # safe to re-apply
        await conn.execute(CHECKS)
        return await conn.fetch("select check_name, pass from results order by n")
    finally:
        await tx.rollback(); await conn.close()


@needs_db
def test_an_events_email_stops_go_with_it():
    rows = asyncio.run(_run())
    failed = [r["check_name"] for r in rows if not r["pass"]]
    assert len(rows) == N_CHECKS and failed == [], failed


def test_038_is_shaped_like_its_promise_without_a_database():
    """Runs in CI (no database): the file a reviewer applies says what the
    database test proves. Red on main (no 038)."""
    sql = (ROOT / "038_email_stops_go_with_event.sql").read_text()
    body = "\n".join(l.split("--")[0] for l in sql.splitlines())
    assert "create trigger events_drop_email_stops after delete on public.events" in body
    assert "if old.id like 'account/%' then" in body
    assert "where s.event_id not like 'account/%'" in body
    assert "revoke all on public.email_stops from public, anon, authenticated;" in body
    assert "revoke all on function public.events_drop_email_stops() from public, anon, authenticated;" in body
    assert "security definer" in body and "set search_path = pg_catalog, public, pg_temp" in body
    assert "grant " not in body.lower()
