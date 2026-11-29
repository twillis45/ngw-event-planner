"""The invite email is an ENVELOPE for the invitation (owner, 11/19/2026).

History: the owner asked for the invite in the email body, then "I need the html
version to be what they see". A copy of the invite page (its paper as an image,
its display font) still differed per mail app: Gmail drops the font, Outlook on
Windows drops the paper and the rounded corners. So the owner chose option C:
the email does not imitate the invite, it delivers it.

A plain cream card that every mail app draws the same way: "You're invited",
"<host> invites you to", the event's name in Georgia (a font every mail app
has), When and Where side by side, one button "Open your invitation" (the real
page), and "Or pick your answer": Yes / Can't make it / Maybe, each opening the
page with that answer PRESELECTED (?reply=). Nothing is sent until the guest
adds a name and taps send on the page. Then the host's note, then the footer.

Facts come from the event the SERVER has saved (events.data), never from the
request. A start time the host did not set (startTimeSource 'derived') is never
stated. A solemn gathering gets the muted hue. PURE: returns (html, text).
"""
import html as _html
import re

from .email_frame import frame, hue_for, when_fact, where_fact
from .guest_notices import invite_url
from .outward import event_days, host_name_for, place_line, real_host_name, venue_for, outward_gaps

_URL_LINE = re.compile(r"^\s*https?://\S+\s*$")
_INTRO_LINE = re.compile(r":\s*$")     # "Let us know you're coming:" — it only introduced the link


def _when_parts(ev: dict):
    # Every day of a multi-day event (audit 2, E P1-1), as the app says it.
    date_label = event_days(ev)
    t = str(ev.get("startTime") or "").strip()
    time_label = ""
    if t and str(ev.get("startTimeSource") or "") != "derived":
        mt = re.match(r"^(\d{1,2}):(\d{2})$", t)
        if not mt:
            return date_label, t
        typed = int(mt.group(1)) * 60 + int(mt.group(2))
        # ONE TIME ON THE INVITE (owner ruling 11/23/2026, cause 5; seen in the
        # 11/28 real-delivery check): a meal event's typed time is when dinner is
        # served, and guests arrive before it by the plan's lead, as the app's
        # eventClock reads it. The card and the note already said so.
        lead = ev.get("arrivalLeadMin")
        lead = int(lead) if isinstance(lead, (int, float)) and lead > 0 else 0
        if ev.get("startTimeMeans") == "serve" and lead:
            time_label = f"{_clock12(max(0, typed - lead))}, dinner at {_clock12(typed)}"
        else:
            time_label = _clock12(typed)
    return date_label, time_label


def _clock12(minutes: int) -> str:
    h, m = divmod(int(minutes), 60)
    h %= 24
    return f"{(h % 12) or 12}:{m:02d} {'PM' if h >= 12 else 'AM'}"


def _note_lines(note: str, facts=()) -> list:
    """The host's words, minus the bare link and the line that only introduced it
    (the reply buttons carry the link), and minus a line that only repeats a fact
    the card already shows (the date, the place)."""
    lines = str(note or "").replace("\r", "").split("\n")
    seen = {f.strip().lower() for f in facts if f and f.strip()}
    out = []
    for i, line in enumerate(lines):
        if _URL_LINE.match(line) or line.strip().lower() in seen:
            continue
        nxt = lines[i + 1] if i + 1 < len(lines) else ""
        if _INTRO_LINE.search(line) and _URL_LINE.match(nxt):
            continue
        out.append(line)
    return out


def invite_gaps(ev: dict) -> list:
    """What an invite cannot go out without (owner, 11/19/2026: "Before sending
    invites app should verify if the important info is included"): the day, an
    hour the host set, and the place. The app asks for them before it writes the
    invite (src/lib/inviteGaps.js); this is the server's own check on the SAVED
    event, so an email never goes out with a hole even if the app's copy and the
    saved one disagree."""
    ev = ev or {}
    gaps = []
    if not re.match(r"^\d{4}-\d{2}-\d{2}", str(ev.get("date") or "")):
        gaps.append("date")
    if not str(ev.get("startTime") or "").strip() or str(ev.get("startTimeSource") or "") == "derived":
        gaps.append("time")
    if not any(str(ev.get(k) or "").strip() for k in ("venue", "venueAddress", "venueCity")):
        gaps.append("place")
    # The one outward guard (six root causes, cause 6): no placeholder name, and
    # a door a guest can find. Same rules as src/lib/outwardReady.js.
    for g in outward_gaps(ev, "invite"):
        if not (g["key"] == "address" and "place" in gaps):
            gaps.append(g["key"])
    return gaps


def compose_invite_email(ev: dict, note: str, recipient_name, sender: str, stop_url, card_url=None, guest_token=None):
    ev = ev or {}
    e = _html.escape
    hue = hue_for(ev.get("type"), ev.get("name"))
    name = str(ev.get("name") or "").strip() or "Our gathering"
    date_label, time_label = _when_parts(ev)
    when = " · ".join(x for x in (date_label, time_label) if x)
    # THE ONE PLACE LINE (audit 2, E P0-4): name · street, City, ST ZIP, as the
    # host's app and the invite page print it (outward.place_line).
    where = place_line(ev)
    place = venue_for(ev)["name"] or where
    # A placeholder sender ("Your host") is no name: never "Only Your sees your
    # reply". Then the event's host line, then "your host".
    host = real_host_name(sender, host_name_for(ev))
    first = host.split(" ")[0] if host else "your host"
    url = invite_url(str(ev.get("rsvpCode") or ev.get("id") or ""), guest_token)
    hi = f"Hi {str(recipient_name).strip()}," if recipient_name and str(recipient_name).strip() else ""
    note_lines = _note_lines(note, (when, date_label, place, where))
    note_html = re.sub(r"(<br>){3,}", "<br><br>", "<br>".join(e(x) for x in note_lines).strip())

    # The weekday on its own line, so "Thursday, November 26" never breaks mid-date.
    facts = [f for f in (when_fact(date_label, time_label), where_fact(where)) if f]

    # THE INVITATION AS A PICTURE (owner, 11/19/2026: "doesn't resemble my
    # invitations"). A picture of the host's own card (src/lib/inviteCard.js),
    # which no mail app recolors in dark mode. Its alt text carries the facts
    # for a reader with pictures off. Without one, the HTML card stands in.
    alt = ". ".join(x for x in (f"Invitation: {name}", when, where, f"Hosted by {host}" if host else "") if x)
    top = (f'<a href="{e(url)}" style="display:block;text-decoration:none;"><img src="{e(card_url)}" width="520" alt="{e(alt)}" '
           f'style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:14px;margin:0 auto;"></a>'
           if card_url else None)
    # "Or pick your answer": each opens the page with that answer PRESELECTED (?reply=).
    picks = [("Yes, I’m in", f"{e(url)}&amp;reply=Yes"), ("Can’t make it", f"{e(url)}&amp;reply=No"),
             ("Maybe", f"{e(url)}&amp;reply=Maybe")]
    return frame(
        kind="invite", hue=hue, greeting=hi, top_html=top,
        eyebrow="You’re invited", lede=f"{host} invites you to" if host else "You’re invited to", title=name,
        text_title=f"{host} invites you to {name}" if host else name,
        facts=facts, primary=("Open your invitation", url),
        secondary_label="Or pick your answer", secondary=picks, secondary_in_text=False,
        fine=f"No app, no account. Only {first} sees your reply.", fine_in_text=False,
        note_label="A note from " + first, note_html=note_html, note_text_lines=note_lines,
        pad="12px 12px 22px" if card_url else "28px 22px 24px",
        footer=f"Sent by {host} with No Guesswork Events." if host else "Sent with No Guesswork Events.", stop_url=stop_url)
