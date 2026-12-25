# EACH EMAILED GUEST GETS A LINK THAT KNOWS WHO SHE IS (owner, 11/29/2026:
# "Per-guest link"; migration 036).
#
# Every guest shared one invite link, so a reply found its row by the name the
# guest typed: a typo made a second row, and nothing kept one guest from
# answering as another. What must hold:
#   · the invite emailed to a guest on the list carries her own link (&g=), the
#     same one on a resend; a guest the saved event doesn't have gets the shared
#     link;
#   · that link greets her by the name the host has for her, and only within its
#     own event (a token from another event names nobody);
#   · a reply through it is stored with her row's id whatever name was typed;
#   · a missing or unknown token is the shared link: the reply is still saved,
#     never refused, and carries no guest id;
#   · the host's read-back returns the id so her app can find the row.
# DB-free, with fake pools, like test_rsvp.py. Made-up names only.
import asyncio
import inspect
import json
import types
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers.communication as cm
from app.routers import rsvp as R

CODE = "c" * 22
NOW = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
TOKEN = "t" * 22
GUESTS = [{"id": "g1", "name": "Rosa  Lane", "email": "rosa@example.com", "phone": "(555) 010-2030", "address": "1 Made Up Rd",
           "needs": "Peanut", "partyNotes": "host note"},
          {"id": "g2", "name": "Bo Reed", "email": "bo@example.com", "phone": "(555) 010-9999"}]


# ── The send: her invite carries her link ────────────────────────────────────
class SendConn:
    def __init__(self, db): self.db = db
    async def fetchrow(self, q, *a):
        if "from public.events where id=$1" in q:
            return {"data": json.dumps(self.db["event"])}
        if "from public.email_stops where event_id" in q:
            return None
        if "insert into public.email_stops" in q:
            return {"token": "s" * 30, "stopped_at": None}
        if "insert into public.guest_links" in q:
            key = (a[0], a[1])
            self.db["links"].setdefault(key, a[2])
            return {"token": self.db["links"][key]}
        if q.lstrip().startswith("insert into event_messages"):
            return {"id": 1, "metadata": a[9]}
        if q.lstrip().startswith("update event_messages"):
            return {"id": a[0], "metadata": json.dumps({"delivery": json.loads(a[1])})}
        raise AssertionError(q)
    async def fetchval(self, q, *a):
        if "to_regclass('public.email_stops')" in q:
            return "email_stops"
        if "to_regclass('public.guest_links')" in q:
            return "guest_links" if self.db["table"] else None
        if "count(*) from event_messages" in q:
            return 0
        raise AssertionError(q)


class Pool:
    def __init__(self, c): self.c = c
    def acquire(self):
        c = self.c
        class Ctx:
            async def __aenter__(self): return c
            async def __aexit__(self, *a): return False
        return Ctx()


@pytest.fixture
def env(monkeypatch):
    db = {"event": {"name": "Thanksgiving at ours", "date": "2026-12-20", "startTime": "15:00", "startTimeSource": "host",
                    "venue": "Our place", "venueAddress": "12 Elm St", "venueCity": "Springfield, VA", "rsvpCode": CODE, "guests": GUESTS},
          "links": {}, "table": True}
    sent = []
    async def gp(): return Pool(SendConn(db))
    async def planner(*a, **k): return {"id": "u1", "email": "host@example.test", "via": "supabase"}
    async def access(conn, event_id, principal, claim=True, message=False): return None
    async def channel(conn, event_id, t): return {"id": "ch1"}
    async def thread(**k): sent.append(k); return {"ok": True, "resend_id": "r1", "provider": "resend"}
    monkeypatch.setattr(cm, "get_pool", gp)
    monkeypatch.setattr(cm, "require_planner", planner)
    monkeypatch.setattr(cm, "_assert_event_access", access)
    monkeypatch.setattr(cm, "_channel", channel)
    monkeypatch.setattr(cm, "send_thread_email", thread)
    app = FastAPI(); app.include_router(cm.router)
    return types.SimpleNamespace(db=db, sent=sent, c=TestClient(app))


def invite(env, email="rosa@example.com", guest_id="g1"):
    body = {"message_type": "standard", "body": "Come eat.", "deliver_email": True, "invite": True,
            "recipient_email": email, "recipient_name": "Rosa", "subject": "You’re invited", "author_name": "Dee Host"}
    if guest_id is not None:
        body["guest_id"] = guest_id
    return env.c.post("/api/events/ev1/communication/channels/CLIENT/messages", json=body)


def test_the_invite_to_a_guest_on_the_list_carries_her_own_link(env):
    assert invite(env).status_code == 200
    tok = env.db["links"][("ev1", "g1")]
    assert len(tok) >= 22
    k = env.sent[0]
    assert f"?rsvp={CODE}&amp;g={tok}" in k["body_html"] and f"?rsvp={CODE}&g={tok}" in k["body_text"]
    # The pick-your-answer buttons carry it too.
    assert f"g={tok}&amp;reply=Yes" in k["body_html"]


def test_a_resend_is_the_same_link(env):
    invite(env); invite(env)
    assert len(env.db["links"]) == 1


def test_a_guest_the_saved_event_does_not_have_gets_the_shared_link(env):
    assert invite(env, guest_id="g-unknown").status_code == 200
    assert invite(env, guest_id=None).status_code == 200
    assert env.db["links"] == {}
    assert all("&amp;g=" not in k["body_html"] for k in env.sent)


def test_her_link_goes_only_to_her_own_address(env):
    # Rosa's row, sent to Bo's address: that is not her inbox, so no link of hers.
    assert invite(env, email="bo@example.com", guest_id="g1").status_code == 200
    assert env.db["links"] == {}


def test_before_the_migration_lands_every_invite_is_the_shared_link(env):
    env.db["table"] = False
    assert invite(env).status_code == 200
    assert "&amp;g=" not in env.sent[0]["body_html"]


# ── The page and the reply ───────────────────────────────────────────────────
class PubDb:
    def __init__(self, links=None, table=True):
        self.links = links if links is not None else {(TOKEN, "ev-1"): "g1"}
        self.table = table
        self.insert_args = None
        self.guest_id = None
    async def execute(self, sql, *args):
        if "update public.rsvp_submissions set guest_id" in sql:
            assert args[:2] == (CODE, "k-1")        # her row: this invite, this device's reply
            self.guest_id = args[2]
            return "UPDATE 1"
        raise AssertionError(sql)
    async def fetchrow(self, sql, *args):
        if "from public.events e where" in sql:
            return {"id": "ev-1", "data": {"rsvpCode": CODE, "name": "Thanksgiving at ours", "guests": GUESTS}}
        if "select data from public.events where id" in sql:
            return {"data": {"rsvpCode": CODE, "guests": GUESTS}}
        if "count(*)" in sql:
            return {"n": 0, "is_resubmit": False}
        if "insert into public.rsvp_submissions" in sql:
            self.insert_args = args
            return {"submitted_at": NOW}
        raise AssertionError(sql)
    async def fetchval(self, sql, *args):
        if "to_regclass('public.guest_links')" in sql:
            return "guest_links" if self.table else None
        if "from public.guest_links where token" in sql:
            return self.links.get((args[0], args[1]))
        if "rsvp_submissions" in sql:     # going_count's own read
            return 0
        raise AssertionError(sql)


def _with(db, fn):
    R._rate.clear()
    @asynccontextmanager
    async def acquire():
        yield db
    async def pool():
        return SimpleNamespace(acquire=acquire)
    orig = R.get_pool
    R.get_pool = pool
    try:
        return asyncio.run(fn())
    finally:
        R.get_pool = orig
        R._rate.clear()


REQ = SimpleNamespace(headers={}, client=SimpleNamespace(host="10.0.0.9"), query_params={})


def page(db, g):
    return _with(db, lambda: R.public_invite(CODE, REQ, g=g))


# THE RULE (owner, 12/25/2026: "just like we pulled the name into the invite we
# should also pull contact info we have"): a VALID personal link returns that one
# guest's own name, phone and email, and nothing else. Before that ruling it was
# the name only.
def test_her_link_returns_her_own_name_phone_and_email_and_nothing_else():
    out = page(PubDb(), TOKEN)
    assert out["event"]["guest"] == {"name": "Rosa Lane", "phone": "(555) 010-2030", "email": "rosa@example.com"}
    blob = json.dumps(out)
    for other in ("bo@example.com", "010-9999", "Bo Reed", "Made Up Rd", "Peanut", "host note"):
        assert other not in blob


def test_a_field_the_host_does_not_have_is_left_out(monkeypatch):
    monkeypatch.setitem(GUESTS[0], "phone", "  ")
    monkeypatch.delitem(GUESTS[0], "email")
    assert page(PubDb(), TOKEN)["event"]["guest"] == {"name": "Rosa Lane"}


def test_the_shared_link_and_an_unknown_or_foreign_token_give_nothing():
    no_one = [
        page(PubDb(), None),                                        # the plain event link
        page(PubDb(), "u" * 22),                                    # an unknown token
        page(PubDb(), "short"),
        page(PubDb(links={(TOKEN, "ev-other"): "g1"}), TOKEN),      # a real token, minted for another event
        page(PubDb(links={(TOKEN, "ev-1"): "g-gone"}), TOKEN),      # a guest since taken off the list
        page(PubDb(table=False), TOKEN),
    ]
    for out in no_one:
        assert "guest" not in out["event"]
        blob = json.dumps(out)
        assert "@example.com" not in blob and "555" not in blob and "Rosa" not in blob


def test_an_answer_with_her_contact_is_not_kept_by_the_browser():
    class Res:
        headers = {}
    Res.headers = {}
    _with(PubDb(), lambda: R.public_invite(CODE, REQ, g=TOKEN, response=Res))
    assert Res.headers.get("Cache-Control") == "no-store"


def reply(db, name, token):
    payload = R.RsvpSubmit(idempotency_key="k-1", name=name, rsvp="Yes", guest_token=token)
    _with(db, lambda: R.public_rsvp(CODE, payload, REQ, SimpleNamespace(add_task=lambda *a, **k: None)))
    src = inspect.getsource(R.public_rsvp)
    cols = src.split("insert into public.rsvp_submissions")[1].split("(", 1)[1].split(")", 1)[0]
    return {**dict(zip([c.strip() for c in cols.split(",")], db.insert_args)), "guest_id": db.guest_id}


def test_a_reply_through_her_link_lands_on_her_row_whatever_she_typed():
    row = reply(PubDb(), "Rosa Lnae", TOKEN)          # a typo
    assert row["guest_id"] == "g1"
    assert row["guest_name"] == "Rosa Lnae"           # what she typed is kept; the id decides the row


def test_her_link_cannot_answer_for_another_guest():
    # Typing Bo's name through Rosa's link still answers for Rosa's row.
    assert reply(PubDb(), "Bo Reed", TOKEN)["guest_id"] == "g1"


def test_the_shared_link_and_a_bad_token_still_save_the_reply_with_no_guest():
    assert reply(PubDb(), "Rosa Lane", None)["guest_id"] is None
    assert reply(PubDb(), "Rosa Lane", "u" * 22)["guest_id"] is None
    assert reply(PubDb(), "Rosa Lane", "short")["guest_id"] is None


def test_the_host_reads_the_guest_id_back_once_the_column_exists():
    src = inspect.getsource(R.list_rsvps)
    assert '", guest_id"' in src and "to_regclass('public.guest_links')" in src


def test_before_the_migration_a_reply_never_touches_the_new_column():
    # No guest_links table: her token resolves to nobody, so no update is run
    # (PubDb.execute would fail the test on any other statement).
    assert reply(PubDb(table=False), "Rosa Lane", TOKEN)["guest_id"] is None
