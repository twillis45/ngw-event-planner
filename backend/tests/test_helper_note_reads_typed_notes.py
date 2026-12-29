"""The helper note hears allergies typed in guest notes (audit 12/19, G9 follow-up).
Same rows as src/lib/__tests__/helperNoteReadsTypedNotes.test.js. Fictional data only."""
import json
import pathlib

import pytest

from app.routers import helper_link as hl

ROWS = json.loads((pathlib.Path(__file__).resolve().parents[2]
                   / "src/lib/__tests__/fixtures/helperNote.fixture.json").read_text())


@pytest.mark.parametrize("row", ROWS, ids=[r["id"] for r in ROWS])
def test_the_helper_note(row):
    assert hl.helper_allergy_note(row["event"]) == row["expect"]


@pytest.mark.parametrize("host,ask", [("Maya Lee", "ask Maya"), ("", "ask your host")])
def test_the_server_email_names_whom_to_ask(host, ask):
    data = {"guests": [{"name": "Guest", "rsvp": "Yes", "allergens": ["Mustard", "Peanut"]}]}
    helper = {"helperName": "Sam", "eventName": "Party", "hostName": host, "jobs": [{"label": "Salad", "kind": "food"}]}
    _, _, text = hl.compose_helper_email(data, helper, "https://example.com/h", "https://example.com/s")
    assert f"there’s another allergy too, {ask} what to leave out" in text
    only = {"guests": [{"name": "Guest", "rsvp": "Yes", "allergens": ["Mustard"]}]}
    assert f"a guest has a food allergy, {ask} what to leave out" in hl.compose_helper_email(
        only, helper, "https://example.com/h", "https://example.com/s")[2]
    need = {"guests": [], "dietCounts": {"Mustard": 1}}
    assert f"a guest has a food need, {ask} before you make it" in hl.compose_helper_email(
        need, helper, "https://example.com/h", "https://example.com/s")[2]
