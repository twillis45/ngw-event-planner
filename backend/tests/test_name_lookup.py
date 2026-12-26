"""safe_fetch looks names up without stopping the event loop."""
import asyncio
import ast
import socket
import time
from pathlib import Path

import httpx
import pytest

from app import safe_fetch

ANSWER = [(socket.AF_INET, socket.SOCK_STREAM, socket.IPPROTO_TCP, "", ("93.184.216.34", 443))]
DELAY = 0.5


def _slow_lookup(monkeypatch):
    def slow(*a, **k):
        time.sleep(DELAY)
        return ANSWER
    monkeypatch.setattr(socket, "getaddrinfo", slow)


def test_other_work_runs_while_a_name_is_looked_up(monkeypatch):
    _slow_lookup(monkeypatch)

    async def go():
        gaps, done = [], asyncio.Event()

        async def tick():
            last = time.monotonic()
            while not done.is_set():
                await asyncio.sleep(DELAY / 25)
                now = time.monotonic()
                gaps.append(now - last)
                last = now
        ticker = asyncio.create_task(tick())
        await asyncio.sleep(0)
        await safe_fetch.validate_public_url("https://name.example.test/x")
        done.set()
        await ticker
        return max(gaps)
    assert asyncio.run(go()) < DELAY / 2


def test_a_lookup_that_outlasts_the_connect_timeout_is_refused(monkeypatch):
    _slow_lookup(monkeypatch)
    monkeypatch.setattr(safe_fetch, "DEFAULT_TIMEOUT", httpx.Timeout(20.0, connect=DELAY / 10))
    with pytest.raises(safe_fetch.SafeFetchError) as e:
        asyncio.run(safe_fetch.validate_public_url("https://name.example.test/x"))
    assert e.value.status_code == 400


def test_no_module_under_app_calls_the_blocking_resolver():
    bad = [f"{f.name}:{n.lineno}"
           for f in Path(safe_fetch.__file__).parent.rglob("*.py")
           for n in ast.walk(ast.parse(f.read_text()))
           if isinstance(n, ast.Call)
           and ast.unparse(n.func) in ("socket.getaddrinfo", "socket.gethostbyname",
                                       "socket.gethostbyname_ex", "socket.create_connection")]
    assert bad == []
