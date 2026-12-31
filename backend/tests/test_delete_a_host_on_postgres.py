"""SP1 (12/30/2026): the written way to delete a host's data, rehearsed.

Runs the two SQL blocks of docs/security/DELETE_A_HOST.md, as written there, over
every migration on an empty local Postgres, with two made-up hosts. The account
delete is what the dashboard's "Delete user" does: the auth.users row goes and
the database's own triggers do the rest.

Needs NGW_DELETE_HOST_TEST_DATABASE_URL: an EMPTY local database named
ngw_rls_test*. Skipped without it; CI's "RLS on Postgres" job sets it.
"""
import asyncio
import os
import re
from pathlib import Path
from urllib.parse import urlparse

import pytest

REPO = Path(__file__).resolve().parents[2]
RUNBOOK = REPO / "docs" / "security" / "DELETE_A_HOST.md"
STUB = Path(__file__).resolve().parent / "pg_support" / "supabase_stub.sql"
MIGRATIONS = sorted((REPO / "supabase" / "migrations").glob("[0-9][0-9][0-9]_*.sql"))
DSN = os.environ.get("NGW_DELETE_HOST_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires NGW_DELETE_HOST_TEST_DATABASE_URL (an empty local ngw_rls_test* database)")

GONE, STAYS = "leaving.host@example.com", "other.host@example.com"
GONE_ID, STAYS_ID = "00000000-0000-0000-0000-00000000aaaa", "00000000-0000-0000-0000-00000000bbbb"


def sql(which, email):
    """The runbook's SQL block: 0 is query A (find), 1 is query B (sweep and check)."""
    blocks = re.findall(r"^```sql\n(.*?)^```", RUNBOOK.read_text(), re.M | re.S)
    assert len(blocks) == 2, "the runbook holds query A and query B"
    return blocks[which].replace("person@example.com", email)


async def add_host(conn, uid, email, tag):
    await conn.execute("insert into auth.users (id, email) values ($1, $2)", uid, email)
    studio = await conn.fetchval("select studio_id from public.studio_members where user_id=$1", uid)
    if studio is None:
        studio = await conn.fetchval("insert into public.studios (name, created_by) values ($1, $2) returning id", tag, uid)
        await conn.execute("insert into public.studio_members (studio_id, user_id, role) values ($1, $2, 'owner')", studio, uid)
    plan = f"plan-{tag}"
    await conn.execute("insert into public.events (id, studio_id, data) values ($1, $2, $3)",
                       plan, studio, f'{{"name": "Made-up supper", "hostEmail": "{email}"}}')
    await conn.execute("insert into public.receipt_photos (id, event_id, storage_path, byte_size) values (gen_random_uuid(), $1, $2, 10)",
                       plan, f"receipts/{plan}/1.jpg")
    await conn.execute("insert into public.email_stops (event_id, email, token) values ('account/reminders', $1, $2)", email, f"t-{tag}")
    await conn.execute("insert into public.rsvp_submissions (event_id, rsvp_code, idempotency_key, guest_name, rsvp, email) "
                       "values ($1, $2, $3, 'Avery Stone', 'Yes', $4)", plan, f"code-{tag}", f"key-{tag}", f"guest.{tag}@example.com")
    return studio, plan


def test_the_leaving_host_is_gone_and_the_other_host_is_untouched():
    import asyncpg
    u = urlparse(DSN)
    assert u.path.lstrip("/").startswith("ngw_rls_test"), "refusing a database not named ngw_rls_test*"
    assert (u.hostname or "") in ("", "localhost", "127.0.0.1", "::1"), "refusing a non-local server"

    async def go():
        conn = await asyncpg.connect(DSN)
        try:
            assert await conn.fetchval("select count(*) from pg_tables where schemaname='public'") == 0, "database is not empty"
            await conn.execute(STUB.read_text())
            for path in MIGRATIONS:
                await conn.execute(path.read_text())
            _, plan = await add_host(conn, GONE_ID, GONE, "gone")
            _, other = await add_host(conn, STAYS_ID, STAYS, "stays")
            # Invited to co-host the other host's plan and never accepted: the invite
            # holds only the address, so deleting the account does not reach it.
            await conn.execute("insert into public.event_cohosts (event_id, email, invited_by) values ($1, $2, $3)",
                               other, GONE, STAYS_ID)

            # A co-host uploaded a contract to the leaving host's plan (no owner of
            # hers on it), and the leaving host uploaded one to the other host's.
            theirs, mine = f"contracts/{plan}/v1/from-cohost.pdf", f"contracts/{other}/v1/from-leaving.pdf"
            for name, owner in ((theirs, STAYS_ID), (mine, GONE_ID)):
                await conn.execute("insert into storage.objects (bucket_id, name, owner) values ('event-files', $1, $2)", name, owner)
            # A plan known only to event_owners (backend/migrations 0002, 0003b).
            for path in sorted((REPO / "backend" / "migrations").glob("000[23]*event_owners*.sql")):
                await conn.execute(path.read_text())
            await conn.execute("insert into public.event_owners (event_id, owner_id) values ('owned-only', $1)", GONE_ID)
            await conn.execute("insert into public.receipt_photos (id, event_id, storage_path, byte_size) "
                               "values (gen_random_uuid(), 'owned-only', 'receipts/owned-only/1.jpg', 10)")
            # The other host deleted a plan since the last nightly sweep: the
            # record is how the sweep finds its file.
            orphan = "receipts/their-deleted-plan/9.jpg"
            await conn.execute("insert into public.receipt_photos (id, event_id, storage_path, byte_size) "
                               "values (gen_random_uuid(), 'their-deleted-plan', $1, 10)", orphan)

            found = {(r["what"], r["value"]) for r in await conn.fetch(sql(0, GONE))}
            assert ("account", GONE_ID) in found and ("plan (deleted with them)", plan) in found
            assert ("file to remove: guest-photos", f"receipts/{plan}/1.jpg") in found
            assert ("file to remove: event-files", theirs) in found
            assert ("file to remove: guest-photos", "receipts/owned-only/1.jpg") in found
            # A file in another host's plan is that plan's: stop, never "remove".
            assert [w for w, v in found if v == mine] == ["STOP: their file in another plan, agree what happens first: event-files"]
            assert [v for w, v in found if other in v] == [mine]
            # As step 2 of the runbook: those files are gone before the account.
            await conn.execute("delete from storage.objects")

            await conn.execute("delete from auth.users where id=$1", GONE_ID)
            script = sql(1, GONE)
            sweep, check = script.split("-- THE CHECK", 1)
            await conn.execute(sweep)
            assert [dict(r) for r in await conn.fetch("-- THE CHECK" + check)] == []

            due = [r["storage_path"] for r in await conn.fetch("select storage_path from public.receipt_photos_due_for_purge()")]
            assert orphan in due, "the nightly sweep must still find the other host's file"
            # Their own receipt records stay until the sweep removes file and record.
            assert {f"receipts/{plan}/1.jpg", "receipts/owned-only/1.jpg"} <= set(due)

            for table in ("events", "rsvp_submissions"):
                col = "id" if table == "events" else "event_id"
                assert await conn.fetchval(f"select count(*) from public.{table} where {col}=$1", plan) == 0, table
                assert await conn.fetchval(f"select count(*) from public.{table} where {col}=$1", other) == 1, table
            # The other host's live receipt record is still there.
            assert await conn.fetchval("select count(*) from public.receipt_photos where event_id=$1", other) == 1
            assert await conn.fetchval("select count(*) from public.email_stops where email=$1", STAYS) == 1
            assert await conn.fetchval("select count(*) from auth.users") == 1
            # The check really does look: the other host's address is still found.
            left = await conn.fetch("-- THE CHECK" + sql(1, STAYS).split("-- THE CHECK", 1)[1])
            assert {r["table_name"] for r in left} >= {"events", "email_stops"}
        finally:
            await conn.close()

    asyncio.run(go())
