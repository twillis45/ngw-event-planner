"""G8 — tell the host when someone answers (11/16/2026).

Before this, a guest's reply, a guest's question and a vendor's confirm-back
showed only when the host next opened the plan. Now the event's host gets one
short email.

RULES
  · AT MOST ONE EMAIL PER EVENT PER HOUR. The throttle is in this process's
    memory, like the public routes' rate limiters: a restart can cost at most
    one extra email.
  · EVERY REPLY REACHES HER (owner decisions, 12/1/2026). An answer the hour
    holds back is KEPT (_held), and the next alert names every one held since
    the last ("Ada Pine replied Yes · Bo Reed replied No"). When no later answer
    comes to carry them, ONE catch-up alert goes out the moment the window ends
    (_flush_later), so the cap still holds and nothing waits forever. One person
    who answers twice is listed once, with her latest answer.
    HELD LINES SURVIVE A RESTART (owner decision 12/1/2026): they live in
    public.held_host_alerts (migration 037). The alert that sends them deletes
    them in the statement that reads them, so of two processes (a deploy's old
    and new instance) only one sends a line. At start, resume_held() re-arms
    each event's catch-up. The last send is NOT stored, so the window is taken
    from the first held line: the last send came before it, so first held +
    window is never early and the cap holds.
    LIMIT, PLAINLY: until 037 is applied the held lines are in this process's
    memory only (logged once: "migration 037 ... is missing"), and a restart
    inside a window loses them, as before. The answers themselves are always
    saved (rsvp_submissions, the question threads, the vendor brief) and shown
    in the app. The window itself (_last_sent) stays in memory: a restart can
    cost at most one extra alert, as it always could.
  · THE HOST CAN TURN IT OFF per event (`hostAlerts: false` in the event's own
    data, written by the guests sheet's switch).
  · WHAT THE EMAIL SAYS is who answered and what kind of answer — never the
    answer's body (no notes, diets, phone numbers or question text). The host
    reads those in the app, behind sign-in.
  · WHO GETS IT: the owner of the event's studio, from auth.users. An event
    with no synced row has no host to find, and nothing is sent.
  · FAIL-SOFT. Called as a background task after the guest's request has
    returned; any failure is logged without the address and dropped.
  · DEVICE NOTIFICATIONS (owner decision "B", 11/20/2026) go out from HERE,
    beside the email, under every rule above: the same hour (one claim covers
    both), the same off switch, the same host, the same "who and what kind,
    never the words". web_push only delivers; this function decides. A host
    with no device turned on gets the email alone, and with email unset on the
    server, the push alone.
"""
import asyncio
import logging
import time
from datetime import date as date_cls, datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from urllib.parse import quote

from .config import APP_BASE_URL
from .db import get_pool
from .email_frame import frame, hue_for, paragraphs_html
from .email_pictures import with_picture
from .emailer import _send_via_resend, failure_reason, is_email_configured
from . import web_push
from .going_count import going_count, roster_yes

log = logging.getLogger("ngw.host_alerts")

WINDOW_SECONDS = 3600
# On the event day there is no hourly limit (owner, 11/27/2026); replies are
# held to one per quarter hour so a burst of them is one alert, not a dozen.
DAY_WINDOW_SECONDS = 900
FALLBACK_TZ = "America/New_York"   # host_reminders' zone, when her phone's is unknown
_last_sent: dict[str, float] = {}
# Answers the window held back, per event: [(key, line)], one entry per person
# and kind, in the order they first arrived (a later answer replaces the line).
_held: dict[str, list[tuple[str, str]]] = {}
# The one catch-up per event that sends held answers when the window ends.
_flush_tasks: dict[str, "asyncio.Task"] = {}
MAX_LINES = 12   # past this the alert says how many more are in the app


def _mono() -> float:
    return time.monotonic()


async def _sleep(seconds: float) -> None:
    await asyncio.sleep(seconds)


def _reset() -> None:
    """Forget every window, held answer and pending catch-up (tests)."""
    global _table_ok
    _last_sent.clear()
    _held.clear()
    _table_ok = False
    for t in _flush_tasks.values():
        if not t.done():
            t.cancel()
    _flush_tasks.clear()


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def event_day(date: str | None, end_date: str | None, tz: str | None, now: datetime | None = None) -> bool:
    """True when `now`, in the host's zone, falls on the event's day (or any day
    of a trip, `date` to `endDate`). PURE. Her phone's zone, saved with the
    device; Eastern when unknown or unreadable. A date that is not YYYY-MM-DD is
    no day at all."""
    try:
        zone = ZoneInfo(tz) if tz else ZoneInfo(FALLBACK_TZ)
    except (ZoneInfoNotFoundError, ValueError):
        zone = ZoneInfo(FALLBACK_TZ)
    today = (now or _now_utc()).astimezone(zone).date()
    try:
        first = date_cls.fromisoformat(str(date or "")[:10])
    except ValueError:
        return False
    try:
        last = date_cls.fromisoformat(str(end_date or "")[:10]) if end_date else first
    except ValueError:
        last = first
    return first <= today <= max(first, last)


async def _host_tz(conn, user_id: str) -> str | None:
    """The zone of the host's most recently used device (migration 035), or None."""
    try:
        return await conn.fetchval(
            "select tz from public.push_subscriptions where user_id = $1::uuid and tz is not null "
            "order by coalesce(last_ok_at, created_at) desc limit 1", user_id)
    except Exception:  # noqa: BLE001 — before 033/035: Eastern
        return None


def _claim(event_id: str, now: float | None = None, window: int = WINDOW_SECONDS) -> bool:
    """True when this event has not had an alert within `window` seconds (and
    records one): an hour off the event day, a quarter hour on it."""
    now = _mono() if now is None else now
    last = _last_sent.get(event_id)
    if last is not None and now - last < window:
        return False
    _last_sent[event_id] = now
    return True


def _one_line(s: str, n: int = 80) -> str:
    return " ".join(str(s or "").split())[:n]


def _what(kind: str, who: str, answer: str | None) -> str:
    """Who answered and what kind of answer, for the email and the push alike.
    An RSVP answer is shown only when it is one of the three fixed choices, so
    no free text can ride in on it."""
    who = _one_line(who) or "Someone"
    if kind == "rsvp":
        return f"{who} replied {answer}" if answer in ("Yes", "No", "Maybe") else f"{who} replied"
    if kind == "question":
        return f"{who} asked you a question"
    if kind == "vendor":
        return f"{who} answered your vendor brief"
    raise ValueError(kind)


def _who_key(who) -> str:
    return _one_line(who).lower()


def _mem_hold(event_id: str, kind: str, who_key: str, line: str) -> None:
    """In memory: one line per person and kind; a later answer from her
    replaces the earlier one, in its first place."""
    key = kind + ":" + who_key
    lines = _held.setdefault(event_id, [])
    for i, (k, _l) in enumerate(lines):
        if k == key:
            lines[i] = (key, line)
            return
    lines.append((key, line))


# ── WHERE HELD LINES LIVE (owner decision 12/1/2026: "add the table now") ────
# public.held_host_alerts (migration 037) when it exists, so a restart or a
# deploy inside a window loses nothing; this process's memory until then, as
# before 037. The table is read and emptied in ONE statement (delete ...
# returning), so of two processes (a deploy's old and new instance) only the
# one that took the rows sends them.
HOLD_SQL = ("insert into public.held_host_alerts (event_id, kind, who_key, line) values ($1, $2, $3, $4) "
            "on conflict (event_id, kind, who_key) do update set line = excluded.line")
TAKE_SQL = "delete from public.held_host_alerts where event_id = $1 returning kind, who_key, line, held_at"
HAS_SQL = "select exists (select 1 from public.held_host_alerts where event_id = $1)"
DROP_SQL = "delete from public.held_host_alerts where event_id = $1"
SWEEP_SQL = ("select event_id, extract(epoch from now() - min(held_at)) as age "
             "from public.held_host_alerts group by event_id")
_table_ok = False
_warned = False


async def _table(conn) -> bool:
    global _table_ok
    if _table_ok:
        return True
    try:
        _table_ok = (await conn.fetchval("select to_regclass('public.held_host_alerts') is not null")) is True
    except Exception:  # noqa: BLE001 — no table, no database: memory, as before 037
        _table_ok = False
    global _warned
    if not _table_ok and not _warned:
        _warned = True
        log.warning("host alerts: migration 037 (held_host_alerts) is missing; held replies are kept in memory")
    return _table_ok


async def _store_hold(conn, event_id: str, kind: str, who_key: str, line: str) -> None:
    if await _table(conn):
        await conn.execute(HOLD_SQL, event_id, kind, who_key, line[:200])
    else:
        _mem_hold(event_id, kind, who_key, line)


async def _store_take(conn, event_id: str) -> list[tuple[str, str]]:
    """Every line held for this event, oldest first, removed as it is read."""
    if await _table(conn):
        rows = await conn.fetch(TAKE_SQL, event_id)
        rows = sorted(rows or [], key=lambda r: r["held_at"])
        return [(r["kind"] + ":" + r["who_key"], r["line"]) for r in rows]
    return _held.pop(event_id, [])


async def _store_has(conn, event_id: str) -> bool:
    if await _table(conn):
        return bool(await conn.fetchval(HAS_SQL, event_id))
    return bool(_held.get(event_id))


async def _store_drop(conn, event_id: str) -> None:
    if await _table(conn):
        await conn.execute(DROP_SQL, event_id)
    _held.pop(event_id, None)


def _merge(held: list[tuple[str, str]], key: str | None, line: str | None) -> list[str]:
    """The lines one alert names: the held ones, then this one (which replaces
    a held line from the same person)."""
    out = [(k, l) for k, l in held if k != key]
    if line:
        out.append((key, line))
    return [l for _k, l in out]


def _summary(lines: list[str]) -> str:
    """One line for a subject or a device title."""
    if len(lines) == 1:
        return lines[0]
    joined = " · ".join(lines)
    return joined if len(lines) == 2 and len(joined) <= 80 else f"{len(lines)} replies"


def push_payload(kind: str, who: str, event_name: str, answer: str | None = None, event_id: str = "",
                 going: int | None = None, lines: list[str] | None = None) -> dict:
    """The device notification for one alert. Pure. Exactly three fields, all
    fixed wording plus who answered and the event's name; never an answer's
    body. The service worker opens the app itself, so no address rides here.
    A reply also says how many have said yes (owner, 11/27/2026: "include the
    count"): a number, never a name."""
    body = _one_line(event_name) or "Your event"
    if going is not None and (kind == "rsvp" or lines):
        body += f" · {int(going)} said yes"
    return {"title": _summary(lines) if lines else _what(kind, who, answer),
            "body": body,
            # One notification per event on the device: a later one replaces it.
            "tag": "ngw-alert-" + _one_line(event_id, 64)}


def open_url(event_id: str = "") -> str:
    """The app, opened on this event (the app checks it is the host's own).
    PURE. Without an id, the app as before."""
    base = f"{APP_BASE_URL.rstrip('/')}/hostv2/"
    eid = _one_line(event_id, 64)
    return f"{base}?event={quote(eid, safe='')}" if eid else base


def compose(kind: str, who: str, event_name: str, answer: str | None = None, event_id: str = "",
            lines: list[str] | None = None) -> tuple[str, str, str]:
    """(subject, html, text) for one alert. Pure. Never includes an answer's body.
    In the shared frame (email_frame), without the invitation's parts: to the
    host, about their own plan. `lines`: every answer this alert carries (the
    held ones and this one), when there is more than one."""
    name = _one_line(event_name) or "your event"
    lines = list(lines or [_what(kind, who, answer)])
    subject = f"{_summary(lines)} — {name}"
    if len(lines) == 1:
        words = f"{lines[0]} for {name}."
    else:
        shown, more = lines[:MAX_LINES], len(lines) - MAX_LINES
        words = f"New for {name}:\n\n" + "\n".join(shown) + (f"\n\nAnd {more} more in the app." if more > 0 else "")
    html, text = frame(
        kind="host_alert", hue=hue_for(name), title=name,
        blocks=[(paragraphs_html(words), words)],
        primary=("Open your plan", open_url(event_id)),
        fine=("We send at most one of these an hour for each event (a quarter "
              "hour on the day), and the next one lists anything that comes in "
              "meanwhile. To stop them, open Guests, tap ⋯ More, and turn off "
              "\u201cTell me when someone replies.\u201d"),
        footer="Sent by No Guesswork Events.")
    return subject, html, text


async def _look_up(conn, event_id: str):
    """(row, host, tz) for an event whose host can be told, else None."""
    row = await conn.fetchrow(
        "select studio_id, data->>'name' as name, data->>'hostAlerts' as alerts, "
        "data->'guests' as guests, data->>'date' as date, data->>'endDate' as end_date "
        "from public.events where id = $1", event_id)
    if not row or row["alerts"] == "false" or row["studio_id"] is None:
        return None
    host = await conn.fetchrow(
        """select u.id::text as id, u.email from public.studio_members m
             join auth.users u on u.id = m.user_id
            where m.studio_id = $1 and m.role = 'owner' and u.email is not null
            order by m.user_id limit 1""",
        row["studio_id"])
    tz = await _host_tz(conn, host["id"]) if host else None
    return row, host, tz


def _window_for(row, tz) -> int:
    return DAY_WINDOW_SECONDS if event_day(row.get("date"), row.get("end_date"), tz, _now_utc()) else WINDOW_SECONDS


def _schedule_flush(event_id: str, window: int, delay: float | None = None) -> None:
    """One catch-up per event, set for the moment this window ends (or, after a
    send nobody received, one full window from now: never faster than the cap)."""
    t = _flush_tasks.get(event_id)
    if t is not None and not t.done():
        return
    if delay is None:
        last = _last_sent.get(event_id)
        delay = max(0.0, (last + window - _mono()) if last is not None else 0.0)
    try:
        _flush_tasks[event_id] = asyncio.get_running_loop().create_task(_flush_later(event_id, delay))
    except RuntimeError:   # no running loop: the next answer carries them
        pass


async def _flush_later(event_id: str, delay: float) -> None:
    await _sleep(delay)
    _flush_tasks.pop(event_id, None)
    await _alert(event_id, None, None, None, catch_up=True)


async def _deliver(event_id: str, row, host, lines: list[str], kind: str | None, who, answer, going):
    """Send one alert by email and device: (reached the host, the email's failure)."""
    email_on, push_on = is_email_configured(), web_push.is_configured()
    delivered, failure = False, None
    if email_on:
        try:
            subject, body, text = compose(kind or "rsvp", who or "", row["name"], answer, event_id, lines=lines)
            body, text = await with_picture(body, text)
            await _send_via_resend(to=host["email"], subject=subject, html=body, text=text)
            delivered = True
            log.info("host alert sent event=%s kind=%s lines=%d", event_id, kind or "catch-up", len(lines))
        except Exception as e:  # noqa: BLE001 — the push below still goes
            failure = e
    if push_on:
        payload = push_payload(kind or "rsvp", who or "", row["name"], answer, event_id, going=going,
                               lines=lines if (len(lines) > 1 or kind is None) else None)
        counts = await web_push.send_to_user(host["id"], payload)
        delivered = delivered or counts.get("sent", 0) > 0
    return delivered, failure


async def _alert(event_id: str, kind: str | None, who, answer, catch_up: bool = False) -> None:
    try:
        email_on, push_on = is_email_configured(), web_push.is_configured()
        if not (email_on or push_on) or not event_id:
            return
        pool = await get_pool()
        async with pool.acquire() as conn:
            if catch_up and not await _store_has(conn, event_id):
                return   # a later alert already carried them: the window is untouched
            found = await _look_up(conn, event_id)
            if not found:
                if catch_up:
                    await _store_drop(conn, event_id)   # alerts turned off, or no host: nothing to send
                return
            row, host, tz = found
            if kind == "vendor":  # `who` is the vendor id; the name is the host's own
                who = await conn.fetchval(
                    "select v->>'name' from public.events e, jsonb_array_elements(coalesce(e.data->'vendors','[]'::jsonb)) v "
                    "where e.id = $1 and v->>'id' = $2 limit 1", event_id, who) or "A vendor"
            going = (await going_count(conn, event_id, roster_yes(row.get("guests")))
                     if kind == "rsvp" or catch_up or await _store_has(conn, event_id) else None)
        if not host or not host["email"]:
            return
        window = _window_for(row, tz)
        key = line = None
        if kind is not None:
            line = _what(kind, who, answer)
            key = kind + ":" + _who_key(who)
        if not _claim(event_id, window=window):
            # The cap holds this one back: keep it, and make sure it goes out.
            async with pool.acquire() as conn:
                if line:
                    await _store_hold(conn, event_id, kind, _who_key(who), line)
                if line or await _store_has(conn, event_id):
                    _schedule_flush(event_id, window)
            return
        async with pool.acquire() as conn:
            held_back = await _store_take(conn, event_id)
        if not catch_up:
            t = _flush_tasks.pop(event_id, None)   # this alert carries what was held
            if t is not None and not t.done():
                t.cancel()
        lines = _merge(held_back, key, line)
        if not lines:
            _last_sent.pop(event_id, None)    # another process sent them: give the window back
            return
        if not any(k.startswith("rsvp:") for k, _l in held_back) and kind != "rsvp":
            going = None
        delivered, failure = await _deliver(event_id, row, host, lines,
                                            kind if len(lines) == 1 and not held_back else None, who, answer, going)
        if not delivered:
            # Nothing reached the host, so nothing used up the hour (11/16/2026:
            # two hours of refused sends would each have blocked the next), and
            # every answer it carried is held again for the next alert, which
            # waits one full window: never faster than the cap.
            _last_sent.pop(event_id, None)
            async with pool.acquire() as conn:
                for k, l in held_back + ([(key, line)] if line else []):
                    kk, wk = k.split(":", 1)
                    await _store_hold(conn, event_id, kk, wk, l)
            _schedule_flush(event_id, window, delay=window)
        if failure is not None:
            raise failure
    except Exception as e:  # noqa: BLE001 — fail-soft by design
        log.error("host alert failed event=%s kind=%s error=%s", event_id, kind or "catch-up", failure_reason(e))


async def resume_held() -> int:
    """THE STARTUP SWEEP (owner decision 12/1/2026). On a fresh process, every
    event with lines held in public.held_host_alerts gets its catch-up armed.
    The last send is not stored, but it came BEFORE the first line it held, so
    the window it opened ends no later than first held + window. That is the
    safe rule: the catch-up fires then (at once if it has passed), never early,
    so the cap holds; and the window is recorded, so a new answer inside it is
    held, not sent. Returns how many events were armed. Fail-soft."""
    try:
        if not (is_email_configured() or web_push.is_configured()):
            return 0
        pool = await get_pool()
        async with pool.acquire() as conn:
            if not await _table(conn):
                return 0
            rows = await conn.fetch(SWEEP_SQL)
            armed = 0
            for r in rows or []:
                event_id, age = r["event_id"], max(0.0, float(r["age"] or 0))
                found = await _look_up(conn, event_id)
                if not found or not found[1] or not found[1]["email"]:
                    await _store_drop(conn, event_id)
                    continue
                window = _window_for(found[0], found[2])
                if event_id not in _last_sent:
                    _last_sent[event_id] = _mono() - age
                _schedule_flush(event_id, window)
                armed += 1
        if armed:
            log.info("host alerts: %d held catch-up(s) re-armed at start", armed)
        return armed
    except Exception as e:  # noqa: BLE001 — a sweep never stops the server starting
        log.error("host alerts: startup sweep failed error=%s", failure_reason(e))
        return 0


async def alert_host(event_id: str, kind: str, who: str, answer: str | None = None) -> None:
    """Tell the host someone answered: now, or in the next alert the cap allows."""
    await _alert(event_id, kind, who, answer)
