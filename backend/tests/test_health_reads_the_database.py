# PF6 (12/30/2026): /health answers "ok" with the database down, because it
# never asks it. /health stays as it is (Render restarts the service on it, and
# a restart does not mend a database). /health/db is the second check: it reads
# the database, and says only whether it could.
import asyncio
import sys
import time
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import httpx
from fastapi.testclient import TestClient

import app.main as main_mod


class _Conn:
    def __init__(self, fail):
        self.fail, self.asked = fail, []

    async def fetchval(self, q, *a, **k):
        self.asked.append(q)
        if self.fail:
            raise OSError("could not connect to postgres://user:secret@db.internal/x")
        return None


class _Pool:
    def __init__(self, conn):
        self.conn = conn

    def acquire(self, **k):
        conn = self.conn

        class _Ctx:
            async def __aenter__(self):
                return conn

            async def __aexit__(self, *e):
                return False
        return _Ctx()


def _client(monkeypatch, fail=False):
    conn = _Conn(fail)

    async def get_pool():
        return _Pool(conn)
    monkeypatch.setattr(main_mod, "get_pool", get_pool, raising=False)
    monkeypatch.setattr(main_mod, "_db_checked", (0.0, False), raising=False)
    monkeypatch.setattr(main_mod, "_db_reading", None, raising=False)
    return TestClient(main_mod.app), conn


def test_ok_only_after_reading_a_table(monkeypatch):
    client, conn = _client(monkeypatch)
    r = client.get("/health/db")
    assert r.status_code == 200 and r.json() == {"ok": True, "database": "ok"}
    assert "public.events" in conn.asked[0]


def test_a_database_that_cannot_be_read_is_503_and_says_nothing_else(monkeypatch):
    client, _ = _client(monkeypatch, fail=True)
    r = client.get("/health/db")
    assert r.status_code == 503 and r.json() == {"ok": False, "database": "unreachable"}
    assert "secret" not in r.text


def test_health_itself_still_does_not_touch_the_database(monkeypatch):
    client, conn = _client(monkeypatch, fail=True)
    assert client.get("/health").status_code == 200
    assert conn.asked == []


def test_a_burst_of_calls_reads_the_database_once(monkeypatch):
    client, conn = _client(monkeypatch)
    for _ in range(20):
        client.get("/health/db")
    assert len(conn.asked) == 1


async def _together(n):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=main_mod.app), base_url="http://t") as c:
        return await asyncio.gather(*(c.get("/health/db") for _ in range(n)))


def test_twenty_calls_at_once_read_the_database_once(monkeypatch):
    _, conn = _client(monkeypatch)

    async def slow(q, *a, **k):
        conn.asked.append(q)
        await asyncio.sleep(0.05)
    conn.fetchval = slow
    assert {r.status_code for r in asyncio.run(_together(20))} == {200}
    assert len(conn.asked) == 1


def test_a_pool_that_will_not_open_is_answered_within_the_limit(monkeypatch):
    _client(monkeypatch)

    async def hangs():
        await asyncio.sleep(3)
    monkeypatch.setattr(main_mod, "get_pool", hangs)
    monkeypatch.setattr(main_mod, "_DB_CHECK_TIMEOUT_SECONDS", 0.2)
    at = time.monotonic()
    [r] = asyncio.run(_together(1))
    assert r.status_code == 503 and time.monotonic() - at < 1
