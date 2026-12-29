"""THE RECAP COUNTS PEOPLE, NOT REPLIES (known fault ENG-F3).

goingCount is the number of yes REPLIES ("N have said yes", the host's reply
alert). The recap ("N of us were there") and "You + N others going" name PEOPLE,
so the server sends goingPeople beside it, counted the way the app's engine
counts them (src/lib/guestTally guestTally.coming): each yes, the plus-ones and
the kids.
"""
import asyncio

from app import going_count as GC
from app.routers import rsvp as R

# one yes of five (guest, +2, 2 kids), one yes of one, and two who are not coming
ROSTER = [
    {"name": "Dana", "rsvp": "Yes", "plusOne": "+2 (Sam + Jo)", "kids": 2},
    {"name": "Lee", "rsvp": "yes"},
    {"name": "Kim", "rsvp": "Maybe", "plusOne": "Al", "kids": 1},
    {"name": "Ray", "rsvp": "No", "kids": 3},
    {"name": "Sue"},
    "not-a-dict",
]


class Conn:
    """The reply table: `rows` are the latest yes reply of each guest."""
    def __init__(self, data, rows=(), fail=False):
        self.data, self.rows, self.fail, self.sql = data, list(rows), fail, []

    async def fetchrow(self, sql, *a):
        return {"id": "ev-1", "data": self.data, "host_photo": None}

    async def fetchval(self, sql, *a):
        if self.fail:
            raise RuntimeError("db down")
        if "to_regclass" in sql:
            return "guest_links"
        return len(self.rows)

    async def fetch(self, sql, *a):
        if self.fail:
            raise RuntimeError("db down")
        self.sql.append(sql)
        return self.rows


def public(data):
    return asyncio.run(R._resolve_event(Conn(data), "c" * 22))[1]


def test_the_saved_list_gives_people_beside_replies():
    p = public({"name": "n", "guests": ROSTER})
    assert p["goingCount"] == 2
    assert p["goingPeople"] == 6
    assert "guests" not in p


def test_the_engines_words_for_yes_count_as_coming():
    assert GC.roster_coming([{"rsvp": "attending"}, {"rsvp": "Accepted ", "kids": 1}]) == 3


def test_no_guest_list_gives_neither():
    assert "goingPeople" not in public({"name": "n"})


def test_replies_the_host_has_not_opened_count_their_whole_party():
    conn = Conn({}, rows=[{"plus_one": "Pat", "kids": 2}, {"plus_one": "+3", "kids": 0}, {"plus_one": None, "kids": None}])
    assert asyncio.run(GC.going_people(conn, "ev-1", 0)) == 4 + 4 + 1
    sql = conn.sql[0]
    assert "rsvp_submissions" in sql and "distinct on" in sql and "guest_id" in sql


def test_people_never_drop_below_the_saved_list_and_survive_a_failed_read():
    assert asyncio.run(GC.going_people(Conn({}, rows=[{"plus_one": None, "kids": 0}]), "ev-1", 6)) == 6
    assert asyncio.run(GC.going_people(Conn({}, fail=True), "ev-1", 3)) == 3


def test_the_public_invite_route_sends_both_counts(monkeypatch):
    from contextlib import asynccontextmanager
    from types import SimpleNamespace
    conn = Conn({"name": "n", "guests": []}, rows=[{"plus_one": "Pat", "kids": 1}])

    @asynccontextmanager
    async def acquire():
        yield conn

    async def pool():
        return SimpleNamespace(acquire=acquire)

    monkeypatch.setattr(R, "get_pool", pool)
    R._rate.clear()
    req = SimpleNamespace(headers={}, client=SimpleNamespace(host="10.0.0.8"), query_params={})
    ev = asyncio.run(R.public_invite("c" * 22, req))["event"]
    R._rate.clear()
    assert (ev["goingCount"], ev["goingPeople"]) == (1, 3)


# ── ONE REPLY ADDS AT MOST 20 to the public number (review, 12/28/2026) ──────
# The plus-one box is free text read by its leading digits, and kids had no
# limit: a phone number added 704 people to "N of us were there".
CAPPED = [
    ("703-555-0142", 0, 2),   # over 20 is not a count: one named person
    ("+99999999", 0, 2),
    ("+3", 0, 4),
    (None, 500, 20),
    ("+20", 500, 20),
]


def test_one_reply_adds_at_most_twenty_from_the_replies():
    for plus, kids, want in CAPPED:
        conn = Conn({}, rows=[{"plus_one": plus, "kids": kids}])
        assert asyncio.run(GC.going_people(conn, "ev-1", 0)) == want, (plus, kids)


def test_one_row_adds_at_most_twenty_from_the_saved_list():
    for plus, kids, want in CAPPED:
        assert public({"guests": [{"rsvp": "Yes", "plusOne": plus, "kids": kids}]})["goingPeople"] == want, (plus, kids)


def test_the_hosts_own_headcount_is_not_capped():
    assert GC.roster_people([{"rsvp": "Yes", "kids": 30}]) == 31
