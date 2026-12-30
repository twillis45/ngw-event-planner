"""How many have said yes to an event: one count for the invite's social line
and the host's reply alert (owner, 11/27/2026: "include the count").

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


def roster_people(guests) -> int:
    """The headcount a saved guest list holds: PEOPLE, not rows. Mirrors
    rosterPeople (src/lib/guestTally.js): everyone on a row that has not said
    no, with their plus-ones ("+3 (Nia + 2 boys)" is three, a name is one, and so
    is an unnamed one whose meal the reply sent) and
    kids."""
    total = 0
    for g in guests if isinstance(guests, list) else ():
        if not isinstance(g, dict):
            continue
        if str(g.get("rsvp") or "").strip().lower() in ("no", "declined", "regret", "regrets"):
            continue
        plus = str(g.get("plusOne") or "").strip()
        lead = re.match(r"\+?\s*(\d+)", plus)
        try:
            kids = max(0, int(float(g.get("kids") or 0) + 0.5))
        except (TypeError, ValueError, OverflowError):
            kids = 0
        # A +1 with no name is still a person when the reply sent its meal ('—' means nobody).
        unnamed = str(g.get("plusOneMeal") or "").strip() not in ("", "—")
        total += 1 + (int(lead.group(1)) if lead else (1 if plus or unnamed else 0)) + kids
    return total


async def going_count(conn, event_id, roster_count):
    # ONE PERSON PER GUEST ROW (owner bug 12/4/2026): a reply through her own
    # link carries her row's id (migration 036), so "Maggie" and "Margaret
    # Lane" through one link are one yes. A shared-link reply has no id and is
    # keyed by its name, as before. Until 036 lands there is no column to read.
    try:
        linked = bool(await conn.fetchval("select to_regclass('public.guest_links')"))
        who = ("coalesce('g:' || guest_id, 'n:' || lower(trim(guest_name)))" if linked
               else "lower(trim(guest_name))")
        n = await conn.fetchval(
            f"""select count(*) from (
                 select distinct on ({who}) rsvp
                   from public.rsvp_submissions
                  where event_id = $1 and coalesce(trim(guest_name), '') <> ''
                  order by {who}, coalesce(updated_at, submitted_at) desc
               ) latest
              where lower(coalesce(rsvp, '')) like 'y%'""",
            event_id,
        )
        n = int(n or 0)
    except Exception:
        return int(roster_count or 0)
    return max(n, int(roster_count or 0))
