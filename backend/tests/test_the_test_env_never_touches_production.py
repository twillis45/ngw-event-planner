"""The tester's test-mode copy (docs/security/TEST_ENVIRONMENT_SETUP.md): its
scripts refuse anything that is not an empty test project.

scripts/test_env/guard.py is called by migrate.py and seed_demo_studio.py
before any write. Pinned here:
  * they never read DATABASE_URL (production's variable), only TEST_DATABASE_URL;
  * the --project-ref must be typed and must appear in that URL;
  * a database holding any event the seed did not create is refused, ref or not.

The last check needs a real PostgreSQL: NGW_TESTENV_DATABASE_URL must name an
EMPTY disposable database whose name starts ngw_testenv. Skipped when unset.
"""
import asyncio
import importlib.util
import os
import pathlib
from urllib.parse import urlparse

import pytest

HERE = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "test_env"
spec = importlib.util.spec_from_file_location("guard", HERE / "guard.py")
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)

TEST_URL = "postgresql://postgres.abcdefghijklmnop:pw@aws-0-us-east-1.pooler.supabase.com:6543/postgres"


def test_without_test_database_url_it_refuses_even_if_database_url_is_set(monkeypatch):
    monkeypatch.delenv("TEST_DATABASE_URL", raising=False)
    monkeypatch.setenv("DATABASE_URL", TEST_URL)
    with pytest.raises(guard.Refused):
        guard.database_url()


def test_the_scripts_never_read_database_url():
    for f in ("guard.py", "migrate.py", "seed_demo_studio.py"):
        src = (HERE / f).read_text()
        assert 'environ.get("DATABASE_URL"' not in src and "environ['DATABASE_URL']" not in src \
            and 'environ["DATABASE_URL"]' not in src, f


@pytest.mark.parametrize("ref", ["", "short", "qrstuvwxyzabcdef"])
def test_a_ref_that_is_missing_or_not_in_the_url_is_refused(ref):
    with pytest.raises(guard.Refused):
        guard.check_ref(TEST_URL, ref, local_shim=False)


def test_the_right_ref_passes():
    guard.check_ref(TEST_URL, "abcdefghijklmnop", local_shim=False)


DSN = os.environ.get("NGW_TESTENV_DATABASE_URL")


@pytest.mark.skipif(not DSN, reason="requires an explicit empty disposable PostgreSQL database")
def test_a_database_with_real_events_is_refused_and_left_unchanged():
    assert (urlparse(DSN).path.lstrip("/") or "").startswith("ngw_testenv"), "refusing a non-disposable database"
    import asyncpg

    async def run():
        conn = await asyncpg.connect(DSN)
        tx = conn.transaction()
        await tx.start()
        try:
            await conn.execute("create table if not exists public.events (id text primary key, data jsonb)")
            await guard.check_no_real_events(conn)                   # only seed rows or none: allowed
            await conn.execute("insert into public.events (id, data) values ('e2e-x', '{}'), ('ev_real', '{}')")
            with pytest.raises(guard.Refused):
                await guard.refuse_unless_test_project(conn, DSN, "", local_shim=True)
        finally:
            await tx.rollback()
            await conn.close()
    asyncio.run(run())
