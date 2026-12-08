"""Receipt photos (migration 041) on a REAL PostgreSQL: which files are due, and who can read the table.

Needs NGW_RECEIPT_PHOTOS_TEST_DATABASE_URL: an EMPTY database named ngw_rls_test* on a
LOCAL server (its own database, not the one test_rls_on_postgres.py uses). Skipped when
unset. Fake data only; every test rolls back.

Pins the deletion rules the nightly sweep relies on:
  - a photo whose receipt was deleted is due (after the grace);
  - a photo removed from its receipt is due (after the grace);
  - a photo whose plan was deleted is due at once;
  - a photo still named by a receipt, or inside the grace, is not due;
  - a plan with a malformed foodReceipts does not stop the sweep;
and that a signed-in browser (even one forging an admin claim) reads and writes nothing.
"""
import asyncio
import json
import os
from pathlib import Path
from urllib.parse import urlparse

import pytest

DSN = os.environ.get("NGW_RECEIPT_PHOTOS_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires NGW_RECEIPT_PHOTOS_TEST_DATABASE_URL (an empty local ngw_rls_test* database)")

REPO = Path(__file__).resolve().parents[2]
STUB = Path(__file__).resolve().parent / "pg_support" / "supabase_stub.sql"
MIGRATIONS = sorted((REPO / "supabase" / "migrations").glob("[0-9][0-9][0-9]_*.sql"))


@pytest.fixture(scope="module")
def db():
    import asyncpg
    u = urlparse(DSN)
    assert u.path.lstrip("/").startswith("ngw_rls_test"), "refusing a database not named ngw_rls_test*"
    assert (u.hostname or "") in ("", "localhost", "127.0.0.1", "::1"), "refusing a non-local server"
    loop = asyncio.new_event_loop()
    conn = loop.run_until_complete(asyncpg.connect(DSN))
    assert loop.run_until_complete(conn.fetchval("select count(*) from pg_tables where schemaname = 'public'")) == 0, "database is not empty"

    async def apply():
        await conn.execute(STUB.read_text())
        for path in MIGRATIONS:
            await conn.execute(path.read_text())
    loop.run_until_complete(apply())
    yield loop, conn
    loop.run_until_complete(conn.close())
    loop.close()


def run(db, fn):
    loop, conn = db

    async def go():
        tr = conn.transaction()
        await tr.start()
        try:
            return await fn(conn)
        finally:
            await tr.rollback()
    return loop.run_until_complete(go())


STUDIO = "00000000-0000-0000-0000-0000000000a1"


async def studio(conn):
    await conn.execute("insert into public.studios (id, name) values ($1::uuid, 'Test') on conflict do nothing", STUDIO)


async def seed(conn, receipts):
    await studio(conn)
    await conn.execute("insert into public.events (id, studio_id, data) values ('ev1', $1::uuid, $2::jsonb)", STUDIO, json.dumps({"foodReceipts": receipts}))


async def photo(conn, event_id, name, age_hours):
    await conn.execute(
        "insert into public.receipt_photos (id, event_id, storage_path, byte_size, created_at) "
        "values (gen_random_uuid(), $1, $2, 1000, now() - make_interval(hours => $3))",
        event_id, f"receipts/{event_id}/{name}.jpg", age_hours)


async def age_plan(conn, hours, event_id="ev1"):
    """Make the plan row look `hours` old. The updated_at trigger would stamp now(), so it is off for the write."""
    await conn.execute("alter table public.events disable trigger events_updated_at")
    await conn.execute("update public.events set updated_at = now() - make_interval(hours => $2) where id = $1", event_id, hours)
    await conn.execute("alter table public.events enable trigger events_updated_at")


async def due(conn, grace=168):
    return {r["storage_path"].split("/")[-1][:-4] for r in await conn.fetch("select storage_path from public.receipt_photos_due_for_purge($1)", grace)}


def test_a_photo_a_receipt_still_names_is_kept(db):
    async def t(c):
        await seed(c, [{"id": "r1", "photo": "receipts/ev1/keep.jpg"}])
        await photo(c, "ev1", "keep", 500); await age_plan(c, 500)
        assert await due(c) == set()
    run(db, t)


def test_a_deleted_receipt_frees_its_photo(db):
    async def t(c):
        await seed(c, [{"id": "r1", "photo": "receipts/ev1/a.jpg"}, {"id": "r2", "photo": "receipts/ev1/b.jpg"}])
        await photo(c, "ev1", "a", 500); await photo(c, "ev1", "b", 500); await age_plan(c, 500)
        assert await due(c) == set()
        await c.execute("update public.events set data = jsonb_set(data, '{foodReceipts}', $1::jsonb) where id='ev1'",
                        json.dumps([{"id": "r2", "photo": "receipts/ev1/b.jpg"}]))        # r1 deleted
        assert await due(c) == set()               # the plan was just written: not yet (042)
        await age_plan(c, 169)
        assert await due(c) == {"a"}
    run(db, t)


def test_a_photo_removed_from_its_receipt_is_due(db):
    async def t(c):
        await seed(c, [{"id": "r1", "photo": "receipts/ev1/a.jpg"}])
        await photo(c, "ev1", "a", 500)
        await c.execute("update public.events set data = jsonb_set(data, '{foodReceipts}', $1::jsonb) where id='ev1'",
                        json.dumps([{"id": "r1"}]))                                         # receipt kept, photo removed
        await age_plan(c, 169)
        assert await due(c) == {"a"}
    run(db, t)


def test_an_unreferenced_photo_inside_the_grace_is_not_due(db):
    async def t(c):
        await seed(c, [])
        await photo(c, "ev1", "fresh", 1)       # uploaded an hour ago; the receipt may not have synced yet
        await photo(c, "ev1", "mid", 49)        # past the old 48-hour grace, inside the 7 days
        await photo(c, "ev1", "stale", 169)
        await age_plan(c, 500)
        assert await due(c) == {"stale"}
    run(db, t)


def test_an_old_photo_on_a_plan_written_within_the_grace_is_skipped(db):
    async def t(c):
        await seed(c, [])                       # updated_at is now()
        await photo(c, "ev1", "old", 500)
        assert await due(c) == set()
        await age_plan(c, 167)
        assert await due(c) == set()
        await age_plan(c, 169)
        assert await due(c) == {"old"}
    run(db, t)


def test_the_grace_default_is_seven_days(db):
    async def t(c):
        await seed(c, [])
        await photo(c, "ev1", "p", 100); await age_plan(c, 500)    # 100 hours old: inside 7 days
        assert {r["storage_path"] for r in await c.fetch("select storage_path from public.receipt_photos_due_for_purge()")} == set()
        await photo(c, "ev1", "q", 200)
        assert {r["storage_path"].split("/")[-1][:-4] for r in await c.fetch("select storage_path from public.receipt_photos_due_for_purge()")} == {"q"}
    run(db, t)


def test_a_deleted_plan_frees_all_its_photos_at_once(db):
    async def t(c):
        await seed(c, [{"id": "r1", "photo": "receipts/ev1/a.jpg"}])
        await photo(c, "ev1", "a", 0)
        assert await due(c) == set()
        await c.execute("delete from public.events where id='ev1'")
        assert await due(c) == {"a"}
    run(db, t)


def test_a_malformed_receipt_list_does_not_stop_the_sweep(db):
    async def t(c):
        await studio(c)
        await c.execute("insert into public.events (id, studio_id, data) values ('ev1', $1::uuid, $2::jsonb)", STUDIO, json.dumps({"foodReceipts": "oops"}))
        await c.execute("insert into public.events (id, studio_id, data) values ('ev2', $1::uuid, '{}'::jsonb)", STUDIO)
        await photo(c, "ev1", "x", 500); await photo(c, "ev2", "y", 500)
        await age_plan(c, 500, "ev1"); await age_plan(c, 500, "ev2")
        assert await due(c) == {"x", "y"}
    run(db, t)


def test_a_signed_in_browser_reads_and_writes_nothing(db):
    async def t(c):
        await seed(c, [])
        await photo(c, "ev1", "a", 500)
        await c.execute("select set_config('request.jwt.claims', $1, true)",
                        json.dumps({"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated",
                                    "user_metadata": {"role": "admin"}}))
        await c.execute("set local role authenticated")
        for sql in ("select * from public.receipt_photos",
                    "insert into public.receipt_photos (id, event_id, storage_path, byte_size) values (gen_random_uuid(), 'ev1', 'p', 1)",
                    "select * from public.receipt_photos_due_for_purge(0)"):
            sp = c.transaction(); await sp.start()
            with pytest.raises(Exception):      # privilege refused outright, not an empty answer
                await c.execute(sql)
            await sp.rollback()
        await c.execute("reset role")
    run(db, t)
