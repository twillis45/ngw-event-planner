"""The second place of the day and the trip dinner's time reach the real guest page
(review S4, 12/31/2026): the invite reads both, so the public list must send both.
Fictional sample data only.
"""
from app.routers.rsvp import PUBLIC_EVENT_FIELDS, _NESTED_KEYS, _celebration, _narrow


def test_the_second_place_is_sent_as_label_and_name_only():
    assert "secondPlace" in PUBLIC_EVENT_FIELDS and "secondPlace" in _NESTED_KEYS
    got = _narrow("secondPlace", {"label": "Reception", "name": "Ruby Hall", "note": "gate code 1234"})
    assert got == {"label": "Reception", "name": "Ruby Hall"}
    assert _narrow("secondPlace", "Ruby Hall") is None
    assert _narrow("secondPlace", {}) is None


def test_the_dinner_time_is_sent_only_as_a_clock_time():
    assert _celebration({"night": "2027-03-06", "time": "19:00"}) == {"night": "2027-03-06", "time": "19:00"}
    assert "time" not in _celebration({"time": "call me at 555-0100"})
