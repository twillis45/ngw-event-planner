"""Sharing the cost (4.15): a guest's phone gets only what the invite prints. Fictional sample data only."""
import asyncio
import json
from pathlib import Path

import pytest

from app.routers import rsvp as R


def _sent(cs, trip=True):
    class Conn:
        async def fetchrow(self, sql, *a):
            return {"id": "ev-1", "data": {"name": "Reunion", "isDestination": trip, "costSharing": cs}, "host_photo": None}
    return asyncio.run(R._resolve_event(Conn(), "sharecode-000000000001"))[1].get("costSharing")


# The guest rule is written twice (here and src/lib/costSharing.js): one file of cases holds both to it.
CASES = json.loads((Path(__file__).parent / "fixtures" / "share_guest_cases.json").read_text())["cases"]


@pytest.mark.parametrize("case", CASES, ids=[c["name"] for c in CASES])
def test_the_server_sends_what_the_cases_say(case):
    assert _sent(case["cs"], trip=case.get("trip", True)) == case["sent"]


def test_no_note_ever_leaves():
    for case in CASES:
        assert "note" not in json.dumps(_sent(case["cs"], trip=case.get("trip", True))), case["name"]


def test_junk_ships_nothing():
    assert _sent("junk") is None
