"""What a co-host may change, on a REAL PostgreSQL (concept C14, owner 12/8/2026).

Same disposable-database fixture as test_event_cohosts_rls.py:
NGW_COHOST_TEST_DATABASE_URL must name an EMPTY database whose name starts
ngw_cohost_test; everything runs in one transaction that rolls back. Skipped
when the variable is unset.

It applies 001 + 002 + 026 + 041, then signs in as a co-host whose host keeps
money and hand-offs (the concept's defaults for a new co-host) and records what
each edit does. The host is never checked. Red-proof: dropping the
events_cohost_roles trigger turns the three "refused" checks red.
"""
import asyncio
import os
from pathlib import Path
from urllib.parse import urlparse

import pytest

import importlib.util as _ilu

# The tests directory is not a package here (CI collects it by path), so the
# sibling's SHIM is loaded by file, not by a relative import.
_spec = _ilu.spec_from_file_location("_event_cohosts_rls_shim", Path(__file__).with_name("test_event_cohosts_rls.py"))
_mod = _ilu.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
SHIM = _mod.SHIM

DSN = os.environ.get("NGW_COHOST_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires an explicit empty disposable PostgreSQL database")
ROOT = Path(__file__).resolve().parents[2] / "supabase/migrations"
MIGRATIONS = ["001_initial_schema.sql", "002_rls_policies.sql", "026_event_cohosts.sql", "041_cohost_roles.sql"]

PLAN = ('{"name":"Cookout","totalBudget":800,'
        '"vendors":[{"id":"v1","name":"Party Rentals","cost":320,"depositPaid":false}],'
        '"ros":[{"time":"15:00","segment":"Doors"}],'
        '"timeline":[{"id":"t1","task":"Shop the list","owner":""},{"id":"t2","task":"Fire the pit","owner":"Jordan"}]}')

SCENARIOS = r"""grant select, insert, update, delete on public.events to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','host@example.test'),
  ('00000000-0000-0000-0000-0000000000c1','cohost@example.test'),
  ('00000000-0000-0000-0000-0000000000c2','old@example.test');
insert into public.studios (id, name) values ('10000000-0000-0000-0000-000000000001','S1'),('20000000-0000-0000-0000-000000000002','S2');
insert into public.studio_members (studio_id, user_id, role) values
  ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000a1','owner'),
  ('20000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c1','owner');
insert into public.events (id, studio_id, data) values ('ev','10000000-0000-0000-0000-000000000001', '__PLAN__'::jsonb);
-- A NEW co-host: the concept's defaults (money and hand-offs stay with the host).
insert into public.event_cohosts (event_id, email, user_id, invited_by, accepted_at) values
  ('ev','cohost@example.test','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1', now());

create table results(n serial, check_name text, pass boolean);
grant all on results to authenticated; grant usage on sequence results_n_seq to authenticated;

insert into results(check_name, pass) select 'a new co-host gets the concept defaults',
  (select not can_money and can_message and can_run_of_show and not can_hand_off from public.event_cohosts where email='cohost@example.test');

set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
-- Allowed: a plain change and the run of show.
update public.events set data = jsonb_set(data, '{name}', '"Cookout!"') where id='ev';
update public.events set data = jsonb_set(data, '{ros}', '[{"time":"15:30","segment":"Doors"}]') where id='ev';
reset role;
insert into results(check_name, pass) select 'a co-host still changes the plan and the run of show',
  (select data->>'name' = 'Cookout!' and data->'ros'->0->>'time' = '15:30' from public.events where id='ev');

set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  begin
    update public.events set data = jsonb_set(data, '{vendors,0,depositPaid}', 'true') where id='ev';
    insert into results(check_name, pass) values ('money is refused', false);
  exception when others then insert into results(check_name, pass) values ('money is refused', sqlerrm like 'cohost_not_allowed:money%'); end;
  begin
    update public.events set data = jsonb_set(data, '{totalBudget}', '500') where id='ev';
    insert into results(check_name, pass) values ('the budget is refused', false);
  exception when others then insert into results(check_name, pass) values ('the budget is refused', sqlerrm like 'cohost_not_allowed:money%'); end;
  begin
    update public.events set data = jsonb_set(data, '{timeline,0,owner}', '"Rae"') where id='ev';
    insert into results(check_name, pass) values ('a hand-off is refused', false);
  exception when others then insert into results(check_name, pass) values ('a hand-off is refused', sqlerrm like 'cohost_not_allowed:hand_off%'); end;
end $$;
-- A step's words are not its owner: changing them is allowed.
update public.events set data = jsonb_set(data, '{timeline,0,task}', '"Shop the list today"') where id='ev';
reset role;
insert into results(check_name, pass) select 'a step''s words still change', (select data->'timeline'->0->>'task' = 'Shop the list today' from public.events where id='ev');

-- The host turns run of show off for them.
update public.event_cohosts set can_run_of_show = false where email='cohost@example.test';
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  begin
    update public.events set data = jsonb_set(data, '{ros}', '[]') where id='ev';
    insert into results(check_name, pass) values ('run of show is refused once the host keeps it', false);
  exception when others then insert into results(check_name, pass) values ('run of show is refused once the host keeps it', sqlerrm like 'cohost_not_allowed:run_of_show%'); end;
end $$;
reset role;

-- The host is never checked.
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
update public.events set data = jsonb_set(jsonb_set(data, '{totalBudget}', '650'), '{timeline,0,owner}', '"Rae"') where id='ev';
reset role;
insert into results(check_name, pass) select 'the host changes money and owners freely',
  (select data->>'totalBudget' = '650' and data->'timeline'->0->>'owner' = 'Rae' from public.events where id='ev');

insert into results(check_name, pass) select 'the rule cannot be called from the browser',
  not has_function_privilege('authenticated', 'public.events_cohost_roles()', 'execute');
"""


async def _run():
    import asyncpg
    assert urlparse(DSN).path.lstrip("/").startswith("ngw_cohost_test"), "Refusing a non-test database"
    conn = await asyncpg.connect(DSN, statement_cache_size=0)
    tx = conn.transaction(); await tx.start()
    try:
        assert await conn.fetchval("select to_regclass('public.events')") is None, "Disposable database must be empty"
        await conn.execute(SHIM)
        for m in MIGRATIONS:
            await conn.execute((ROOT / m).read_text())
        await conn.execute(SCENARIOS.replace("__PLAN__", PLAN.replace("'", "''")))
        return await conn.fetch("select check_name, pass from results order by n")
    finally:
        await tx.rollback(); await conn.close()


def test_a_cohost_changes_only_what_the_host_lets_them():
    rows = asyncio.run(_run())
    failed = [r["check_name"] for r in rows if not r["pass"]]
    assert len(rows) == 9 and failed == [], failed


def test_existing_cohosts_keep_what_they_had():
    """041 on a database that already has a co-host row: money, the run of show
    and hand-offs stay open; messaging (which they never had) stays closed."""
    async def run():
        import asyncpg
        conn = await asyncpg.connect(DSN, statement_cache_size=0)
        tx = conn.transaction(); await tx.start()
        try:
            await conn.execute(SHIM)
            for m in MIGRATIONS[:3]:
                await conn.execute((ROOT / m).read_text())
            await conn.execute("""insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','h@example.test');
              insert into public.studios (id, name) values ('10000000-0000-0000-0000-000000000001','S1');
              insert into public.events (id, studio_id, data) values ('ev','10000000-0000-0000-0000-000000000001','{}');
              insert into public.event_cohosts (event_id, email, invited_by) values ('ev','old@example.test','00000000-0000-0000-0000-0000000000a1');""")
            await conn.execute((ROOT / MIGRATIONS[3]).read_text())
            return await conn.fetchrow("select can_money, can_message, can_run_of_show, can_hand_off from public.event_cohosts")
        finally:
            await tx.rollback(); await conn.close()
    r = asyncio.run(run())
    assert (r["can_money"], r["can_message"], r["can_run_of_show"], r["can_hand_off"]) == (True, False, True, True)
