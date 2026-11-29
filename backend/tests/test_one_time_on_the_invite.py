"""ONE TIME ON THE INVITE (signed-in real-delivery check, 11/28/2026, live 2732b601).

Owner ruling 11/23/2026 (cause 5): for a meal-centered event the time she types
is when dinner hits the table, and guests arrive before it by the playbook's lead
(event.startTimeMeans 'serve', event.arrivalLeadMin). The invite's note said
"2:00 PM (dinner at 3:00 PM)" while the email's When line and the guest page
said 3:00 PM, so a guest couldn't tell when to come. The server now reads the
same rule: the email says when to arrive and when it is served, and the guest
page receives the two fields its reader (lib/eventWhen.eventStartLabel) needs.
Fictional sample data only.
"""
from app.invite_email import compose_invite_email
from app.routers.rsvp import PUBLIC_EVENT_FIELDS

DINNER = {"name": "Thanksgiving at ours", "type": "Thanksgiving Hosting", "date": "2027-11-25",
          "startTime": "15:00", "startTimeSource": "host", "startTimeMeans": "serve", "arrivalLeadMin": 60,
          "venue": "Our place", "venueKind": "home", "venueAddress": "12 Elm St", "venueCity": "Springfield",
          "venueState": "VA", "rsvpCode": "Code123456789012", "host": "Vida Ramos"}


def test_the_email_says_when_to_arrive_and_when_dinner_is():
    _html, text = compose_invite_email(DINNER, "", None, "Vida Ramos", None)
    assert "· 2:00 PM, dinner at 3:00 PM" in text
    assert "· 3:00 PM\n" not in text


def test_an_arrival_time_is_said_as_typed():
    ev = {k: v for k, v in DINNER.items() if k not in ("startTimeMeans", "arrivalLeadMin")}
    _html, text = compose_invite_email(ev, "", None, "Vida Ramos", None)
    assert "· 3:00 PM" in text and "dinner at" not in text


def test_a_derived_hour_is_still_never_said():
    _html, text = compose_invite_email({**DINNER, "startTimeSource": "derived"}, "", None, "Vida Ramos", None)
    assert "2:00 PM" not in text and "3:00 PM" not in text


def test_the_guest_page_gets_what_its_time_reader_needs():
    assert "startTimeMeans" in PUBLIC_EVENT_FIELDS
    assert "arrivalLeadMin" in PUBLIC_EVENT_FIELDS
