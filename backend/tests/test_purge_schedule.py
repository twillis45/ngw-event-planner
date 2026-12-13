"""The nightly purges run, and survive a bad event date (owner, 12/2/2026).

Production had no pg_cron (`cron.job` missing), so the RSVP and guest-activity
purges had never run there. Before scheduling them: 009's RSVP purge cast the
event's date with `::timestamptz`, so ONE event dated 'Saturday' or
'2026-02-30' made every run throw and delete nothing. 039 fixes that.

Two parts:
  · A static guard that runs in CI: every purge_* function in the migrations
    has a job in docs/retention/2_schedule.sql, and every *_due_for_purge
    lister has a Render cron, so a new purge cannot ship unscheduled.
  · A real-PostgreSQL fixture (NGW_PURGE_TEST_DATABASE_URL, an EMPTY database
    whose name starts ngw_purge_test; one transaction, rolled back; skipped
    when unset): bad dates, the preview counts matching what the purges
    delete, and the owner's schedule SQL run twice against a stand-in for
    pg_cron's cron schema. Made-up E2E_ ids only.

Red-proofed 12/3/2026: with NGW_PURGE_UNDER_TEST=none (009's function) the RSVP
purge throws on 'Saturday'; without 2_schedule.sql the guard fails.
"""
import asyncio
import os
import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

REPO = Path(__file__).resolve().parents[2]
MIG = REPO / "supabase/migrations"
RET = REPO / "docs/retention"
DSN = os.environ.get("NGW_PURGE_TEST_DATABASE_URL")
needs_db = pytest.mark.skipif(not DSN, reason="requires an explicit empty disposable PostgreSQL database")
UNDER_TEST = os.environ.get("NGW_PURGE_UNDER_TEST", "039_rsvp_purge_date_safe.sql")


def _sql(path):
    return "\n".join(l.split("--")[0] for l in path.read_text().splitlines())


# ── the guard (runs in CI) ───────────────────────────────────────────────────
def test_every_purge_in_the_migrations_has_a_nightly_job():
    purges = set()
    for f in sorted(MIG.glob("[0-9][0-9][0-9]_*.sql")):
        purges |= set(re.findall(r"create\s+or\s+replace\s+function\s+public\.(purge_\w+)\s*\(", _sql(f), re.I))
    assert purges >= {"purge_old_rsvp_submissions", "purge_old_guest_activity"}, purges
    schedule = _sql(RET / "2_schedule.sql")
    scheduled = set(re.findall(r"cron\.schedule\(\s*'[^']+'\s*,\s*'[^']+'\s*,\s*\$cron\$\s*select\s+public\.(purge_\w+)\(", schedule, re.I))
    assert purges == scheduled, f"unscheduled: {sorted(purges - scheduled)}; unknown: {sorted(scheduled - purges)}"
    for job in re.findall(r"cron\.schedule\(\s*'([^']+)'", schedule):
        assert f"cron.unschedule('{job}')" in schedule, f"{job} is not unscheduled first (re-running would fail)"


def test_every_purge_lister_has_a_render_cron():
    listers = set()
    for f in sorted(MIG.glob("[0-9][0-9][0-9]_*.sql")):
        listers |= set(re.findall(r"create\s+or\s+replace\s+function\s+public\.(\w+_due_for_purge)\s*\(", _sql(f), re.I))
    assert listers == {"guest_photos_due_for_purge", "receipt_photos_due_for_purge"}, listers   # a new one needs its own job here
    render = (REPO / "render.yaml").read_text()
    assert "name: ngw-guest-photo-purge" in render and "startCommand: python scripts/purge_guest_photos.py" in render
    # Receipt photos (042) are swept by that same nightly script, not a second service.
    assert "purge_receipt_photos" in (REPO / "backend/scripts/purge_guest_photos.py").read_text()
    assert "guest_photos_due_for_purge" in (REPO / "backend/app/routers/guest_photos.py").read_text()


# ── the database fixture ─────────────────────────────────────────────────────
SHIM = r"""do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public to anon, authenticated, service_role;
"""

# A stand-in for pg_cron's cron schema: same names and upsert-by-name
# behaviour, enough to run the owner's SQL. pg_extension needs a row named
# pg_cron, which a plain PostgreSQL cannot fake, so the test strips that one
# check (it is covered by reading the file).
CRON_STUB = r"""create schema cron;
create table cron.job (jobid bigserial primary key, schedule text, command text, nodename text default 'localhost',
  nodeport int default 5432, database text default current_database(), username text default current_user,
  active boolean default true, jobname text unique);
create table cron.job_run_details (jobid bigint, runid bigserial, status text, return_message text,
  start_time timestamptz, end_time timestamptz);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$
  insert into cron.job (jobname, schedule, command) values (job_name, schedule, command)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command
  returning jobid $$;
create function cron.unschedule(job_name text) returns boolean language sql as $$
  with d as (delete from cron.job where jobname = job_name returning 1) select exists (select 1 from d) $$;
"""

STUDIO = "10000000-0000-0000-0000-0000000000e2"
SEED = f"""insert into public.studios (id, name) values ('{STUDIO}','E2E purge');
insert into public.events (id, studio_id, data) values
  ('E2E_ev_saturday', '{STUDIO}', '{{"date":"Saturday"}}'),
  ('E2E_ev_feb30',    '{STUDIO}', '{{"date":"2026-02-30"}}'),
  ('E2E_ev_old',      '{STUDIO}', jsonb_build_object('date', (current_date - 200)::text)),
  ('E2E_ev_soon',     '{STUDIO}', jsonb_build_object('date', (current_date + 10)::text)),
  ('E2E_ev_trip',     '{STUDIO}', jsonb_build_object('date', (current_date - 120)::text, 'endDate', (current_date - 30)::text));
insert into public.rsvp_submissions (event_id, rsvp_code, idempotency_key, guest_name, rsvp, submitted_at) values
  ('E2E_ev_saturday','E2E_code_a','E2E_k_000000000001','E2E Ana','Yes', now() - interval '200 days'),  -- goes (fallback: old reply)
  ('E2E_ev_saturday','E2E_code_a','E2E_k_000000000002','E2E Bo','Yes',  now() - interval '5 days'),    -- stays (fallback: recent reply)
  ('E2E_ev_feb30',   'E2E_code_b','E2E_k_000000000003','E2E Cy','No',   now() - interval '5 days'),    -- goes (reads as March 2)
  ('E2E_ev_old',     'E2E_code_c','E2E_k_000000000004','E2E Dee','Yes', now() - interval '5 days'),    -- goes (date 200 days ago)
  ('E2E_ev_soon',    'E2E_code_d','E2E_k_000000000005','E2E Eli','Yes', now() - interval '300 days'),  -- stays (event ahead)
  ('E2E_ev_gone',    'E2E_code_e','E2E_k_000000000006','E2E Fay','Yes', now() - interval '200 days'),  -- goes (no event, old)
  ('E2E_ev_gone',    'E2E_code_e','E2E_k_000000000007','E2E Gus','Yes', now() - interval '5 days');    -- stays (no event, recent)
insert into public.guest_threads (id, event_id, rsvp_code, guest_key, guest_token, guest_name, created_at) values
  ('aaaaaaaa-0000-4000-8000-0000000000e1','E2E_ev_saturday','E2E_code_a','k1','E2E_tok_000000000000000001','E2E Ana', now() - interval '200 days'),
  ('aaaaaaaa-0000-4000-8000-0000000000e2','E2E_ev_trip',    'E2E_code_t','k2','E2E_tok_000000000000000002','E2E Bo',  now() - interval '200 days'),
  ('aaaaaaaa-0000-4000-8000-0000000000e3','E2E_ev_old',     'E2E_code_c','k3','E2E_tok_000000000000000003','E2E Cy',  now() - interval '5 days');
insert into public.guest_messages (thread_id, event_id, author, body) values
  ('aaaaaaaa-0000-4000-8000-0000000000e1','E2E_ev_saturday','guest','Parking?'),
  ('aaaaaaaa-0000-4000-8000-0000000000e3','E2E_ev_old','guest','Bring anything?');
insert into public.invite_opens (rsvp_code, guest_key, event_id, last_opened_at) values
  ('E2E_code_a','k1','E2E_ev_saturday', now() - interval '200 days'),
  ('E2E_code_d','k5','E2E_ev_soon', now() - interval '200 days');
insert into public.invite_open_days (event_id, day, opens) values
  ('E2E_ev_feb30', current_date - 1, 3), ('E2E_ev_soon', current_date - 200, 2);
insert into public.invite_open_devices (event_id, day, device_hash) values
  ('E2E_ev_soon', current_date - 5, repeat('a', 64)), ('E2E_ev_soon', current_date, repeat('b', 64));
"""


async def _run():
    import asyncpg
    assert urlparse(DSN).path.lstrip("/").startswith("ngw_purge_test"), "Refusing a non-test database"
    conn = await asyncpg.connect(DSN, statement_cache_size=0)
    tx = conn.transaction(); await tx.start()
    out = {}
    try:
        assert await conn.fetchval("select to_regclass('public.events')") is None, "Disposable database must be empty"
        await conn.execute(SHIM)
        for m in ["001_initial_schema.sql", "009_rsvp_submissions.sql", "024_guest_messages.sql"]:
            await conn.execute((MIG / m).read_text())
        if UNDER_TEST != "none":
            sql = (MIG / UNDER_TEST).read_text()
            await conn.execute(sql); await conn.execute(sql)              # safe to re-apply
        await conn.execute(SEED)
        out["privileges"] = await conn.fetchrow(
            "select has_function_privilege('anon','public.purge_old_rsvp_submissions(integer)','execute') as anon,"
            " has_function_privilege('authenticated','public.purge_old_rsvp_submissions(integer)','execute') as auth,"
            " has_function_privilege('service_role','public.purge_old_rsvp_submissions(integer)','execute') as svc")
        preview = {r["would_delete"]: r["rows"] for r in await conn.fetch((RET / "1_preview_counts.sql").read_text())}
        out["preview"] = preview
        sp = conn.transaction(); await sp.start()
        try:
            out["rsvps_deleted"] = await conn.fetchval("select public.purge_old_rsvp_submissions(90)")
            out["rsvp_error"] = None
            await sp.commit()
        except Exception as e:                                            # 009's cast throws here
            out["rsvp_error"] = f"{type(e).__name__}: {e}"
            await sp.rollback()
        out["rsvps_left"] = sorted(r["guest_name"] for r in await conn.fetch("select guest_name from public.rsvp_submissions"))
        before_msgs = await conn.fetchval("select count(*) from public.guest_messages")
        before_dev = await conn.fetchval("select count(*) from public.invite_open_devices")
        out["guest_deleted"] = await conn.fetchval("select public.purge_old_guest_activity(90)")
        out["msgs_deleted"] = before_msgs - await conn.fetchval("select count(*) from public.guest_messages")
        out["dev_deleted"] = before_dev - await conn.fetchval("select count(*) from public.invite_open_devices")
        out["threads_left"] = sorted(r["event_id"] for r in await conn.fetch("select event_id from public.guest_threads"))
        # The owner's schedule SQL, twice, against the stand-in (pg_extension check stripped).
        await conn.execute(CRON_STUB)
        sched = (RET / "2_schedule.sql").read_text()
        stripped = re.sub(r"if not exists \(select 1 from pg_extension where extname = 'pg_cron'\) then\s*raise exception[^;]*;\s*end if;", "", sched)
        assert stripped != sched, "the pg_cron check moved; update the test's strip"
        sp = conn.transaction(); await sp.start()
        try:
            await conn.execute(stripped); await conn.execute(stripped)
            out["schedule_error"] = None
            await sp.commit()
        except Exception as e:
            out["schedule_error"] = f"{type(e).__name__}: {e}"
            await sp.rollback()
        out["jobs"] = [tuple(r) for r in await conn.fetch("select jobname, schedule, trim(command) from cron.job order by jobname")]
        stmts = [q for q in (RET / "4_verify.sql").read_text().split(";") if re.sub(r"--[^\n]*", "", q).strip()]
        out["verify"] = [len(await conn.fetch(q)) for q in stmts]
        return out
    finally:
        await tx.rollback(); await conn.close()


@needs_db
def test_the_purges_survive_bad_dates_and_the_schedule_sql_runs():
    o = asyncio.run(_run())
    assert o["rsvp_error"] is None, o["rsvp_error"]
    assert o["rsvps_deleted"] == 4 and o["rsvps_left"] == ["E2E Bo", "E2E Eli", "E2E Gus"], o
    assert tuple(o["privileges"]) == (False, False, True), "039 must keep 019's grants"
    p = o["preview"]
    assert p["rsvp_submissions (purge-rsvps)"] == o["rsvps_deleted"], p
    threads = p["guest_threads, with their messages (purge-guest-activity)"]
    opens = p["invite_opens (purge-guest-activity)"]
    days = p["invite_open_days (purge-guest-activity)"]
    assert (threads, opens, days) == (2, 1, 1), p      # Saturday (old activity) and the old event's; the trip ended 30 days ago
    assert threads + opens + days == o["guest_deleted"], (p, o["guest_deleted"])
    assert p["guest_messages in those threads (cascade)"] == o["msgs_deleted"] == 2, p
    assert p["invite_open_devices older than yesterday (purge-guest-activity)"] == o["dev_deleted"] == 1, p
    assert o["threads_left"] == ["E2E_ev_trip"], o["threads_left"]
    assert o["schedule_error"] is None, o["schedule_error"]
    assert o["jobs"] == [("purge-guest-activity", "15 4 * * *", "select public.purge_old_guest_activity(90);"),
                         ("purge-rsvps", "0 4 * * *", "select public.purge_old_rsvp_submissions(90);")], o["jobs"]
    assert o["verify"] == [2, 0], o["verify"]          # both jobs listed; no runs yet
