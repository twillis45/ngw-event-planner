# A REPLY THROUGH HER OWN INVITE STAYS HERS ON THE SERVER TOO (owner bug report
# 12/4/2026: "Host sent invite by email and guest put different name and
# contact information. App picked it up as new guest.").
#
# The class: a reply matched to a guest by what she TYPED instead of the
# invite's guest identity. On the server that is:
#   · the nudge email went out with the SHARED link, so a reply from it had no
#     guest identity at all (only the invite carried her own link);
#   · "N have said yes" counted one yes per typed name, so her nickname and
#     her full name were two people;
#   · the host's reply alert named her by what she typed;
#   · a token minted for another event's guest must bind nothing here.
# DB-free, reusing test_per_guest_link's fakes. Made-up names, @example.com.
import asyncio
from types import SimpleNamespace

from app import going_count as GC
from app import guest_links as GL
from app.routers import rsvp as R

import test_per_guest_link as T
from test_per_guest_link import CODE, TOKEN, env  # noqa: F401  (pytest fixture)


# ── The nudge carries her own link ──────────────────────────────────────────
def nudge(env, email="rosa@example.com", guest_id="g1", body=None):
    url = f"https://events.example.com/hostv2/?rsvp={CODE}"
    payload = {"message_type": "standard", "deliver_email": True, "recipient_email": email, "recipient_name": "Rosa",
               "subject": "Can you make it?", "author_name": "Dee Host",
               "body": body if body is not None else f"Hi Rosa,\n\nCan you make it? Let me know here:\n{url}\n\nDee"}
    if guest_id is not None:
        payload["guest_id"] = guest_id
    return env.c.post("/api/events/ev1/communication/channels/CLIENT/messages", json=payload)


def test_the_nudge_to_a_guest_on_the_list_carries_her_own_link(env):
    assert nudge(env).status_code == 200
    tok = env.db["links"][("ev1", "g1")]
    k = env.sent[0]
    assert f"?rsvp={CODE}&g={tok}" in k["body_text"]
    assert f"?rsvp={CODE}&amp;g={tok}" in k["body_html"]


def test_the_nudge_reuses_the_invite_link(env):
    T.invite(env)
    nudge(env)
    assert len(env.db["links"]) == 1
    tok = env.db["links"][("ev1", "g1")]
    assert f"g={tok}" in env.sent[1]["body_text"]


def test_a_nudge_to_another_address_or_no_row_keeps_the_shared_link(env):
    nudge(env, email="bo@example.com", guest_id="g1")      # Rosa's row, Bo's inbox
    nudge(env, guest_id=None)
    nudge(env, guest_id="g-unknown")
    assert env.db["links"] == {}
    assert all("&g=" not in k["body_text"] for k in env.sent)


def test_her_link_in_only_touches_this_events_reply_link():
    other = "https://events.example.com/hostv2/?rsvp=" + "o" * 22
    body = f"Reply: https://x.example.com/hostv2/?rsvp={CODE}\nSee {other}\nAgain https://x.example.com/hostv2/?rsvp={CODE}&reply=Yes"
    out = GL.her_link_in(body, CODE, TOKEN)
    assert out.count(f"?rsvp={CODE}&g={TOKEN}") == 2
    assert other in out and other + "&g=" not in out
    # Already hers, or no token: unchanged.
    assert GL.her_link_in(out, CODE, TOKEN) == out
    assert GL.her_link_in(body, CODE, None) == body
    # A longer code that merely starts with this one is not this event's.
    assert GL.her_link_in(f"?rsvp={CODE}x", CODE, TOKEN) == f"?rsvp={CODE}x"


# ── A foreign token binds nothing ────────────────────────────────────────────
def test_a_token_for_another_events_guest_binds_no_row_here():
    db = T.PubDb(links={(TOKEN, "ev-other"): "g1"})
    row = T.reply(db, "Rosa Lane", TOKEN)
    assert row["guest_id"] is None


# ── "N have said yes" counts her once ────────────────────────────────────────
class CountConn:
    def __init__(self, table=True): self.table, self.sql = table, None
    async def fetchval(self, sql, *a):
        if "to_regclass('public.guest_links')" in sql:
            return "guest_links" if self.table else None
        self.sql = sql
        return 1


def test_her_replies_count_once_whatever_name_she_typed():
    c = CountConn()
    assert asyncio.run(GC.going_count(c, "ev-1", 0)) == 1
    # One person per guest row when her link named it, else per typed name.
    assert "coalesce('g:' || guest_id" in c.sql


def test_before_the_migration_the_count_keys_on_the_name_as_before():
    c = CountConn(table=False)
    asyncio.run(GC.going_count(c, "ev-1", 0))
    assert "guest_id" not in c.sql


# ── The host's alert names her as the host has her ───────────────────────────
def test_the_alert_names_her_as_the_host_has_her():
    tasks = []
    payload = R.RsvpSubmit(idempotency_key="k-1", name="Ro L.", rsvp="Yes", guest_token=TOKEN)
    T._with(T.PubDb(), lambda: R.public_rsvp(CODE, payload, T.REQ, SimpleNamespace(add_task=lambda *a, **k: tasks.append(a))))
    _fn, _event, kind, who, answer = tasks[0]
    assert (kind, who, answer) == ("rsvp", "Rosa Lane", "Yes")


def test_a_shared_link_alert_still_names_what_was_typed():
    tasks = []
    payload = R.RsvpSubmit(idempotency_key="k-1", name="Sam Ortiz", rsvp="No")
    T._with(T.PubDb(), lambda: R.public_rsvp(CODE, payload, T.REQ, SimpleNamespace(add_task=lambda *a, **k: tasks.append(a))))
    assert tasks[0][3] == "Sam Ortiz"

