"""The Monday "This week" note to a host (owner, 11/29/2026, call 3: "yes,
opt-out", sent Monday morning Eastern from the 18th day before the event,
under the "Plan reminders" consent with its one-click stop).

app/host_reminders.py. The note lists what the app saved with the plan (its
open dated items, src/lib/planCalendar withCalendarFeed): what's late, then
what's due this week. The server derives nothing. A week with nothing in it
sends nothing. Once per event per week. Reuses the week-before test's fake
connection. Made-up names and addresses.
"""
import asyncio
import datetime as dt

from tests.test_week_before_reminder import Conn, Outbox, plan   # noqa: F401  (the same fake Postgres)
import app.host_reminders as hr

MONDAY = dt.date(2026, 11, 30)          # a Monday
EVENT_DAY = "2026-12-17"                # 17 days out


def items(*rows):
    return [{"id": f"i{n}", "date": d, "kind": k, "label": l} for n, (d, k, l) in enumerate(rows)]


FEED = items(
    ("2026-11-26", "task", "Decide: cooking or potluck"),      # late
    ("2026-11-30", "task", "Order the turkey"),                # today
    ("2026-12-03", "replies", "Replies due"),                  # this week
    ("2026-12-04", "money", "Deposit due · Sweet Crumb"),      # this week
    ("2026-12-09", "task", "Plan the oven schedule"),          # next week: not listed
    ("2026-12-17", "event", "Thanksgiving at ours"),           # the event: not a thing to do
)


def run(conn, out, today=MONDAY):
    return asyncio.run(hr.send_this_week(conn, today=today, send=out))


def test_monday_lists_late_then_this_week_from_the_saved_list():
    conn = Conn({"e1": (plan(name="Thanksgiving at ours", date=EVENT_DAY, calendarFeed=FEED), "a@x.test")})
    out = Outbox()
    counts = run(conn, out)
    assert counts["sent"] == 1
    m = out.mail[0]
    assert m["subject"] == "This week for Thanksgiving at ours: 4 things"
    t = m["text"]
    late_at = t.index("Late")                                                 # ("This week" is also the email's top label)
    assert late_at < t.index("Decide: cooking or potluck") < t.index("This week", late_at) < t.index("Order the turkey")
    for want in ("To do: Order the turkey", "Replies due", "Deposit due · Sweet Crumb", "Thu, Dec 3"):
        assert want in t, want
    assert "Plan the oven schedule" not in t and "Thanksgiving at ours ·" not in t
    assert "Stop plan reminders" in t and m["headers"]                       # the same one-click stop
    assert ("e1", "this_week:2026-11-30") in conn.sent


def test_only_on_mondays_and_only_inside_eighteen_days():
    far = plan(name="Far off", date="2026-12-31", calendarFeed=FEED)          # 31 days: too far
    conn = Conn({"e1": (plan(date=EVENT_DAY, calendarFeed=FEED), "a@x.test"), "e2": (far, "b@x.test")})
    out = Outbox()
    assert run(conn, out, today=MONDAY + dt.timedelta(days=1))["sent"] == 0  # a Tuesday
    assert run(conn, out)["sent"] == 1
    assert [m["to"] for m in out.mail] == ["a@x.test"]


def test_a_quiet_week_sends_nothing():
    quiet = items(("2026-12-09", "task", "Plan the oven schedule"))
    conn = Conn({"e1": (plan(date=EVENT_DAY, calendarFeed=quiet), "a@x.test")})
    out = Outbox()
    counts = run(conn, out)
    assert out.mail == [] and counts["quiet"] == 1
    assert ("e1", "this_week:2026-11-30") not in conn.sent                    # nothing claimed for a quiet week


def test_once_a_week_and_stopped_means_stopped():
    conn = Conn({"e1": (plan(date=EVENT_DAY, calendarFeed=FEED), "a@x.test"), "e2": (plan(date=EVENT_DAY, calendarFeed=FEED), "b@x.test")})
    conn.stops[("account/reminders", "b@x.test")] = {"token": "t-b", "stopped_at": "2026-11-01"}
    out = Outbox()
    run(conn, out)
    run(conn, out)
    assert [m["to"] for m in out.mail] == ["a@x.test"]


def test_a_long_week_shows_eight_and_counts_the_rest():
    many = items(*[("2026-12-01", "task", f"Step {n}") for n in range(11)])
    conn = Conn({"e1": (plan(date=EVENT_DAY, calendarFeed=many), "a@x.test")})
    out = Outbox()
    run(conn, out)
    t = out.mail[0]["text"]
    assert "Step 7" in t and "Step 8" not in t and "and 3 more in your plan" in t


def test_the_week_before_footer_tells_the_truth_about_monday_notes():
    _, _, text = hr.compose_week_before("Ana's 40th", dt.date(2026, 11, 26), "tok")
    assert "We send one reminder about a week before each event you plan" not in text
    assert "Monday" in text
