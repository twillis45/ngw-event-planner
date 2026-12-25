"""Per-guest reply links (owner, 11/29/2026; migration 036).

An emailed invite carries ?rsvp=<code>&g=<token>. The token names one guest of
one event: the invite page greets her by name, and her reply is stored with her
row's id, so a typo can't make a second row and her link can't answer as anyone
else. A missing, unknown or foreign token is simply the shared link: the reply
is never refused over it.
"""
import re
import secrets
from typing import Optional

MIN_TOKEN = 22
MAX_TOKEN = 64


def _guests(data) -> list:
    g = (data or {}).get("guests")
    return [x for x in g if isinstance(x, dict)] if isinstance(g, list) else []


def guest_in(data, guest_id) -> Optional[dict]:
    """The host's row with this id, or None."""
    gid = str(guest_id or "")
    return next((g for g in _guests(data) if gid and str(g.get("id") or "") == gid), None)


async def _ready(conn) -> bool:
    # Applied by the Supabase integration, not with the deploy: until it lands,
    # every invite is the shared link, as before.
    return bool(await conn.fetchval("select to_regclass('public.guest_links')"))


async def link_token(conn, event_id: str, data, guest_id) -> Optional[str]:
    """The token for this guest's own link, made once and reused on a resend.
    None when the guest is not on the SAVED event, or the table isn't there."""
    g = guest_in(data, guest_id)
    if not g or not await _ready(conn):
        return None
    gid = str(g["id"])
    row = await conn.fetchrow(
        """insert into public.guest_links (event_id, guest_id, token) values ($1, $2, $3)
           on conflict (event_id, guest_id) do update set guest_id = excluded.guest_id
           returning token""",
        event_id, gid, secrets.token_urlsafe(16))
    return row["token"] if row else None


async def guest_for_token(conn, event_id: str, data, token) -> Optional[dict]:
    """The guest a link names, ONLY within this event and only while she is still
    on its list: {id, name, phone, email}, each as her own row has it (blank when
    it has none). None for anything else."""
    t = str(token or "")
    if not (MIN_TOKEN <= len(t) <= MAX_TOKEN) or not await _ready(conn):
        return None
    gid = await conn.fetchval(
        "select guest_id from public.guest_links where token = $1 and event_id = $2", t, event_id)
    g = guest_in(data, gid) if gid else None
    if not g:
        return None
    return {"id": str(g["id"]), "name": " ".join(str(g.get("name") or "").split()),
            "phone": str(g.get("phone") or "").strip(), "email": str(g.get("email") or "").strip()}


def her_link_in(text: str, rsvp_code, token) -> str:
    """The host's words with THIS event's shared reply link made hers
    (owner bug 12/4/2026): every ?rsvp=<code> without a guest token gains
    &g=<token>, so a reply from any email to her (the nudge, a note) lands on
    her row, as one from the invite does. Another event's link, a longer code,
    a link already carrying a token, or no token: left as it is."""
    code, t, s = str(rsvp_code or ""), str(token or ""), str(text or "")
    if not code or not t:
        return s
    pat = re.compile(r"\?rsvp=" + re.escape(code) + r"(?![A-Za-z0-9_\-%])(?!&(?:amp;)?g=)")
    return pat.sub(lambda _m: f"?rsvp={code}&g={t}", s)
