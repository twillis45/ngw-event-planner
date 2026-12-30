"""COMMUNICATION_REPLY_TO: where a reply goes when an email names no reply
address (item 22, batch 2). Each real sender runs down to the HTTP request,
which is answered here: no email leaves. Synthetic @example.com only."""
import asyncio
import json
import os
import subprocess
import sys
from pathlib import Path

import httpx
import pytest

import app.emailer as em
import app.guest_notices as gn
import app.host_alerts as ha
import app.host_reminders as hr
from _pictures import no_picture, picture, pics  # noqa: F401
from test_every_email_wears_the_frame import Pool, ask, env as helper_env  # noqa: F401
from test_cohosts import env as cohost_env, invite  # noqa: F401
from test_week_before_reminder import TODAY, Conn as ReminderConn, plan  # noqa: F401

APP_BOX = "replies@example.com"
HOST_BOX = "casey.host@example.com"


@pytest.fixture
def wire(monkeypatch, pics):  # noqa: F811
    """The JSON bodies that would have gone to Resend."""
    bodies = []

    def handler(request):
        bodies.append(json.loads(request.content))
        return httpx.Response(200, json={"id": "re_1"})

    real = httpx.AsyncClient
    monkeypatch.setattr(em.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(handler), **kw))
    monkeypatch.setattr(em, "RESEND_API_KEY", "test-key")
    monkeypatch.setattr(em, "COMMUNICATION_EMAIL_FROM", "events@example.com")
    return bodies


def setting(monkeypatch, value):
    monkeypatch.setattr(em, "COMMUNICATION_REPLY_TO", value, raising=False)


# ── the senders that name no reply address ───────────────────────────────────
class GuestConn:
    """One opted-in guest of an event whose host's address is on the record."""
    row = {"event_id": "ev1", "guest_email": "guest@example.com", "email_opt_in": True, "guest_token": "gtok-1",
           "blocked_at": None, "rsvp_code": "rsvp-1", "event_name": "Reyes Friendsgiving",
           "event_data": {"hostName": "Casey Rivera", "hostEmail": HOST_BOX}, "profile_name": "Casey Rivera",
           "body": "Doors at 4.", "removed_at": None}

    async def fetchrow(self, q, *a): return self.row
    async def fetch(self, q, *a): return [self.row]
    async def fetchval(self, q, *a): return None      # no email_stops table


def guest_notice(monkeypatch, send):
    async def pool(): return Pool(GuestConn())
    monkeypatch.setattr(gn, "get_pool", pool)
    asyncio.run(send())


def reply_notice(request, monkeypatch):
    guest_notice(monkeypatch, lambda: gn.notify_guest_of_reply("t1", "Doors at 4."))


def announcement(request, monkeypatch):
    guest_notice(monkeypatch, lambda: gn.notify_guests_of_announcement("a1"))


def helper_job(request, monkeypatch):
    e = request.getfixturevalue("helper_env")
    monkeypatch.setattr(sys.modules["app.routers.helper_link"], "send_thread_email", em.send_thread_email)
    assert ask(e).json()["status"] == "accepted"


def cohost_invite(request, monkeypatch):
    e = request.getfixturevalue("cohost_env")
    monkeypatch.setattr(sys.modules["app.routers.cohosts"], "_send_via_resend", em._send_via_resend)
    assert invite(e, "cohost@example.com").json()["emailed"] is True


def approval(request, monkeypatch):
    r = asyncio.run(em.send_approval_email("client@example.com", "Friendsgiving", "Menu", "https://app.example.com/"))
    assert r["ok"]


def host_alert(request, monkeypatch):
    monkeypatch.setattr(ha.web_push, "is_configured", lambda: False)
    delivered, failure = asyncio.run(ha._deliver(
        "ev1", {"name": "Reyes Friendsgiving"}, {"id": "h1", "email": HOST_BOX}, ["Jordan said yes"],
        "rsvp", "Jordan", "Yes", None))
    assert delivered and failure is None


def week_before_reminder(request, monkeypatch):
    counts = asyncio.run(hr.send_week_before(ReminderConn({"e1": (plan(), HOST_BOX)}), today=TODAY))
    assert counts["sent"] == 1


SENDERS = [helper_job, cohost_invite, approval, host_alert, reply_notice, announcement, week_before_reminder]


@pytest.mark.parametrize("sender", SENDERS)
def test_an_email_with_no_reply_address_uses_the_setting(sender, wire, monkeypatch, request):
    setting(monkeypatch, APP_BOX)
    sender(request, monkeypatch)
    (body,) = wire
    assert body["reply_to"] == APP_BOX


@pytest.mark.parametrize("sender", SENDERS)
def test_a_blank_setting_sends_no_reply_address(sender, wire, monkeypatch, request):
    setting(monkeypatch, "")
    sender(request, monkeypatch)
    (body,) = wire
    assert "reply_to" not in body


# A pasted setting carries more than the address: only the address goes to Resend, and with none the email goes without one.
@pytest.mark.parametrize("value", [
    "replies@example\u200b.com", "\ufeffreplies@example.com\u00a0", '"replies@example.com"', "mailto:replies@example.com",
    "Replies <replies@example.com>",
])
def test_only_the_address_in_the_setting_is_sent(value, wire, monkeypatch, request):
    setting(monkeypatch, value)
    approval(request, monkeypatch)
    (body,) = wire
    assert body["reply_to"] == APP_BOX


@pytest.mark.parametrize("value", ["replies at example dot com", "replies@", "\u200b"])
def test_a_setting_with_no_address_sends_without_one_and_says_so(value, wire, monkeypatch, request, caplog):
    setting(monkeypatch, value)
    approval(request, monkeypatch)          # the email still goes
    (body,) = wire
    assert "reply_to" not in body
    assert "COMMUNICATION_REPLY_TO holds no email address" in caplog.text


def test_the_hosts_own_address_wins(wire, monkeypatch):
    setting(monkeypatch, APP_BOX)
    r = asyncio.run(em.send_thread_email("guest@example.com", "s", "<p>h</p>", reply_to=HOST_BOX))
    assert r["ok"] and wire[0]["reply_to"] == HOST_BOX


@pytest.mark.parametrize("value", [APP_BOX, ""])
@pytest.mark.parametrize("sender", [reply_notice, announcement])
def test_a_guest_notice_never_holds_the_hosts_address(sender, value, wire, monkeypatch, request):
    setting(monkeypatch, value)                     # owner ruling, 11/16/2026
    sender(request, monkeypatch)
    (body,) = wire
    assert HOST_BOX not in json.dumps(body)


@pytest.mark.parametrize("raw,want", [(None, ""), ("   ", ""), (" replies@example.com\n", APP_BOX)])
def test_the_setting_is_read_from_the_environment(raw, want):
    environ = {k: v for k, v in os.environ.items() if k != "COMMUNICATION_REPLY_TO"}
    if raw is not None:
        environ["COMMUNICATION_REPLY_TO"] = raw
    out = subprocess.run([sys.executable, "-c", "from app.config import COMMUNICATION_REPLY_TO as v; print(repr(v))"],
                         cwd=Path(__file__).parents[1], env=environ, capture_output=True, text=True, check=True)
    assert out.stdout.strip() == repr(want)
