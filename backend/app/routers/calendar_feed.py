"""The calendar subscription feed (owner, 11/16/2026: "need subscription
calendar").

The host subscribes their calendar app (Apple, Google, Outlook) to one private
link; the app re-reads it on its own schedule, so the plan's dates stay current
without the host doing anything.

NO DATE RULES LIVE HERE. The host's app computes the dated items with the same
code as its Calendar view (lib/planCalendar) and saves them in the plan as
`calendarFeed` (and the day-of times as `calendarDay`, while the feed is on).
This route only formats those lists as
iCalendar (RFC 5545), so the feed can never disagree with the app. Like the
family link, it shows the plan as last saved.

The long random `calendarCode` in the link is the only credential (exact
match, 24+ characters, the invite's rate limits); turning the feed off clears
it and the link stops working. It carries step names, vendor names and dates
only, never guests, money or notes.
"""
import json
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response

from ..outward import off_words
from ..db import get_pool
from .rsvp import _enforce, MAX_CODE

router = APIRouter(tags=["calendar"])

MIN_CALENDAR_CODE = 24
MAX_ITEMS = 400


def _esc(s) -> str:
    return (str(s or "").replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
            .replace("\r\n", "\\n").replace("\n", "\\n"))


def _fold(line: str) -> str:
    out, rest = [], line
    while len(rest.encode("utf-8")) > 74:
        cut = 74
        while len(rest[:cut].encode("utf-8")) > 74:
            cut -= 1
        out.append(rest[:cut])
        rest = " " + rest[cut:]
    out.append(rest)
    return "\r\n".join(out)


def _when(it: dict, d: date) -> list:
    """The event day at the start time the host set ("start": "HH:MM", with an
    optional run length in "minutes"), as a floating local time — the app only
    sends a start once the host has confirmed it. Anything else is all-day."""
    # The event, and her own dates (gap 17, 11/29/2026), carry a start; nothing else does.
    start = str(it.get("start") or "") if it.get("kind") in ("event", "own") else ""
    try:
        h, m = (int(x) for x in start.split(":")) if len(start) == 5 and start[2] == ":" else (None, None)
    except ValueError:
        h, m = None, None
    if h is None or not (0 <= h <= 23 and 0 <= m <= 59):
        return ["DTSTART;VALUE=DATE:" + d.strftime("%Y%m%d"),
                "DTEND;VALUE=DATE:" + (d + timedelta(days=1)).strftime("%Y%m%d")]
    begin = datetime(d.year, d.month, d.day, h, m)
    out = ["DTSTART:" + begin.strftime("%Y%m%dT%H%M%S")]
    mins = it.get("minutes")
    if isinstance(mins, int) and not isinstance(mins, bool) and 0 < mins <= 24 * 60 * 14:
        out.append("DTEND:" + (begin + timedelta(minutes=mins)).strftime("%Y%m%dT%H%M%S"))
    return out


def _alarm(it: dict) -> list:
    """9:00 AM on an all-day row the app marked to ring (owner, 11/29/2026,
    call 1). The app decides which rows ring and what they say
    (src/lib/planCalendar stepAlerts); a timed row and anything but text never ring."""
    text = it.get("alert")
    if not isinstance(text, str) or not text.strip() or _when_is_timed(it):
        return []
    return ["BEGIN:VALARM", "TRIGGER:PT9H", "ACTION:DISPLAY", "DESCRIPTION:" + _esc(text.strip()[:300]), "END:VALARM"]


def _when_is_timed(it: dict) -> bool:
    return any(l.startswith("DTSTART:") for l in _when(it, date(2000, 1, 1)))


def _day_row(data: dict, it: dict, name: str, stamp: str) -> list:
    """One of the day's timed moments (`calendarDay`, src/lib/planCalendar
    calendarDayItems): a start, and an alert `lead` minutes before it. No time,
    no row. The id has no date in it, so a moved day or time moves the entry."""
    try:
        d = date.fromisoformat(str(it.get("date"))[:10])
    except ValueError:
        return []
    label = str(it.get("label") or "").strip()[:300]
    when = _when({"kind": "own", "start": it.get("start")}, d)
    if not label or not when[0].startswith("DTSTART:"):
        return []
    lead = it.get("lead")
    lead = lead if isinstance(lead, int) and not isinstance(lead, bool) and 0 < lead <= 24 * 60 else 0
    return ["BEGIN:VEVENT",
            "UID:" + _esc(f"{data.get('id') or 'event'}-day-{str(it.get('id') or label)[:120]}@ngw-plan"),
            "DTSTAMP:" + stamp] + when + [
            "SUMMARY:" + _esc(label), "DESCRIPTION:" + _esc(f"From your plan for {name}."), "TRANSP:TRANSPARENT",
            "BEGIN:VALARM", "TRIGGER:" + (f"-PT{lead}M" if lead else "PT0M"), "ACTION:DISPLAY", "DESCRIPTION:" + _esc(label),
            "END:VALARM", "END:VEVENT"]


def feed_ics(data: dict, now: datetime | None = None) -> str:
    """The saved feed as an iCalendar document. PURE."""
    name = str(data.get("name") or "The event").strip()[:120]
    stamp = (now or datetime.now(timezone.utc)).strftime("%Y%m%dT%H%M%SZ")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//No Guesswork//Plan Feed//EN", "CALSCALE:GREGORIAN",
             "METHOD:PUBLISH",
             # X-WR-CALNAME is non-standard and apps disagree on unescaping it,
             # so the name drops , and ; instead of escaping them.
             "X-WR-CALNAME:" + " ".join(name.replace(",", " ").replace(";", " ").replace("\\", " ").split()) + " — plan",
             "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"]
    items = data.get("calendarFeed") if isinstance(data.get("calendarFeed"), list) else []
    off = off_words(data) is not None
    if off:   # reminders stop, except money owed or due back; the day says it is canceled
        items = [it for it in items if isinstance(it, dict) and it.get("kind") == "money"]
        day_off = str(data.get("date") or "")[:10]
        if day_off:
            items = [{"id": "called-off", "date": day_off, "kind": "event", "label": "Canceled: " + name}] + items
    for it in items[:MAX_ITEMS]:
        if not isinstance(it, dict):
            continue
        try:
            d = date.fromisoformat(str(it.get("date"))[:10])
        except ValueError:
            continue
        label = str(it.get("label") or "").strip()[:300]
        if not label:
            continue
        kind = it.get("kind")
        if kind == "sent":   # history (src/lib/planCalendar): stays in the app, never in her calendar
            continue
        # Only a checklist step and a vendor promise get a prefix; the calendar's
        # other rows (reply-by, money, suggested sends) are already worded.
        summary = ("To do: " + label) if kind == "task" else ("Vendor: " + label) if kind == "vendor" else label
        lines += ["BEGIN:VEVENT",
                  "UID:" + _esc(f"{data.get('id') or 'event'}-{str(it.get('id') or label)[:120]}@ngw-plan"),
                  "DTSTAMP:" + stamp] + _when(it, d) + [
                  "SUMMARY:" + _esc(summary),
                  "DESCRIPTION:" + _esc(f"From your plan for {name}."),
                  "TRANSP:TRANSPARENT"] + _alarm(it) + [
                  "END:VEVENT"]
    day = data.get("calendarDay") if isinstance(data.get("calendarDay"), list) and not off else []
    for it in day[:MAX_ITEMS]:
        if isinstance(it, dict):
            lines += _day_row(data, it, name, stamp)
    lines.append("END:VCALENDAR")
    return "\r\n".join(_fold(l) for l in lines) + "\r\n"


@router.get("/api/public/calendar/{code}.ics")
async def public_calendar_feed(code: str, request: Request):
    """The plan's dates for a calendar app. Opaque 404 for anything else."""
    code = (code or "")[:MAX_CODE]
    _enforce(request, code, per_code=False)
    if len(code) < MIN_CALENDAR_CODE:
        raise HTTPException(404, "not found")
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "select id, data from public.events where data->>'calendarCode' = $1 limit 1", code)
    if not row:
        raise HTTPException(404, "not found")
    data = row["data"] or {}
    if isinstance(data, str):
        try:
            data = json.loads(data)
        except ValueError:
            data = {}
    data = {**data, "id": row["id"]}
    return Response(feed_ics(data), media_type="text/calendar; charset=utf-8",
                    headers={"Cache-Control": "private, max-age=900"})
