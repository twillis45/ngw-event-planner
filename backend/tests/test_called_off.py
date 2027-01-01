"""A called-off plan says so on every old link, and its reminders stop except
vendor money (owner-approved 1/1/2027, audit batch 4)."""
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

from app.host_reminders import still_reminds
from app.outward import off_reply_line, off_words
from app.routers.calendar_feed import feed_ics
from app.routers.family_view import family_projection
from app.routers.helper_link import build_helper_payload
from app.routers.vendor_brief import build_vendor_brief_payload
from tests.test_helper_link import EVENT

OFF = {"calledOff": {"at": "2027-01-01T10:00:00Z", "words": "Another day."}}
FEED = [{"id": "t1", "date": "2027-06-01", "kind": "task", "label": "Buy ice"},
        {"id": "balance-v1", "date": "2027-06-02", "kind": "money", "label": "Balance due · Bay"}]


def test_the_words_kept_are_hers_only():
    assert off_words({}) is None
    assert off_words(OFF) == {"words": "Another day."}
    assert off_words({"calledOff": "yes"}) is None


def test_a_reply_is_told_why():
    assert off_reply_line({"type": "Birthday"}) == "This party is off, so there's no need to reply."
    assert off_reply_line({"type": "Repast"}) == "This gathering is off, so there's no need to reply."
    assert off_reply_line({"type": "Couples Trip"}) == "This trip is off, so there's no need to reply."
    assert off_reply_line({"type": "Wedding"}) == "This event is off, so there's no need to reply."


def test_helper_vendor_and_family_are_told():
    assert build_helper_payload({**EVENT, **OFF}, "g1")["calledOff"] == {"words": "Another day."}
    assert "calledOff" not in build_helper_payload(dict(EVENT), "g1")
    assert build_vendor_brief_payload({"id": "v1"}, "e1", {**EVENT, **OFF})["calledOff"] is True
    assert build_vendor_brief_payload({"id": "v1"}, "e1", dict(EVENT))["calledOff"] is False
    assert family_projection({**EVENT, **OFF})["calledOff"] == {"words": "Another day."}


def test_the_calendar_says_canceled_and_keeps_money():
    text = feed_ics({"id": "e1", "name": "Maya", "date": "2027-06-12", "calendarFeed": FEED, **OFF})
    assert "SUMMARY:Canceled: Maya" in text and "Balance due" in text and "Buy ice" not in text
    assert "Canceled" not in feed_ics({"id": "e1", "name": "Maya", "date": "2027-06-12", "calendarFeed": FEED})


def test_reminders_stop_except_money():
    assert still_reminds({}, FEED) == FEED
    assert still_reminds(OFF, FEED) == [FEED[1]]


def test_the_rain_date_reaches_guests_and_helpers():
    from app.routers.rsvp import PUBLIC_EVENT_FIELDS
    assert "rainDate" in PUBLIC_EVENT_FIELDS
    assert build_helper_payload({**EVENT, "rainDate": "2027-06-13"}, "g1")["rainDate"] == "2027-06-13"
    assert "rainDate" not in build_helper_payload(dict(EVENT), "g1")


def test_a_reply_to_an_off_plan_is_refused_by_the_route(monkeypatch):
    """The rule itself, not only its words: the POST answers 409 and saves nothing."""
    import asyncio

    import pytest
    from fastapi import HTTPException

    from app.routers import rsvp

    class _NoWrites:
        async def fetchrow(self, *a, **k):
            raise AssertionError("a refused reply must not reach the database")
        fetch = execute = fetchrow

    async def _found(pool, code):
        return "e1", {"name": "Maya", "type": "Birthday", "calledOff": {"words": ""}}

    class _Pool:
        def acquire(self):
            class _C:
                async def __aenter__(s):
                    return _NoWrites()

                async def __aexit__(s, *a):
                    return False
            return _C()

    async def _pool():
        return _Pool()

    monkeypatch.setattr(rsvp, "_resolve_event", _found)
    monkeypatch.setattr(rsvp, "get_pool", _pool)
    monkeypatch.setattr(rsvp, "_enforce", lambda *a, **k: None)
    body = rsvp.RsvpSubmit(idempotency_key="k1", name="Guest One", rsvp="Yes")
    with pytest.raises(HTTPException) as e:
        asyncio.run(rsvp.public_rsvp("code123456", body, None, None))
    assert e.value.status_code == 409
    assert e.value.detail == "This party is off, so there's no need to reply."
