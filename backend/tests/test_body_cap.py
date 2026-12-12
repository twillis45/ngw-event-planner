"""app.body_cap.read_capped: a body is never held past its cap, whatever the headers say."""
import asyncio
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

from app.body_cap import read_capped


class _Req:
    def __init__(self, chunks, declared=None):
        self.headers = {"content-length": str(declared)} if declared is not None else {}
        self._chunks, self.consumed = chunks, 0

    async def stream(self):
        for c in self._chunks:
            self.consumed += 1
            yield c

    async def body(self):                       # what the cap must NOT lean on
        raise AssertionError("request.body() reads everything before any cap can run")


def test_a_small_body_is_returned_whole():
    assert asyncio.run(read_capped(_Req([b"ab", b"cd"], declared=4), 10)) == b"abcd"


def test_a_declared_length_over_the_cap_reads_nothing():
    r = _Req([b"x" * 5], declared=999)
    assert asyncio.run(read_capped(r, 10)) is None and r.consumed == 0


def test_a_missing_or_lying_content_length_stops_reading_at_the_cap():
    chunks = [b"x" * 4] * 1000                  # 4,000 bytes offered, cap 10
    r = _Req(chunks)                            # no Content-Length at all
    assert asyncio.run(read_capped(r, 10)) is None
    assert r.consumed == 3                      # stopped on the chunk that crossed 10, not after all 1,000
    r2 = _Req(chunks, declared=5)               # header says 5, body is far bigger
    assert asyncio.run(read_capped(r2, 10)) is None and r2.consumed == 3
