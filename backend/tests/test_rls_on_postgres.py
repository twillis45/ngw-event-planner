"""Row-level security on a REAL PostgreSQL (CI job "RLS on Postgres").

Every other RLS guard in the repo reads SQL text. This one applies the repo's
own supabase/migrations/*.sql, in order, to a throwaway Postgres that carries
only the minimum Supabase stand-ins (pg_support/supabase_stub.sql), then signs
in as people and checks what the policies actually do.

Needs NGW_RLS_TEST_DATABASE_URL: an EMPTY database named ngw_rls_test* on a
LOCAL server. Skipped when unset, so the plain `pytest tests/` run is unchanged.
Fake data only (@example.test). Nothing here can reach a real project: the
database must be local, empty and named ngw_rls_test*.

What it pins
  (a) tables on the server-only posture (RLS on, no policy; found from the
      catalog, so a new one is covered the day it lands) return zero rows and
      refuse every write to a signed-in user whose JWT FORGES
      user_metadata.role = "admin". user_metadata is user-writable; trusting it
      was the kaw1 hole (migration 040).
  (b) where a policy is "user_id = auth.uid()" (found from the catalog), a user
      reads, adds and removes only their own rows, forged admin claim or not.
  (c) the RLS rows of docs/attestation/PRODUCTION_ATTESTATION.sql all evaluate
      to PASS on the migrated schema.
"""
import asyncio
import json
import os
import zlib
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlparse

import pytest

DSN = os.environ.get("NGW_RLS_TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not DSN, reason="requires NGW_RLS_TEST_DATABASE_URL (an empty local ngw_rls_test* database)")

REPO = Path(__file__).resolve().parents[2]
STUB = Path(__file__).resolve().parent / "pg_support" / "supabase_stub.sql"
MIGRATIONS = sorted((REPO / "supabase" / "migrations").glob("[0-9][0-9][0-9]_*.sql"))
ATTESTATION = REPO / "docs" / "attestation" / "PRODUCTION_ATTESTATION.sql"

# Attestation rows about row-level security. The rest of the script checks
# things a vanilla Postgres cannot have (pg_cron jobs, supabase_migrations).
RLS_ROW_CHECKS = {
    "rls_enabled", "policies", "policy_trusts_user_metadata",
    "event_files_anon", "event_files_bucket", "event_files_scoped",
    "rsvp_anon_insert_absent",
}

# Floors, so the checks cannot go vacuous: if the catalog stops yielding this
# many tables, or seeding stops working, the test fails instead of passing empty.
MIN_SERVER_ONLY_TABLES = 20
MIN_SEEDED_SERVER_ONLY = 15
MIN_PER_USER_TABLES = 2

ATTACKER = "00000000-0000-0000-0000-0000000000e1"
OTHER = "00000000-0000-0000-0000-0000000000e2"


def claims(sub, role="authenticated", **extra):
    """The JWT claims PostgREST would hand Postgres for this person."""
    return json.dumps({"sub": sub, "role": role, "email": f"{sub[-2:]}@example.test", **extra})


FORGED_ADMIN = dict(user_metadata={"role": "admin"})   # what updateUser({data:{role:'admin'}}) writes


@asynccontextmanager
async def signed_in(conn, sub, **extra):
    """THE helper: act as `sub` with these claims for the rest of this block.
    Everything inside the caller's transaction; roles and claims revert after."""
    await conn.execute("select set_config('request.jwt.claims', $1, true)", claims(sub, **extra))
    await conn.execute("set local role authenticated")
    try:
        yield
    finally:
        await conn.execute("reset role")
        await conn.execute("select set_config('request.jwt.claims', '', true)")


class Db:
    def __init__(self, loop, conn, apply_errors):
        self.loop, self.conn, self.apply_errors = loop, conn, apply_errors

    def run(self, coro_fn):
        """Run coro_fn(conn) inside a transaction that always rolls back."""
        async def go():
            tr = self.conn.transaction()
            await tr.start()
            try:
                return await coro_fn(self.conn)
            finally:
                await tr.rollback()
        return self.loop.run_until_complete(go())


@pytest.fixture(scope="module")
def db():
    import asyncpg
    u = urlparse(DSN)
    assert u.path.lstrip("/").startswith("ngw_rls_test"), "refusing a database not named ngw_rls_test*"
    assert (u.hostname or "") in ("", "localhost", "127.0.0.1", "::1") or u.query.startswith("host=/"), \
        "refusing a non-local server"
    loop = asyncio.new_event_loop()
    conn = loop.run_until_complete(asyncpg.connect(DSN))
    assert loop.run_until_complete(conn.fetchval(
        "select count(*) from pg_tables where schemaname = 'public'")) == 0, "database is not empty"
    errors = []

    async def apply():
        await conn.execute(STUB.read_text())
        for path in MIGRATIONS:
            try:
                await conn.execute(path.read_text())
            except Exception as e:   # noqa: BLE001 - report every failing file, not just the first
                errors.append(f"{path.name}: {type(e).__name__}: {e}")
    loop.run_until_complete(apply())
    yield Db(loop, conn, errors)
    loop.run_until_complete(conn.close())
    loop.close()


# ── seeding: one valid row per table, built from the catalog ───────────────────

COLUMNS_SQL = """
select c.column_name, c.udt_name
from information_schema.columns c
where c.table_schema = 'public' and c.table_name = $1
  and c.is_nullable = 'NO' and c.column_default is null
  and c.is_identity = 'NO' and c.is_generated = 'NEVER'
order by c.ordinal_position"""


def literal(udt, table, col, tag):
    if udt == "uuid":
        return f"'{zlib.crc32(f'{table}.{col}.{tag}'.encode()):08x}-0000-0000-0000-000000000000'"
    if udt in ("int4", "int8", "int2"):
        return "1"
    if udt == "date":
        return "'2030-01-01'"
    return f"'{col}-{tag}'"


async def row_sql(conn, table, tag, **overrides):
    """An insert of one row that fills every required column. overrides: col -> SQL literal."""
    cols = await conn.fetch(COLUMNS_SQL, table)
    names = [c["column_name"] for c in cols]
    vals = [overrides.get(c["column_name"], literal(c["udt_name"], table, c["column_name"], tag)) for c in cols]
    for k, v in overrides.items():
        if k not in names:
            names.append(k)
            vals.append(v)
    if not names:
        return f"insert into public.{table} default values"
    return f"insert into public.{table} ({', '.join(names)}) values ({', '.join(vals)})"


async def seed(conn, table, tag, **overrides):
    """Insert the row as the owner (RLS does not apply), FKs and triggers off.
    Returns the statement, or None if the table's own CHECKs reject a generic row."""
    sql = await row_sql(conn, table, tag, **overrides)
    await conn.execute("set local session_replication_role = replica")
    await conn.execute("savepoint seeding")
    try:
        await conn.execute(sql)
        return sql
    except Exception:   # noqa: BLE001
        await conn.execute("rollback to savepoint seeding")
        return None
    finally:
        await conn.execute("set local session_replication_role = origin")


async def server_only_tables(conn):
    """RLS on and no policy at all: the server (table owner / service_role) is the only way in.
    Plus any table with a policy that reads user_metadata: that policy is the kaw1 hole, and a
    table it opens must not drop out of this probe just because it now "has a policy"."""
    rows = await conn.fetch("""
        select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
          and (not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
               or exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname
                            and (coalesce(p.qual, '') || coalesce(p.with_check, '')) ilike '%user_metadata%'))
        order by 1""")
    return [r["relname"] for r in rows]


async def per_user_tables(conn):
    """Tables with a policy that is exactly `user_id = auth.uid()` (as the catalog prints it)."""
    rows = await conn.fetch("""
        select distinct tablename from pg_policies
        where schemaname = 'public'
          and (coalesce(qual, '') ~ '^\\(user_id = auth\\.uid\\(\\)\\)$'
            or coalesce(with_check, '') ~ '^\\(user_id = auth\\.uid\\(\\)\\)$')
        order by 1""")
    return [r["tablename"] for r in rows]


# ── the tests ──────────────────────────────────────────────────────────────────

def test_every_migration_applies_to_vanilla_postgres(db):
    assert len(MIGRATIONS) >= 39
    assert db.apply_errors == [], "migrations that do not apply on Postgres + stub:\n" + "\n".join(db.apply_errors)


def test_server_only_tables_give_a_forged_admin_nothing(db):
    async def scenario(conn):
        tables = await server_only_tables(conn)
        assert len(tables) >= MIN_SERVER_ONLY_TABLES, tables
        seeded = {}
        for t in tables:
            sql = await seed(conn, t, "owner")
            if sql:
                seeded[t] = sql
        assert len(seeded) >= MIN_SEEDED_SERVER_ONLY, f"only {sorted(seeded)} could be seeded"
        problems = []
        cols = {t: await first_col(conn, t) for t in tables}   # the catalog hides columns a role has no privilege on
        async with signed_in(conn, ATTACKER, **FORGED_ADMIN):
            for t in tables:
                col = cols[t]
                # Reads: refused outright (no privilege) or zero rows. Both are "nothing".
                kind, n = await attempt(conn, f"select count(*) from public.{t}", "fetchval")
                if kind == "ok" and n:
                    problems.append(f"{t}: forged admin read {n} row(s)")
                if t not in seeded:
                    continue
                # Writes. The insert repeats a row that is valid in every other way, so only
                # RLS can be what refuses it (RLS is checked before the unique index).
                for sql in (seeded[t], f"update public.{t} set {col} = {col}", f"delete from public.{t}"):
                    kind, out = await attempt(conn, sql, "execute")
                    verb = sql.split()[0]
                    if kind == "ok" and not (verb != "insert" and out.endswith(" 0")):
                        problems.append(f"{t}: forged admin {verb} went through ({out})")
                    if kind == "refused" and out != "42501":
                        problems.append(f"{t}: {verb} refused for the wrong reason (SQLSTATE {out})")
        assert problems == [], "\n".join(problems)
        for t in seeded:   # nothing was empty to begin with, and nothing above removed it
            assert await conn.fetchval(f"select count(*) from public.{t}") >= 1, t
    db.run(scenario)


async def attempt(conn, sql, how):
    """Run sql in a savepoint. ("ok", result) or ("refused", SQLSTATE); the savepoint always rolls back."""
    await conn.execute("savepoint attempt")
    try:
        return "ok", await getattr(conn, how)(sql)
    except Exception as e:   # noqa: BLE001
        return "refused", getattr(e, "sqlstate", repr(e))
    finally:
        await conn.execute("rollback to savepoint attempt")


async def first_col(conn, table):
    return await conn.fetchval(
        "select column_name from information_schema.columns where table_schema='public' and table_name=$1 "
        "order by ordinal_position limit 1", table)


def test_a_user_reaches_only_their_own_rows_where_a_policy_says_user_id(db):
    async def scenario(conn):
        tables = await per_user_tables(conn)
        assert len(tables) >= MIN_PER_USER_TABLES, tables
        for t in tables:
            mine = await seed(conn, t, "mine", user_id=f"'{ATTACKER}'")
            theirs = await seed(conn, t, "theirs", user_id=f"'{OTHER}'")
            assert mine and theirs, f"{t}: could not seed its two rows"
        for extra in ({}, FORGED_ADMIN):   # with and without the forged claim: same answer
            async with signed_in(conn, ATTACKER, **extra):
                for t in tables:
                    owners = {r["user_id"].hex for r in await conn.fetch(f"select user_id from public.{t}")}
                    assert owners == {ATTACKER.replace("-", "")}, f"{t} {extra}: saw {owners}"
                    await conn.execute("savepoint s")
                    with pytest.raises(Exception) as err:   # a row in someone else's name
                        await conn.execute(await row_sql(conn, t, "forged", user_id=f"'{OTHER}'"))
                    assert getattr(err.value, "sqlstate", None) == "42501", f"{t}: {err.value!r}"
                    await conn.execute("rollback to savepoint s")
                    await conn.execute("savepoint s")
                    try:   # someone else's row: removing it touches nothing (or is refused)
                        status = await conn.execute(f"delete from public.{t} where user_id = '{OTHER}'")
                        assert status.endswith(" 0"), f"{t} {extra}: deleted another person's row ({status})"
                    except Exception as e:   # noqa: BLE001
                        assert getattr(e, "sqlstate", None) == "42501", f"{t}: {e!r}"
                        await conn.execute("rollback to savepoint s")
        for t in tables:   # the other person's row is still there
            assert await conn.fetchval(f"select count(*) from public.{t} where user_id = '{OTHER}'") == 1, t
    db.run(scenario)


def test_the_attestations_rls_rows_pass(db):
    async def scenario(conn):
        sql = ATTESTATION.read_text().strip().rstrip(";")
        rows = await conn.fetch(sql)
        by_check = {}
        for r in rows:
            by_check.setdefault(r["check"], []).append(r)
        missing = RLS_ROW_CHECKS - set(by_check)
        assert not missing, f"attestation no longer emits: {sorted(missing)}"
        assert len(by_check["rls_enabled"]) >= 40
        failing = [f'{r["check"]} | {r["subject"]} | expected {r["expected"]} | got {r["actual"]}'
                   for c in sorted(RLS_ROW_CHECKS) for r in by_check[c] if r["verdict"] != "PASS"]
        assert failing == [], "\n".join(failing)
    db.run(scenario)
