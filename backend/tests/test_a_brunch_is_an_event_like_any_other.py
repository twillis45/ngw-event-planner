"""A BRUNCH IS AN EVENT LIKE ANY OTHER (owner, 12/12/2026).

Brunch became its own event type in the app (it was an alias of Dinner Party).
The server stores the event type as a free string inside the event's data: no
enum, check constraint or migration lists event types (checked 12/12/2026 across
backend/app, backend/migrations and supabase/migrations). So a Brunch must load,
reach its guest's invite page and its invite email exactly as a Dinner Party
does, with only the type itself different. Made-up places only.
"""
import asyncio
import json

from app.invite_email import compose_invite_email
from app.outward import is_placeholder_name, outward_gaps
from app.routers import rsvp as R

CODE = "Code123456789012"


def _event(type_):
    return {"id": "ev-brunch", "name": "Sunday at the Diaz house", "type": type_, "recordKind": "host_event",
            "date": "2027-05-09", "startTime": "11:00", "startTimeSource": "host", "timeOfDay": "morning",
            "venueKind": "home", "venueAddress": "42 Elm Ct", "venueCity": "Springfield", "venueState": "VA",
            "venueZip": "22150", "rsvpCode": CODE, "hostNames": "Rosa Diaz"}


def _public(data):
    """What the guest's invite page loads, read through the server's own resolver."""
    class Conn:
        async def fetchrow(self, sql, *a):
            return {"id": data["id"], "data": data, "host_photo": None}
    return asyncio.run(R._resolve_event(Conn(), CODE))[1]


def test_a_brunch_loads_for_its_guest_like_a_dinner_party():
    brunch, dinner = _public(_event("Brunch")), _public(_event("Dinner Party"))
    assert brunch["type"] == "Brunch"
    assert {k: v for k, v in brunch.items() if k != "type"} == {k: v for k, v in dinner.items() if k != "type"}
    # The data blob round-trips as JSON, which is how it is stored.
    assert json.loads(json.dumps(_event("Brunch")))["type"] == "Brunch"


def test_a_brunch_invite_email_is_the_dinner_party_one():
    b_html, b_text = compose_invite_email(_event("Brunch"), "", None, "Rosa Diaz", None)
    d_html, d_text = compose_invite_email(_event("Dinner Party"), "", None, "Rosa Diaz", None)
    assert b_text == d_text
    assert "Sunday at the Diaz house" in b_text and "42 Elm Ct" in b_text


def test_a_brunch_is_ready_to_send_and_its_bare_type_is_not_a_name():
    assert outward_gaps(_event("Brunch")) == []
    # The bare type is refused as a name, as it is for every type.
    assert is_placeholder_name({**_event("Brunch"), "name": "Brunch"})
    assert is_placeholder_name({**_event("Dinner Party"), "name": "Dinner Party"})
