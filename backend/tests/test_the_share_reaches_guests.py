"""Sharing the cost (4.15): a guest's phone gets only what the invite prints. Fictional sample data only."""
import asyncio

from app.routers import rsvp as R


def _sent(cs, trip=True):
    class Conn:
        async def fetchrow(self, sql, *a):
            return {"id": "ev-1", "data": {"name": "Reunion", "isDestination": trip, "costSharing": cs}, "host_photo": None}
    return asyncio.run(R._resolve_event(Conn(), "sharecode-000000000001"))[1].get("costSharing")


def _pool(tiers, **more):
    return {"mode": "pooled-dues", "cadence": "monthly", "tiers": tiers, **more}


ADULT = {"label": "Working adults", "amount": 50, "note": "private note"}
STUDENT = {"label": "Students", "amount": 20}
ELDER = {"label": "Elders", "amount": None, "note": "fixed income"}


def test_one_amount_ships_without_any_note():
    assert _sent(_pool([ADULT])) == {"mode": "pooled-dues", "cadence": "monthly",
                                     "tiers": [{"label": "Working adults", "amount": 50}]}


def test_several_groups_ship_nothing_until_she_answers():
    assert _sent(_pool([ADULT, STUDENT])) is None
    assert _sent(_pool([ADULT, ELDER])) is None


def test_show_them_ships_only_the_priced_groups():
    got = _sent(_pool([ADULT, STUDENT, ELDER], showGroups=True))
    assert got["tiers"] == [{"label": "Working adults", "amount": 50}, {"label": "Students", "amount": 20}]
    assert got["several"] is True and got["showGroups"] is True


def test_keep_them_off_ships_no_amount():
    got = _sent(_pool([ADULT, STUDENT], showGroups=False, reason="so Grandma can come"))
    assert got == {"mode": "pooled-dues", "cadence": "monthly", "reason": "so Grandma can come",
                   "several": True, "showGroups": False}


def test_nothing_ships_when_the_pool_is_off_unpriced_or_not_a_trip():
    assert _sent({**_pool([ADULT]), "mode": "self-pay"}) is None
    assert _sent(_pool([ELDER])) is None
    assert _sent(_pool([ADULT]), trip=False) is None
    assert _sent("junk") is None
