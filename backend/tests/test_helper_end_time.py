"""The helper page reads the end time she gave (owner-approved wording 1/1/2027,
audit batch 4), so the helper payload carries it."""
from app.routers.helper_link import build_helper_payload
from tests.test_helper_link import EVENT


def test_the_helper_payload_carries_her_end_time():
    assert build_helper_payload({**EVENT, "endTime": "19:00"}, "g1")["endTime"] == "19:00"


def test_no_end_time_no_key():
    assert "endTime" not in build_helper_payload(dict(EVENT), "g1")
