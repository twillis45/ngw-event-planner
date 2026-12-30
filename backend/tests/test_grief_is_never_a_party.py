"""GRIEF IS NEVER A PARTY (owner, 12/30/2026: "Fix funerals first").

The server's mourning list is a copy of src/lib/griefWords.mjs. The app's test
(src/lib/__tests__/griefIsNeverAParty.test.js) holds the two texts equal; this
file runs the server's copy over the SAME sentences and reads the emails."""
import json
import pathlib

import pytest

from app.email_frame import HUE, SOMBRE_HUE, hue_for, is_solemn
from app.invite_email import compose_invite_email
from app.routers.rsvp import _reply_rules

ROOT = pathlib.Path(__file__).resolve().parents[2]
CASES = json.loads((ROOT / "src/lib/__tests__/fixtures/griefWords.fixture.json").read_text())
NOTE = "We’re gathering to remember Dad."


def invite(name):
    return compose_invite_email({"name": name, "type": None, "date": "2027-01-20", "rsvpCode": "r"}, NOTE, "Ana", "Sam Lee", None)


@pytest.mark.parametrize("name", CASES["grief"])
def test_a_mourning_day_is_quiet(name):
    assert is_solemn(None, name) and hue_for(None, name) == SOMBRE_HUE
    html, text = invite(name)
    assert "Please join us" in html and "Yes, I’ll be there" in html
    for loud in ("You’re invited", "I’m in", "party"):
        assert loud not in html and loud not in text


@pytest.mark.parametrize("name", CASES["notGrief"])
def test_any_other_day_is_not(name):
    assert not is_solemn(None, name) and hue_for(None, name) == HUE
    assert "You’re invited" in invite(name)[0]


def test_an_adults_only_mourning_day_is_not_called_a_party():
    class Reply:
        kids, plus_one, plus_one_meal, plus_one_needs, mailing_address = 2, "", "", "", ""
    said = lambda name: _reply_rules({"name": name, "kidsPolicy": "adults_only"}, Reply())["notices"][0]
    assert said("Dad’s Funeral").startswith("This gathering is adults only")
    assert said("Ana’s Birthday").startswith("This party is adults only")
