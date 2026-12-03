"""The one rule for every test-environment script: never touch production.

Both scripts in this folder (migrate.py, seed_demo_studio.py) call
refuse_unless_test_project() before they write anything. It refuses unless:

  1. TEST_DATABASE_URL is set (these scripts never read DATABASE_URL, the
     production variable), and
  2. the project ref typed on the command line (--project-ref) appears in that
     URL, so the owner names the test project twice, on purpose, and
  3. the database holds no event except the seed's own (ids starting `e2e-`).
     Production holds real events, so it is refused even if 1 and 2 were wrong.

--local-shim (tests and a laptop only) skips 2, for a local PostgreSQL with no
Supabase project ref. It never skips 3.
"""
import os
import sys

SEED_PREFIX = "e2e-"


class Refused(SystemExit):
    pass


def database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL", "").strip()
    if not url:
        raise Refused("Refused: TEST_DATABASE_URL is not set. These scripts never use DATABASE_URL.")
    return url


def check_ref(url: str, project_ref: str, local_shim: bool) -> None:
    if local_shim:
        return
    ref = (project_ref or "").strip()
    if len(ref) < 8 or ref not in url:
        raise Refused("Refused: --project-ref must be the TEST project's ref, and it must appear in "
                      "TEST_DATABASE_URL. Copy it from the test project's Settings → General.")


async def check_no_real_events(conn) -> None:
    if not await conn.fetchval("select to_regclass('public.events')"):
        return                                   # a fresh database: nothing to protect
    n = await conn.fetchval("select count(*) from public.events where id not like $1", SEED_PREFIX + "%")
    if n:
        raise Refused(f"Refused: this database holds {n} event(s) that the seed did not create. "
                      "It is not an empty test project. Nothing was changed.")


async def refuse_unless_test_project(conn, url: str, project_ref: str, local_shim: bool) -> None:
    check_ref(url, project_ref, local_shim)
    await check_no_real_events(conn)


def fail(msg: str) -> None:
    print(msg, file=sys.stderr)
    raise SystemExit(2)
