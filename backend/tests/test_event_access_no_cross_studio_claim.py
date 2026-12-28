# ── A PLANNER FROM ANOTHER STUDIO MUST NOT BE ABLE TO CLAIM AN EVENT ─────────
#
# `_assert_event_access` (communication.py) used to create the event_owners row
# on first authenticated touch, for WHOEVER touched it, in the toucher's studio.
# event_owners is populated lazily (only comms writes it), so every event never
# opened in comms had no row — 58 in production on 10/11/2026. A signed-in
# planner from studio B who knew such an event's id could hit any comms route,
# become its recorded owner, and then pass the RSVP read-back as well, because
# `_assert_event_studio_read` fell back to event_owners when the caller was not
# a member of the event's real studio.
#
# public.events.studio_id is the tenant key (NOT NULL, stamped on every synced
# event). These tests pin that it wins wherever it exists.
#
# DB-free, asyncio.run style, matching tests/test_rsvp.py.
import asyncio
import sys
import types

import pytest
from fastapi import HTTPException

if "asyncpg" not in sys.modules:  # match the existing suite
    try:
        import asyncpg  # noqa: F401
    except ImportError:
        _stub = types.ModuleType("asyncpg")
        _stub.Pool = object
        sys.modules["asyncpg"] = _stub

from app.routers import communication as C
from app.routers import rsvp as R

STUDIO_A = "studio-a"
STUDIO_B = "studio-b"
ALICE = {"id": "user-alice", "email": "alice@a.test"}  # member of A
BOB = {"id": "user-bob", "email": "bob@b.test"}        # member of B


class FakeDB:
    """Just enough of asyncpg to answer the queries the two guards issue."""

    def __init__(self, events=None, owners=None):
        self.members = {(STUDIO_A, ALICE["id"]), (STUDIO_B, BOB["id"])}
        self.events = dict(events or {})   # event_id -> studio_id
        self.owners = dict(owners or {})   # event_id -> {"owner_id", "studio_id"}
        self.writes = []
        self.retired = set()               # public.retired_event_ids (029)

    async def fetchval(self, sql, *args):
        s = " ".join(sql.split()).lower()
        if s.startswith("select studio_id from studio_members where user_id"):
            uid = args[0]
            hits = sorted(st for st, u in self.members if u == uid)
            return hits[0] if hits else None
        if s.startswith("select 1 from studio_members where studio_id"):
            return 1 if (args[0], args[1]) in self.members else None
        if "from public.events" in s:
            return self.events.get(args[0])
        # Co-host lookup (026, 11/16/2026): the table is there and this caller
        # co-hosts nothing, so the cross-studio refusal still has to hold.
        if "information_schema.columns" in s:
            return bool(getattr(self, "msg_cohosts", None))
        if "to_regclass('public.retired_event_ids')" in sql:
            return True
        if "from public.retired_event_ids" in s:
            return 1 if args[0] in self.retired else None
        if "to_regclass('public.event_cohosts')" in sql:
            return True
        if "from public.event_cohosts" in sql:
            return 1 if (args[0], args[1]) in (getattr(self, "msg_cohosts", None) or {}) else None
        raise AssertionError(f"unexpected fetchval: {sql}")

    async def fetchrow(self, sql, *args):
        s = " ".join(sql.split()).lower()
        if "from public.events" in s:
            st = self.events.get(args[0])
            return {"studio_id": st} if args[0] in self.events else None
        if "from event_owners" in s:
            row = self.owners.get(args[0])
            return dict(row) if row else None
        if "select can_message from public.event_cohosts" in s:
            v = (getattr(self, "msg_cohosts", None) or {}).get((args[0], args[1]))
            return None if v is None else {"can_message": v}
        raise AssertionError(f"unexpected fetchrow: {sql}")

    async def execute(self, sql, *args):
        s = " ".join(sql.split()).lower()
        self.writes.append((s, args))
        if s.startswith("insert into event_owners"):
            event_id, owner_id, _email, studio_id = args
            self.owners.setdefault(event_id, {"owner_id": owner_id, "studio_id": studio_id})
        elif s.startswith("update event_owners set studio_id"):
            event_id, studio_id = args
            if self.owners.get(event_id, {}).get("studio_id") is None:
                self.owners[event_id]["studio_id"] = studio_id


def _comms(db, who, claim=True, **kw):
    return asyncio.run(C._assert_event_access(db, "ev-1", who, claim=claim, **kw))


def _rsvp(db, who, **kw):
    return asyncio.run(R._assert_event_studio_read(db, "ev-1", who, **kw))


# ── comms ─────────────────────────────────────────────────────────────────────
def test_other_studio_cannot_claim_an_event_that_has_no_owner_row():
    db = FakeDB(events={"ev-1": STUDIO_A})
    with pytest.raises(HTTPException) as e:
        _comms(db, BOB)
    assert e.value.status_code == 403
    assert "ev-1" not in db.owners, "a refused caller must not leave an ownership row behind"


def test_owning_studio_member_is_allowed_and_the_row_records_the_events_studio():
    db = FakeDB(events={"ev-1": STUDIO_A})
    _comms(db, ALICE)
    assert db.owners["ev-1"]["studio_id"] == STUDIO_A


def test_a_contradicting_owner_row_grants_nothing_to_the_studio_it_names():
    # The production shape of a past claim: owner row says B, the event says A.
    db = FakeDB(events={"ev-1": STUDIO_A},
                owners={"ev-1": {"owner_id": BOB["id"], "studio_id": STUDIO_B}})
    with pytest.raises(HTTPException) as e:
        _comms(db, BOB)
    assert e.value.status_code == 403
    _comms(db, ALICE)  # the event's real studio keeps access


def test_read_only_path_still_never_writes():
    db = FakeDB(events={"ev-1": STUDIO_A})
    _comms(db, ALICE, claim=False)
    assert db.writes == []


def test_event_not_yet_synced_keeps_the_legacy_first_touch_behavior():
    # No public.events row: there is no tenant key to check against, so the
    # pre-existing behavior stands. Once the event syncs, the tests above apply.
    db = FakeDB()
    _comms(db, ALICE)
    assert db.owners["ev-1"]["studio_id"] == STUDIO_A


# ── RSVP read-back ────────────────────────────────────────────────────────────
def test_rsvp_refuses_other_studio_even_with_an_owner_row_naming_it():
    db = FakeDB(events={"ev-1": STUDIO_A},
                owners={"ev-1": {"owner_id": BOB["id"], "studio_id": STUDIO_B}})
    with pytest.raises(HTTPException) as e:
        _rsvp(db, BOB)
    assert e.value.status_code == 403


def test_rsvp_allows_the_events_own_studio():
    _rsvp(FakeDB(events={"ev-1": STUDIO_A}), ALICE)


def test_rsvp_fallback_still_serves_events_with_no_public_row():
    db = FakeDB(owners={"ev-1": {"owner_id": "someone", "studio_id": STUDIO_A}})
    _rsvp(db, ALICE)
    with pytest.raises(HTTPException):
        _rsvp(db, BOB)


# ── A co-host the host lets message guests (concept C14, migration 041) ───────
def test_a_cohost_with_messaging_passes_and_claims_nothing():
    db = FakeDB(events={"ev-1": STUDIO_A})
    db.msg_cohosts = {("ev-1", BOB["id"]): True}
    _comms(db, BOB, message=True)
    assert "ev-1" not in db.owners and db.writes == []


def test_a_cohost_without_messaging_is_told_the_host_keeps_it():
    db = FakeDB(events={"ev-1": STUDIO_A})
    db.msg_cohosts = {("ev-1", BOB["id"]): False}
    with pytest.raises(HTTPException) as e:
        _comms(db, BOB, message=True)
    assert e.value.status_code == 403 and "keeps messaging guests" in e.value.detail


# ── A retired id (migration 029) with no public.events row ───────────────────
def _retired_db(**kw):
    db = FakeDB(**kw)
    db.retired = {"ev-1"}
    return db


@pytest.mark.parametrize("owners", [None, {"ev-1": {"owner_id": BOB["id"], "studio_id": STUDIO_B}}])
def test_a_retired_id_opens_for_no_one_and_records_nothing(owners):
    for who in (ALICE, BOB):
        for check in (_comms, _rsvp):
            db = _retired_db(owners=owners)
            with pytest.raises(HTTPException) as e:
                check(db, who)
            assert e.value.status_code == 404
            assert db.writes == []


def test_every_guard_that_reads_event_owners_checks_the_retired_list():
    # A new reader of the fallback table has to read the retired list too.
    import ast
    from pathlib import Path

    routers = Path(R.__file__).parent
    readers = {}
    for f in routers.glob("*.py"):
        for fn in ast.walk(ast.parse(f.read_text())):
            if isinstance(fn, ast.AsyncFunctionDef) and fn.name.startswith("_assert_event"):
                src = ast.unparse(fn)
                if "from event_owners" in src:
                    readers[f"{f.stem}.{fn.name}"] = "refuse_retired_event_id(" in src
    assert readers and all(readers.values()), readers


# ── F4-3: a co-host reaches the comms routes only where a route asks for messaging ──
def test_a_cohost_with_messaging_cannot_read_or_change_the_hosts_channels():
    # The default is strict: list/edit/delete/pin/read-state, the INTERNAL_TEAM
    # channel and approval rows are the studio's. Only a route that passes
    # message=True lets a messaging co-host in.
    db = FakeDB(events={"ev-1": STUDIO_A})
    db.msg_cohosts = {("ev-1", BOB["id"]): True}
    with pytest.raises(HTTPException) as e:
        _comms(db, BOB)
    assert e.value.status_code == 403
    _comms(db, BOB, message=True)
    assert db.writes == []


def test_the_messaging_flag_never_widens_what_a_studio_member_or_stranger_gets():
    db = FakeDB(events={"ev-1": STUDIO_A})
    _comms(db, ALICE); _comms(db, ALICE, message=True)
    with pytest.raises(HTTPException):
        _comms(db, BOB, message=True)


# ── the shared read check: a message-asking route refuses a barred co-host ──
def test_the_read_check_lets_every_claimed_cohost_read_but_only_an_allowed_one_message():
    db = FakeDB(events={"ev-1": STUDIO_A})
    db.msg_cohosts = {("ev-1", BOB["id"]): False}
    _rsvp(db, BOB)                                   # reads stay open (026)
    with pytest.raises(HTTPException) as e:
        _rsvp(db, BOB, message=True)
    assert e.value.status_code == 403 and "keeps messaging guests" in e.value.detail
    db.msg_cohosts = {("ev-1", BOB["id"]): True}
    _rsvp(db, BOB); _rsvp(db, BOB, message=True)
    _rsvp(FakeDB(events={"ev-1": STUDIO_A}), ALICE, message=True)   # a studio member is not asked


def test_cohost_check_fails_closed_before_041():
    # 041 not applied: no can_message column, so the answer is None, never "allowed".
    class Pre041(FakeDB):
        async def fetchval(self, sql, *args):
            if "information_schema.columns" in " ".join(sql.split()).lower():
                return False
            return await super().fetchval(sql, *args)
    db = Pre041(events={"ev-1": STUDIO_A})
    db.msg_cohosts = {("ev-1", BOB["id"]): True}
    _rsvp(db, BOB)                                   # the read grant needs only 026
    with pytest.raises(HTTPException) as e:
        _rsvp(db, BOB, message=True)
    assert e.value.status_code == 403
    assert "keeps messaging" not in e.value.detail   # the host made no choice we can read
    with pytest.raises(HTTPException):
        _comms(db, BOB, message=True)
