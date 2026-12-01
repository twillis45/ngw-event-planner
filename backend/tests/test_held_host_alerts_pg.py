"""Migration 037 and the host alerts' own SQL on a REAL PostgreSQL.

Disposable-database fixture, like test_push_subscriptions_pg.py:
NGW_HELD_TEST_DATABASE_URL must name an EMPTY database whose name starts
ngw_held_test; everything runs in one transaction that rolls back. Skipped when
the variable is unset (CI has no database).

Pins: the migration applies twice; no browser role can read or write the
table; the server's statements (app/host_alerts HOLD_SQL, TAKE_SQL, HAS_SQL,
DROP_SQL, SWEEP_SQL) keep one line per person with her latest answer in its
first place, hand each line to exactly one taker, and deleting the event takes
its lines with it. Fictional names.
"""
import asyncio
import os
from pathlib import Path
from urllib.parse import urlparse

import pytest

DSN = os.environ.get("NGW_HELD_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires an explicit empty disposable PostgreSQL database")
MIGRATION = Path(__file__).resolve().parents[2] / "supabase/migrations/037_held_host_alerts.sql"

SHIM = r"""do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create table if not exists public.events (id text primary key, data jsonb);
grant usage on schema public to anon, authenticated;
"""


def test_the_migration_and_the_servers_statements_on_postgres():
    import importlib
    import sys
    if not hasattr(sys.modules.get("asyncpg"), "connect"):   # another test file's stub
        sys.modules.pop("asyncpg", None)
    asyncpg = importlib.import_module("asyncpg")
    from app import host_alerts as ha
    assert urlparse(DSN).path.lstrip("/").startswith("ngw_held_test"), "refusing a database not named ngw_held_test*"

    async def run():
        conn = await asyncpg.connect(DSN)
        tr = conn.transaction()
        await tr.start()
        try:
            await conn.execute(SHIM)
            sql = MIGRATION.read_text()
            await conn.execute(sql)
            await conn.execute(sql)                                   # safe to re-apply
            await conn.execute("insert into public.events values ('ev1', '{}'), ('ev2', '{}')")

            # No browser role: every verb is refused.
            for role in ("anon", "authenticated"):
                for stmt in ("select * from public.held_host_alerts",
                             "insert into public.held_host_alerts (event_id, kind, who_key, line) values ('ev1','rsvp','x','x')",
                             "delete from public.held_host_alerts"):
                    await conn.execute("savepoint s")
                    await conn.execute(f"set local role {role}")
                    with pytest.raises(asyncpg.InsufficientPrivilegeError):
                        await conn.execute(stmt)
                    await conn.execute("rollback to savepoint s")

            # The server's own statements.
            assert await conn.fetchval("select to_regclass('public.held_host_alerts') is not null") is True
            await conn.execute(ha.HOLD_SQL, "ev1", "rsvp", "bo reed", "Bo Reed replied Yes")
            await conn.execute("select pg_sleep(0.01)")
            await conn.execute(ha.HOLD_SQL, "ev1", "question", "cy lane", "Cy Lane asked you a question")
            await conn.execute(ha.HOLD_SQL, "ev1", "rsvp", "bo reed", "Bo Reed replied No")   # she changes it
            assert await conn.fetchval(ha.HAS_SQL, "ev1") is True
            assert await conn.fetchval(ha.HAS_SQL, "ev2") is False
            sweep = await conn.fetch(ha.SWEEP_SQL)
            assert [r["event_id"] for r in sweep] == ["ev1"] and float(sweep[0]["age"]) >= 0
            taken = sorted(await conn.fetch(ha.TAKE_SQL, "ev1"), key=lambda r: r["held_at"])
            assert [r["line"] for r in taken] == ["Bo Reed replied No", "Cy Lane asked you a question"]
            assert await conn.fetch(ha.TAKE_SQL, "ev1") == []         # a second taker gets nothing

            # Too long a line, or an unknown kind, is refused by the table itself.
            for args in (("ev1", "rsvp", "x", "x" * 201), ("ev1", "note", "x", "x")):
                await conn.execute("savepoint s")
                with pytest.raises(asyncpg.CheckViolationError):
                    await conn.execute(ha.HOLD_SQL, *args)
                await conn.execute("rollback to savepoint s")

            # Deleting the event takes its held lines; another event's stay.
            await conn.execute(ha.HOLD_SQL, "ev1", "rsvp", "di moss", "Di Moss replied Yes")
            await conn.execute(ha.HOLD_SQL, "ev2", "rsvp", "ed park", "Ed Park replied No")
            await conn.execute("delete from public.events where id = 'ev1'")
            assert await conn.fetchval(ha.HAS_SQL, "ev1") is False
            assert await conn.fetchval(ha.HAS_SQL, "ev2") is True
            await conn.execute(ha.DROP_SQL, "ev2")
            assert await conn.fetchval("select count(*) from public.held_host_alerts") == 0
        finally:
            await tr.rollback()
            await conn.close()
    asyncio.run(run())
