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
