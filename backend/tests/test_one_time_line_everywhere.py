"""ONE TIME LINE, EVERY SURFACE (real-delivery run 12/1/2026, live 0c3734ce).

A Thanksgiving made through "Start my event" at 3 PM went out with an invite
email whose card said "When: Saturday, December 19 · 3:00 PM" while the host's
note in the same email, and the guest page, said "2:00 PM (dinner at 3:00 PM)".
Creation had stamped the serve meaning; it stored the time as she said it,
"3:00 PM", and _when_parts read only "15:00", so it printed the raw string.
The 11/28 test (test_one_time_on_the_invite.py) used "15:00" alone.

app/outward.time_line is the server's copy of the app's one reader
(src/lib/eventWhen.eventTimeLine). Both are pinned to the same rows
(src/lib/__tests__/fixtures/outwardWhen.fixture.json), and the app's test pins
the first row to what creation builds for her sentence. Fictional data only.
"""
import sys
import types
import json
import pathlib

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest

from app import outward as O
from app.invite_email import _when_parts, compose_invite_email
import app.routers.helper_link as hl

FIXTURE = pathlib.Path(__file__).resolve().parents[2] / "src/lib/__tests__/fixtures/outwardWhen.fixture.json"
CASES = json.loads(FIXTURE.read_text())
CREATED = next(c["event"] for c in CASES if c["id"] == "created-thanksgiving-3pm")


@pytest.mark.parametrize("case", CASES, ids=[c["id"] for c in CASES])
def test_the_server_gives_the_apps_time_line(case):
    assert O.time_line(case["event"]) == case["expect"]


# ── the exact case, through the invite email ─────────────────────────────────
INVITE = {**CREATED, "name": "Thanksgiving at ours", "venue": "Our place", "venueKind": "home",
          "venueAddress": "12 Elm St", "venueCity": "Springfield", "venueState": "VA",
          "rsvpCode": "Code123456789012", "host": "Vida Ramos"}
NOTE = "Come for Thanksgiving!\nSaturday, December 19 · 2:00 PM (dinner at 3:00 PM)\nOur place"


def test_when_parts_reads_the_time_creation_stored():
    assert _when_parts(INVITE) == ("Saturday, December 19", "2:00 PM, dinner at 3:00 PM")


def test_the_card_and_the_note_say_the_same_two_times():
    html, text = compose_invite_email(INVITE, NOTE, "Sam", "Vida Ramos", None)
    assert "Saturday, December 19 · 2:00 PM, dinner at 3:00 PM" in text
    assert "· 3:00 PM\n" not in text and "· 3:00 PM<" not in html
    assert "2:00 PM, dinner at 3:00 PM" in html


def test_every_stored_form_of_a_typed_time_reaches_the_card():
    for stored in ("3:00 PM", "3:00pm", "15:00"):
        assert _when_parts({**INVITE, "startTime": stored})[1] == "2:00 PM, dinner at 3:00 PM", stored


# ── the helper ask says the same time the guests are told ────────────────────
HELPER_EVENT = {**INVITE,
                "guests": [{"id": "g1", "name": "Jordan Lee", "email": "jordan.helper@example.com"}],
                "timeline": [{"id": "t1", "task": "Set up chairs", "owner": "Jordan"}]}


def test_the_helper_page_gets_what_its_time_reader_needs():
    p = hl.build_helper_payload(HELPER_EVENT, "g1")
    assert p["startTimeMeans"] == "serve" and p["arrivalLeadMin"] == 60
    assert O.time_line(p) == "2:00 PM, dinner at 3:00 PM"


def test_the_helper_email_says_the_guests_time():
    helper = hl.build_helper_payload(HELPER_EVENT, "g1")
    _subject, html, text = hl.compose_helper_email(HELPER_EVENT, helper, "https://app.example.com/hostv2/?helper=CODE", None)
    for part in (html, text):
        assert "2:00 PM, dinner at 3:00 PM" in part
