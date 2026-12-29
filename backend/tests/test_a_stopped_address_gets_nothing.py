"""A GUEST WHO PRESSED STOP GETS NOTHING, AND NOBODY IS TOLD THEY DID (audit 12/19, BG2).

The stop page writes email_stops; the reply notice, the update emails, their
count and the approval email read only guest_threads or nothing. All names are
synthetic.
"""
import importlib
import json

import app.config as config
import app.guest_notices as gn
import app.routers.announcements as an
from tests import test_announcements as ta
from tests import test_guest_reply_notices as tr
from tests import test_message_email_is_not_a_relay as tm
from tests.test_message_email_is_not_a_relay import env  # noqa: F401 — the fixture

STOPPED = "jordan.guest@example.com"


def _with_stops(conn_cls, event_id, address):
    """The fake, with migration 031 applied and one stopped address."""
    class Stopped(conn_cls):
        async def fetchval(self, q, *a):
            if "to_regclass('public.email_stops')" in q:
                return True
            if "from public.email_stops" in q:
                return 1 if (a[0], a[1]) == (event_id, address) else None
            return await super().fetchval(q, *a)
    return Stopped


def test_an_update_skips_the_stopped_address_and_does_not_count_it(monkeypatch):
    conn, sent = _with_stops(ta._Conn, "e1", STOPPED)(), []
    ta._thread(conn, "Jordan.Guest@example.com")
    ta._thread(conn, "lee.guest@example.com")
    c = ta._client(monkeypatch, conn, sent=sent)
    r = ta._post(c, "Doors open at 4.")
    assert r.json()["emailing"] == 1
    assert [m["to"] for m in sent] == ["lee.guest@example.com"]
    assert c.get("/api/events/e1/announcements").json()["email_guests"] == 1


def test_with_email_off_nobody_is_said_to_be_emailed(monkeypatch):
    conn = ta._Conn()
    ta._thread(conn, "lee.guest@example.com")
    c = ta._client(monkeypatch, conn)
    monkeypatch.setattr(gn, "is_email_configured", lambda: False)
    assert c.get("/api/events/e1/announcements").json()["email_guests"] == 0
    assert ta._post(c).json()["emailing"] == 0


def test_a_reply_sends_no_notice_and_the_host_is_not_told_one_goes(monkeypatch):
    monkeypatch.setattr(tr, "_NoticeConn", _with_stops(tr._NoticeConn, "e1", STOPPED))
    conn, c, sent = tr._setup(monkeypatch)
    tr._ask(c)
    tr._opt_in(c, "Jordan.Guest@example.com")
    assert tr._reply(c, conn).status_code == 200
    assert sent == []
    thread = c.get(f"/api/events/e1/guest-threads/{tr._only_thread_id(conn)}").json()["thread"]
    assert thread["email_notices"] is False
    assert c.get("/api/events/e1/guest-threads").json()[0]["email_notices"] is False


def test_an_approval_email_is_not_sent_to_a_stopped_address(env, monkeypatch):
    stopped = _with_stops(tm.Conn, "ev1", tm.VENDOR)
    monkeypatch.setattr(tm, "Conn", stopped)
    r = tm.post(env, message_type="approval_request", body=None, deliver_email=False,
                recipient_email=tm.VENDOR, approval_context="The menu")
    assert r.status_code == 200 and env.sent == []
    delivery = json.loads(r.json()["metadata"])["delivery"]
    assert (delivery["status"], delivery["error"]) == ("failed", "recipient_stopped")
    assert env.db["msgs"]                                    # the request itself is kept


def test_no_sender_address_means_email_is_not_configured(monkeypatch):
    """The default was events@example.com: an unset server "sent" from it."""
    monkeypatch.delenv("COMMUNICATION_EMAIL_FROM", raising=False)
    try:
        assert importlib.reload(config).COMMUNICATION_EMAIL_FROM == ""
    finally:
        monkeypatch.undo()
        importlib.reload(config)
