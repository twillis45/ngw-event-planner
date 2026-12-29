"""EVERY ALLERGY REACHES THE CATERER (audit 12/19, G9 follow-up): unlisted ones,
celiac, and the host's own ticks. Same rows as the app's test
(src/lib/__tests__/briefAllergies.test.js). Fictional data only."""
import json
import pathlib

import pytest

from app.routers import vendor_brief as vb

ROWS = json.loads((pathlib.Path(__file__).resolve().parents[2]
                   / "src/lib/__tests__/fixtures/briefAllergies.fixture.json").read_text())


@pytest.mark.parametrize("row", ROWS, ids=[r["id"] for r in ROWS])
def test_the_brief_carries_every_allergy(row):
    dc = vb.build_vendor_brief_payload({"id": "v1"}, "e1", row["event"])["dietCounts"]
    assert {k: n for k, n in dc.items() if ": " in k} == row["expect"]
