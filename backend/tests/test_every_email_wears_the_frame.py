"""Every email the app sends wears the invite's frame (owner, 11/20/2026: "There
will be a branded envelope too" about the helper ask, then "And other comms").

The frame is backend/app/email_frame.py. Each email here must carry its mark
(the cream card), say who sent it, and keep the stop link it had. The helper
ask is now an email the app sends: these pin who may send it, what it says,
the shared daily cap, and the record the Messages view reads.
"""
import sys
import types
import json
import datetime as dt

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.email_frame as ef
import app.emailer as em
import app.guest_notices as gn
import app.host_alerts as ha
import app.host_reminders as hr
import app.host_email as he
from app.invite_email import compose_invite_email
import app.routers.communication as cm
import app.routers.cohosts as co
import app.routers.helper_link as hl

STOP = "https://api.example.test/api/public/email/stop/tok-aaaaaaaaaaaaaaaaaaaa"
EVENT = {"name": "Reyes Friendsgiving", "type": "Friendsgiving", "date": "2026-11-21", "startTime": "4:00 PM",
         "venue": "Vida's", "venueAddress": "271 Whitaker Rd", "rsvpCode": "rsvp-code-aaaaaaaaaaaa",
         "hostName": "Casey Rivera"}


def framed(html, theme="paper"):
    # PAPER: the linen grain image behind the card, like the invite's picture.
    # MATTE (the host's own emails): the app's flat charcoal card. Both declare
    # the light-only color scheme so a dark-mode mail app (Spark, Apple Mail)
    # does not repaint them (owner, 11/19/2026, on the reminder).
    mark = ef.MARK in html and ef.PAPER_IMAGE in html
    matte = ef.MATTE_MARK in html and ef.PAPER_IMAGE not in html
    return ((mark if theme == "paper" else matte)
            and 'name="color-scheme" content="light only"' in html)


# ── each email: the frame, the sender line, its stop link ────────────────────
def test_the_invite_wears_the_frame():
    html, text = compose_invite_email(EVENT, "", "Jordan", "Casey Rivera", STOP)
    assert framed(html) and "Sent by Casey Rivera with No Guesswork Events." in html
    assert STOP in html and STOP in text and "Stop emails about this event" in html


def test_the_hosts_message_wears_the_frame():
    html, text = cm.compose_message_email(EVENT, "Can you confirm 3 PM?\nThanks", "Rosa", "Casey Rivera", STOP)
    assert framed(html)
    for part in (html, text):
        assert "Sent by Casey Rivera with No Guesswork Events." in part
        assert STOP in part and "Stop emails about this event" in part
        assert "Reyes Friendsgiving" in part and "Hi Rosa," in part
    assert "Can you confirm 3 PM?<br>Thanks" in html


def test_the_reply_notice_and_the_announcement_wear_the_frame():
    for compose in (gn.compose_reply_notice, gn.compose_announcement):
        from_name, subject, html, headers, text = compose("Casey", "Reyes Friendsgiving", "Doors at 4.", "rsvp-1", "gtok-1")
        stop = gn.unsubscribe_url("gtok-1")
        assert framed(html) and "Sent by Casey with No Guesswork Events." in html
        assert stop in html and stop in text and "Stop these emails" in html
        assert headers == {"List-Unsubscribe": f"<{stop}>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"}
        assert from_name == "Casey via No Guesswork"


def test_the_cohost_invite_wears_the_frame():
    html, text = co.compose_cohost_invite("Reyes Friendsgiving", "sam.cohost@example.test", "Casey Rivera")
    assert framed(html, "matte") and "Sent by Casey Rivera with No Guesswork Events." in html
    assert "co-host" in html and "sam.cohost@example.test" in text


def test_the_approval_email_wears_the_frame(monkeypatch):
    sent = []
    async def fake(**k): sent.append(k); return {"id": "r1"}
    monkeypatch.setattr(em, "_send_via_resend", fake)
    monkeypatch.setattr(em, "is_email_configured", lambda: True)
    import asyncio
    r = asyncio.run(em.send_approval_email("client@example.test", "My <Friendsgiving>", "Menu & budget", "https://app.example.test/?event=e1"))
    assert r["ok"] and framed(sent[0]["html"]) and "Sent with No Guesswork Events." in sent[0]["html"]
    assert "&lt;Friendsgiving&gt;" in sent[0]["html"] and "<Friendsgiving>" not in sent[0]["html"]
    assert "https://app.example.test/?event=e1" in sent[0]["text"]


def test_host_emails_wear_the_frame_without_the_invitation():
    _s, html, text = ha.compose("rsvp", "Jordan", "Reyes Friendsgiving", "Yes")
    s2, html2, text2 = hr.compose_week_before("Reyes Friendsgiving", dt.date(2026, 11, 21), "tok-r")
    assert framed(html, "matte") and framed(html2, "matte")
    assert "Sent by No Guesswork Events." in html and "Sent by No Guesswork Events." in html2
    assert he.stop_url("tok-r") in html2 and "Stop plan reminders" in html2
    for h in (html, html2):
        assert "invited" not in h.lower() and "pick your answer" not in h.lower()


def test_a_solemn_event_gets_the_muted_hue():
    html, _t = cm.compose_message_email({**EVENT, "name": "Repast for Ana", "type": "Repast"}, "x", None, "Casey", None)
    assert ef.SOMBRE_HUE in html and ef.HUE not in html


# ── the helper ask, composed ──────────────────────────────────────────────────
HELPER_EVENT = {**EVENT, "guests": [{"id": "g1", "name": "Jordan Lee", "email": "jordan.helper@example.test",
                                     "allergens": ["Peanut"]}],
                "foodAdd": [{"id": "f1", "name": "The stuffing", "owner": "Jordan Lee"}],
                "timeline": [{"id": "t1", "task": "Set up chairs", "owner": "Jordan"}]}


@pytest.mark.parametrize("stored", ["4:00 PM", "16:00"])
def test_the_helper_email_reads_the_afternoon_either_way(stored):
    data = {**HELPER_EVENT, "startTime": stored}
    helper = hl.build_helper_payload(data, "g1")
    subject, html, text = hl.compose_helper_email(data, helper, "https://app.example.test/hostv2/?helper=CODE", STOP)
    for part in (html, text):
        assert "4:00 PM" in part and "4:00 AM" not in part and "16:00" not in part
        assert "Saturday" in part and "November 21" in part
        assert "Vida" in part and "271 Whitaker Rd" in part
    assert subject == "Your job for Reyes Friendsgiving"
    # The jobs, each on its own line; the allergy note names the allergen, never the guest.
    assert "• The stuffing — keep it nut-free, a guest is allergic\n• Set up chairs" in text
    assert "• The stuffing — keep it nut-free, a guest is allergic<br>• Set up chairs" in html
    # Both answers open the helper's own page, "I can't" on that answer (audit 2,
    # lane E P2-4); the frame, the sender, the stop link.
    assert html.count('href="https://app.example.test/hostv2/?helper=CODE"') == 1
    assert html.count('href="https://app.example.test/hostv2/?helper=CODE&amp;answer=declined"') == 1
    assert "I can do it" in html and "I can’t" in html
    assert framed(html) and "Sent by Casey Rivera with No Guesswork Events." in html
    assert STOP in html and STOP in text


def test_a_derived_hour_is_never_stated():
    data = {**HELPER_EVENT, "startTime": "16:00", "startTimeSource": "derived"}
    _s, html, text = hl.compose_helper_email(data, hl.build_helper_payload(data, "g1"), "https://x.test/?helper=C", None)
    assert "4:00" not in html and "4:00" not in text


# ── the helper ask, sent: auth, cap, record ──────────────────────────────────
STUDIO_MEMBER, COHOST, STRANGER = "u-host", "u-cohost", "u-stranger"


class DB:
    def __init__(self):
        self.event = json.loads(json.dumps(HELPER_EVENT))
        self.event["vendors"] = [{"name": "Rosa", "email": "rosa.caterer@example.test"}]
        self.msgs = []      # [{"id", "metadata"}]
        self.links = {}
        self.stops = {}
        self.prior = 0      # sends earlier today, before this test's own
        self.cohost_can_message = True   # 041: whether the host lets the co-host message guests


class Conn:
    def __init__(self, db): self.db = db
    def _sent_today(self):
        own = sum(1 for m in self.db.msgs
                  if "delivery" in m["metadata"] and m["metadata"]["delivery"].get("intent") != "cohost_invite")
        return self.db.prior + own
    async def fetchrow(self, q, *a):
        q = " ".join(q.split())
        if q.startswith("select studio_id from public.events where id=$1"):
            return {"studio_id": "studio-1"}
        if q.startswith("select id, data from public.events") or q.startswith("select data from public.events"):
            return {"id": a[0], "data": json.dumps(self.db.event)}
        if q.startswith("select * from event_channels"):
            return {"id": "ch1"}
        if q.startswith("select can_message from public.event_cohosts"):
            return {"can_message": self.db.cohost_can_message} if a[1] == COHOST else None
        if q.startswith("select token, stopped_at from public.email_stops"):
            return self.db.stops.get(a[1])
        if q.startswith("insert into public.email_stops"):
            self.db.stops[a[1]] = {"token": "tok-" + a[1].split("@")[0], "stopped_at": None}
            return self.db.stops[a[1]]
        if q.startswith("insert into event_messages"):
            meta = json.loads(a[-1]) if isinstance(a[-1], str) else {}
            m = {"id": len(self.db.msgs) + 1, "metadata": meta}
            self.db.msgs.append(m)
            return {"id": m["id"], "metadata": json.dumps(meta)}
        if q.startswith("update event_messages"):
            m = next(x for x in self.db.msgs if x["id"] == a[0])
            m["metadata"]["delivery"] = json.loads(a[1])
            return {"id": a[0], "metadata": json.dumps(m["metadata"])}
        raise AssertionError(q)
    async def fetchval(self, q, *a):
        q = " ".join(q.split())
        if q.startswith("select 1 from studio_members"):
            return 1 if a[1] == STUDIO_MEMBER else None
        if "to_regclass('public.event_cohosts')" in q or "information_schema.columns" in q:
            return True
        if q.startswith("select 1 from public.event_cohosts"):
            return 1 if a[1] == COHOST else None
        if "to_regclass('public.email_stops')" in q:
            return "public.email_stops"
        if "count(*) from event_messages" in q:
            return self._sent_today()
        if q.startswith("select code from public.helper_links"):
            return self.db.links.get(a[1])
        if q.startswith("insert into public.helper_links"):
            self.db.links[a[2]] = a[0]
            return a[0]
        raise AssertionError(q)
    async def execute(self, q, *a):
        q = " ".join(q.split())
        if q.startswith("update event_messages"):
            m = next(x for x in self.db.msgs if x["id"] == a[0])
            m["metadata"]["delivery"] = json.loads(a[1])
            return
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
    db = DB(); who = {"id": STUDIO_MEMBER}; sent = []
    async def gp(): return Pool(Conn(db))
    async def planner(*a, **k): return {"id": who["id"], "email": "someone@example.test", "via": "supabase"}
    async def send(**k):
        sent.append(k)
        return {"ok": True, "resend_id": f"re_{len(sent)}", "provider": "resend"}
    async def access(conn, event_id, principal, claim=True, message=False): return None
    for mod in (hl, cm):
        monkeypatch.setattr(mod, "get_pool", gp)
        monkeypatch.setattr(mod, "require_planner", planner)
        monkeypatch.setattr(mod, "send_thread_email", send)
    monkeypatch.setattr(cm, "_assert_event_access", access)
    monkeypatch.setattr(hl, "APP_BASE_URL", "https://app.example.test")
    app = FastAPI(); app.include_router(hl.router); app.include_router(cm.router)
    return types.SimpleNamespace(db=db, who=who, sent=sent, c=TestClient(app))


def ask(env, name="Jordan Lee"):
    return env.c.post("/api/events/ev1/helper-links/email", json={"helper_name": name})


def test_the_studio_sends_it_and_it_is_recorded(env):
    r = ask(env)
    assert r.status_code == 200 and r.json()["ok"] is True and r.json()["status"] == "accepted"
    (m,) = env.sent
    assert m["to"] == "jordan.helper@example.test" and m["sender_name"] == "Casey Rivera via No Guesswork"
    assert framed(m["body_html"]) and "4:00 PM" in m["body_text"]
    assert "https://app.example.test/hostv2/?helper=" in m["body_html"]
    stop = cm.email_stop_url("tok-jordan.helper")
    assert stop in m["body_html"] and m["headers"]["List-Unsubscribe"] == f"<{stop}>"
    (row,) = env.db.msgs
    d = row["metadata"]["delivery"]
    assert d["kind"] == "helper" and d["status"] == "accepted" and d["resend_id"] == "re_1"
    assert d["recipient_email"] == "jordan.helper@example.test" and d["subject"] == "Your job for Reyes Friendsgiving"


def test_a_claimed_cohost_may_send(env):
    env.who["id"] = COHOST
    assert ask(env).status_code == 200 and len(env.sent) == 1


def test_a_cohost_the_host_barred_cannot_email_a_helper(env):
    env.who["id"] = COHOST
    env.db.cohost_can_message = False
    r = ask(env)
    assert r.status_code == 403 and "keeps messaging guests" in r.json()["detail"]
    assert env.sent == [] and env.db.msgs == [] and env.db.links == {}


def test_a_stranger_is_refused_and_nothing_is_sent_or_written(env):
    env.who["id"] = STRANGER
    r = ask(env)
    assert r.status_code == 403
    assert env.sent == [] and env.db.msgs == [] and env.db.links == {}


def test_a_failed_send_is_recorded_as_failed_and_never_accepted(env, monkeypatch):
    async def refuse(**k): return {"ok": False, "error": "422 validation_error", "provider": "resend"}
    monkeypatch.setattr(hl, "send_thread_email", refuse)
    r = ask(env)
    assert r.status_code == 200 and r.json() == {"ok": False, "status": "failed", "message_id": "1"}
    assert env.db.msgs[0]["metadata"]["delivery"]["status"] == "failed"


def test_no_email_saved_for_the_helper_sends_nothing(env):
    env.db.event["guests"][0]["email"] = ""
    r = ask(env)
    assert r.status_code == 422 and env.sent == [] and env.db.msgs == []


def test_a_stopped_address_is_not_emailed(env):
    env.db.stops["jordan.helper@example.test"] = {"token": "t", "stopped_at": "2026-11-20"}
    assert ask(env).status_code == 410 and env.sent == []


def test_the_cap_is_shared_with_the_message_route(env):
    env.db.prior = cm.EMAIL_SENDS_PER_EVENT_PER_DAY - 1
    assert ask(env).status_code == 200                      # the event's 40th email today
    r = env.c.post("/api/events/ev1/communication/channels/CLIENT/messages", json={
        "body": "See you at 3", "deliver_email": True, "recipient_email": "rosa.caterer@example.test"})
    assert r.status_code == 429                             # the helper email spent the message route's cap
    env.db.prior = cm.EMAIL_SENDS_PER_EVENT_PER_DAY
    env.sent.clear()
    assert ask(env).status_code == 429 and env.sent == []   # and the message route's sends spend the helper's


# ── the helper email carries the words the host READ (owner, 12/18/2026) ─────
# One helper message, one composer: the app's comms sheet writes it, the host
# reads and edits it, and the client sends exactly those words. The server frames
# them (card, "I can do it" / "I can't", stop link) and checks them; it does not
# write its own.
REVIEWED_SUBJECT = "Quick confirm for Reyes Friendsgiving"
REVIEWED_BODY = ("Hi Jordan — you’re helping out on Saturday, November 21 at 4:00 PM, at Vida's, 271 Whitaker Rd.\n\n"
                 "You’re on for:\n  • The stuffing — keep it nut-free, a guest is allergic\n  • Unlock the hall — 3:00 PM\n\n"
                 "Can you do it? Tap “I can do it” or “I can’t” here: https://app.example.test/hostv2/?helper=LINKCODE\n\n"
                 "Thanks so much for helping out!\n\n— Casey Rivera")


def ask_with(env, body=REVIEWED_BODY, subject=REVIEWED_SUBJECT, name="Jordan Lee", **more):
    payload = {"helper_name": name, **({"body": body} if body is not None else {}),
               **({"subject": subject} if subject is not None else {}), **more}
    return env.c.post("/api/events/ev1/helper-links/email", json=payload)


def test_the_reviewed_words_go_out_as_written_inside_the_frame(env):
    r = ask_with(env)
    assert r.status_code == 200 and r.json()["status"] == "accepted"
    (m,) = env.sent
    assert m["subject"] == REVIEWED_SUBJECT
    # the host's own lines, word for word, in both parts: nothing re-composed
    for line in ("Hi Jordan — you’re helping out on Saturday, November 21 at 4:00 PM, at Vida&#x27;s, 271 Whitaker Rd.",
                 "• Unlock the hall — 3:00 PM"):
        assert line in m["body_html"] or line.replace("&#x27;", "'") in m["body_text"]
    assert "• The stuffing — keep it nut-free, a guest is allergic" in m["body_text"]
    assert "Unlock the hall — 3:00 PM" in m["body_text"] and "Thanks so much for helping out!" in m["body_text"]
    # the server did NOT write its own list of jobs
    assert "You’ve got:" not in m["body_text"] and "Set up chairs" not in m["body_text"]
    # the message's own greeting is the only greeting
    assert m["body_html"].count("Hi Jordan") == 1
    # the frame still adds the card, both confirm buttons, the sender and the stop link
    assert framed(m["body_html"]) and "Sent by Casey Rivera with No Guesswork Events." in m["body_html"]
    code = env.db.links["g1"]
    assert m["body_html"].count(f'href="https://app.example.test/hostv2/?helper={code}"') == 1
    assert m["body_html"].count(f'href="https://app.example.test/hostv2/?helper={code}&amp;answer=declined"') == 1
    assert "I can do it" in m["body_html"] and "I can’t" in m["body_html"]
    assert cm.email_stop_url("tok-jordan.helper") in m["body_html"]
    # the bare link line is not repeated beside the buttons
    assert "LINKCODE" not in m["body_html"] and "LINKCODE" not in m["body_text"]
    # the record the Messages view reads carries the reviewed subject and the reviewed words
    (row,) = env.db.msgs
    assert row["metadata"]["delivery"]["subject"] == REVIEWED_SUBJECT and row["metadata"]["delivery"]["status"] == "accepted"


def test_only_the_helper_page_link_line_is_dropped_other_links_are_the_hosts_own_words(env):
    env.db.links["g1"] = "mintedcode1234567890"
    body = ("Hi Jordan,\nParking map: https://example.test/parking\n"
            "Tap here: https://app.example.test/hostv2/?helper=mintedcode1234567890\nSee you there.")
    assert ask_with(env, body=body).status_code == 200
    (m,) = env.sent
    assert "https://example.test/parking" in m["body_text"] and "See you there." in m["body_text"]
    assert "?helper=mintedcode1234567890" in m["body_html"]            # the buttons
    assert "Tap here" not in m["body_text"]


def test_no_reviewed_words_is_the_server_composed_fallback(env):
    # kept as the fallback ONLY when no body is sent; the app no longer sends without one
    for body in (None, "", "   \n "):
        env.sent.clear(); env.db.msgs.clear()
        assert ask_with(env, body=body, subject="ignored without a body").status_code == 200
        (m,) = env.sent
        assert m["subject"] == "Your job for Reyes Friendsgiving" and "You’ve got:" in m["body_text"]


@pytest.mark.parametrize("body", [
    "Hi Jordan <b>bold</b>", "<script>alert(1)</script>", "<!-- x -->", "a </p> b", "bell \x07 char", "nul \x00 byte",
])
def test_markup_and_control_characters_are_refused_and_nothing_is_sent(env, body):
    r = ask_with(env, body=body)
    assert r.status_code == 422 and env.sent == [] and env.db.msgs == []


def test_a_smaller_than_sign_in_plain_words_is_plain_text(env):
    assert ask_with(env, body="Hi Jordan — bring 2 < 3 dishes, thanks <3").status_code == 200
    assert "2 &lt; 3 dishes" in env.sent[0]["body_html"]       # escaped, never markup


@pytest.mark.parametrize("subject", ["Two\nlines", "Bad\rsubject", "<b>x</b>", "ctl\x07"])
def test_a_subject_is_one_line_of_plain_text(env, subject):
    r = ask_with(env, subject=subject)
    assert r.status_code == 422 and env.sent == []


def test_the_lengths_are_capped(env):
    assert ask_with(env, body="x" * 4001).status_code == 422
    assert ask_with(env, subject="s" * 201).status_code == 422
    assert ask_with(env, body="x" * 4000, subject="s" * 200).status_code == 200


def test_a_body_that_is_only_the_link_line_has_no_words_to_send(env):
    env.db.links["g1"] = "onlylinkcode123456789"
    r = ask_with(env, body="https://app.example.test/hostv2/?helper=onlylinkcode123456789")
    assert r.status_code == 422 and env.sent == []


def test_a_blank_subject_falls_back_to_the_events_own(env):
    assert ask_with(env, subject="  ").status_code == 200
    assert env.sent[0]["subject"] == "Your job for Reyes Friendsgiving"


def test_reviewed_words_do_not_skip_the_rules(env):
    # a stranger, an unsaved address, a stopped address and the daily cap all still refuse
    env.who["id"] = STRANGER
    assert ask_with(env).status_code == 403
    env.who["id"] = STUDIO_MEMBER
    env.db.event["guests"][0]["email"] = ""
    assert ask_with(env).status_code == 422
    env.db.event["guests"][0]["email"] = "jordan.helper@example.test"
    env.db.stops["jordan.helper@example.test"] = {"token": "t", "stopped_at": "2026-11-20"}
    assert ask_with(env).status_code == 410
    env.db.stops.clear()
    env.db.prior = cm.EMAIL_SENDS_PER_EVENT_PER_DAY
    assert ask_with(env).status_code == 429
    assert env.sent == [] and env.db.msgs == []


def test_reviewed_words_still_pass_the_outward_refusal(env):
    env.db.event["name"] = ""            # no name: nothing goes out with a placeholder, whatever the host wrote
    r = ask_with(env)
    assert r.status_code == 422 and "Nothing was sent." in r.json()["detail"] and env.sent == []


def test_a_failed_send_of_reviewed_words_is_recorded_as_failed(env, monkeypatch):
    async def refuse(**k): return {"ok": False, "error": "422 validation_error", "provider": "resend"}
    monkeypatch.setattr(hl, "send_thread_email", refuse)
    r = ask_with(env)
    assert r.status_code == 200 and r.json()["status"] == "failed"
    assert env.db.msgs[0]["metadata"]["delivery"]["status"] == "failed"


def test_a_draft_that_greets_is_not_greeted_twice():
    html, text = cm.compose_message_email(EVENT, "Hi Rosa,\n\nSee you at 3.", "Rosa", "Casey", None)
    assert html.count("Hi Rosa,") == 1 and text.count("Hi Rosa,") == 1


# ── two guests with one name: the email goes to the one the host picked (owner, 12/19/2026) ──
def _sams(env, s2_email="sam2@example.test"):
    ev = env.db.event
    ev["guests"] = [{"id": "s1", "name": "Sam Ortiz", "email": "sam1@example.test"},
                    {"id": "s2", "name": "Sam Ortiz", **({"email": s2_email} if s2_email else {})},
                    {"id": "p1", "name": "Priya Nair", "email": "priya@example.test"}]
    ev["timeline"] = [{"id": "t1", "task": "Bring chairs", "owner": "Sam Ortiz", "guestId": "s1"},
                      {"id": "t2", "task": "Pour coffee", "owner": "Sam Ortiz", "guestId": "s2"}]
    ev["foodAdd"] = []; ev["ros"] = []; ev["vendors"] = []


def test_the_second_sams_email_goes_to_the_second_sam(env):
    _sams(env)
    r = ask_with(env, name="Sam Ortiz", helper_id="s2", body=None, subject=None)
    assert r.status_code == 200, r.text
    (m,) = env.sent
    assert m["to"] == "sam2@example.test" and "Pour coffee" in m["body_text"] and "Bring chairs" not in m["body_text"]


def test_no_address_for_the_picked_sam_is_a_422_and_sends_nothing(env):
    _sams(env, s2_email=None)
    r = ask_with(env, name="Sam Ortiz", helper_id="s2", body=None, subject=None)
    assert r.status_code == 422 and env.sent == []


def test_a_helper_id_that_is_not_a_helper_here_is_refused_not_guessed(env):
    _sams(env)
    for bad in ("not-on-this-event", "p1"):      # another event's guest; a guest here with no job
        r = ask_with(env, name="Sam Ortiz", helper_id=bad, body=None, subject=None)
        assert r.status_code == 404 and env.sent == [], bad


def test_a_name_two_guests_share_is_a_409_without_an_id(env):
    _sams(env)
    r = ask_with(env, name="Sam Ortiz", body=None, subject=None)
    assert r.status_code == 409 and "pick the one you mean" in r.json()["detail"] and env.sent == []
