"""How many have said yes to an event, two ways. REPLIES (going_count): the
invite's "N have said yes" and the host's reply alert (owner, 11/27/2026:
"include the count"). PEOPLE (going_people): the recap's "N of us were there"
and "You + N others going", counted as the app's engine counts them
(src/lib/guestTally.js).

A number, never a name. The saved guest list lags (a reply reaches it only when
the host next opens the app), so replies already received count too, each
guest name's LATEST answer once, and the larger of the two is used, so neither
source can lower the other. A failed read falls back to the saved list's count.
"""
import json
import re


def roster_yes(guests) -> int:
    """Yes answers on the saved guest list (a list, or its JSON text)."""
    if isinstance(guests, str):
        try:
            guests = json.loads(guests)
        except ValueError:
            return 0
    if not isinstance(guests, list):
        return 0
    return sum(1 for g in guests
               if isinstance(g, dict) and str(g.get("rsvp", "")).strip().lower().startswith("y"))


def _party(plus_one, kids) -> int:
    """People on one reply: the guest, their plus-ones ("+3 (Nia + 2 boys)" is
    three, a name is one) and kids. Mirrors src/lib/plusOneCount.js."""
    plus = str(plus_one or "").strip()
    lead = re.match(r"\+?\s*(\d+)", plus)
    try:
        kids = max(0, int(float(kids or 0) + 0.5))
    except (TypeError, ValueError, OverflowError):
        kids = 0
    return 1 + (int(lead.group(1)) if lead else (1 if plus else 0)) + kids


def _rsvp_word(g) -> str:
    return str(g.get("rsvp") or "").strip().lower()


def _guest_rows(guests):
    return [g for g in guests if isinstance(g, dict)] if isinstance(guests, list) else []


def roster_people(guests) -> int:
    """The headcount a saved guest list holds: PEOPLE, not rows. Mirrors
    rosterPeople (src/lib/guestTally.js): everyone on a row that has not said
    no, with their plus-ones and kids."""
    return sum(_party(g.get("plusOne"), g.get("kids")) for g in _guest_rows(guests)
               if _rsvp_word(g) not in ("no", "declined", "regret", "regrets"))


def roster_coming(guests) -> int:
    """People on the saved list's yeses. Mirrors guestTally(event).coming."""
    return sum(_party(g.get("plusOne"), g.get("kids")) for g in _guest_rows(guests)
               if _rsvp_word(g) in ("yes", "attending", "accepted"))


async def _latest_replies(conn) -> str:
    """Each guest's LATEST received reply, as a subquery ($1 = event id).

    ONE PERSON PER GUEST ROW (owner bug 12/4/2026): a reply through her own
    link carries her row's id (migration 036), so "Maggie" and "Margaret Lane"
    through one link are one yes. A shared-link reply has no id and is keyed by
    its name, as before. Until 036 lands there is no column to read."""
    linked = bool(await conn.fetchval("select to_regclass('public.guest_links')"))
    who = ("coalesce('g:' || guest_id, 'n:' || lower(trim(guest_name)))" if linked
           else "lower(trim(guest_name))")
    return f"""(
                 select distinct on ({who}) rsvp, plus_one, kids
                   from public.rsvp_submissions
                  where event_id = $1 and coalesce(trim(guest_name), '') <> ''
                  order by {who}, coalesce(updated_at, submitted_at) desc
               ) latest
              where lower(coalesce(rsvp, '')) like 'y%'"""


async def going_count(conn, event_id, roster_count):
    """Yes REPLIES: the larger of the saved list's and the received ones."""
    try:
        n = await conn.fetchval(f"select count(*) from {await _latest_replies(conn)}", event_id)
        n = int(n or 0)
    except Exception:
        return int(roster_count or 0)
    return max(n, int(roster_count or 0))


async def going_people(conn, event_id, roster_count):
    """PEOPLE on the yes replies, by the same rule as going_count."""
    try:
        rows = await conn.fetch(f"select plus_one, kids from {await _latest_replies(conn)}", event_id)
        n = sum(_party(r["plus_one"], r["kids"]) for r in rows)
    except Exception:
        return int(roster_count or 0)
    return max(n, int(roster_count or 0))
