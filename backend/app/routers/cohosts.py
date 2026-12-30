"""Per-event co-hosts (owner ruling 11/16/2026: "per-event co-host").

A host invites someone by email to ONE event. When that person signs in with
the same, CONFIRMED email, the invite is theirs: they can see and change that
event (database rules, migration 026) and read its guest replies, questions
and photos like the host (rsvp._assert_event_studio_read). They cannot delete
it, invite others, or reach any other event.

Only the host (a member of the event's own studio) can invite, list or remove
co-hosts; a co-host can remove themselves. The claim binds to the email in
auth.users and only once it is confirmed, never an email the browser sends.
"""
import html as _html
import json
import logging
import re
from typing import Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from ..guest_notices import may_email
from ..auth import require_planner
from ..config import APP_BASE_URL
from ..db import get_pool
from ..email_frame import frame, hue_for, is_solemn
from ..email_pictures import with_picture
from ..emailer import _send_via_resend, failure_reason, is_email_configured
from ..outward import host_name_for, real_host_name
from ..rate_counter import bump
from ..sample_events import refuse_sample_event_id

router = APIRouter(tags=["cohosts"])
log = logging.getLogger("ngw.cohosts")

MAX_COHOSTS = 10
# Invite EMAILS per event per day (security self-test M4, 11/17/2026): the
# co-host cap counts current rows, so invite-remove-invite re-sent without limit.
INVITE_EMAILS_PER_EVENT_PER_DAY = 20
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,189}\.[^@\s]{2,63}$")


class CohostInvite(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)


class CohostRoles(BaseModel):
    """What this co-host may change (concept C14, migration 041). Each is optional;
    an omitted one is left as it is."""
    money: Optional[bool] = None
    message: Optional[bool] = None
    runOfShow: Optional[bool] = None
    handOff: Optional[bool] = None


# The API's names for 041's columns. The database enforces money, run of show and
# hand-offs (a trigger on events); communication.py enforces messaging.
ROLE_COLUMNS = {"money": "can_money", "message": "can_message", "runOfShow": "can_run_of_show", "handOff": "can_hand_off"}


async def _roles_ready(conn) -> bool:
    return bool(await conn.fetchval(
        "select count(*) = 4 from information_schema.columns where table_schema='public' and table_name='event_cohosts' "
        "and column_name in ('can_money','can_message','can_run_of_show','can_hand_off')"))


async def _table_ready(conn) -> bool:
    return bool(await conn.fetchval("select to_regclass('public.event_cohosts') is not null"))


def _host_line(ev) -> str:
    """The event's host line by host_name_for's rule (an address is skipped, the
    next source answers). It was coalesce(hostName, hostNames) in SQL, which lost
    the second source when the first was an address (nye25 root H)."""
    data = ev.get("data") if ev else None
    if isinstance(data, str):
        try:
            data = json.loads(data)
        except ValueError:
            data = None
    return host_name_for(data if isinstance(data, dict) else {})


async def _assert_host(conn, event_id: str, principal: dict) -> dict:
    """The event's own studio, and the caller in it. Co-hosts are not hosts here."""
    # A sample plan is never saved or sent (app/sample_events.py): refuse first.
    refuse_sample_event_id(event_id)
    if not principal or principal.get("via") == "dev_token":
        raise HTTPException(403, "Sign in as the host to manage co-hosts.")
    ev = await conn.fetchrow(
        "select studio_id, data->>'name' as name, data "
        "from public.events where id=$1", event_id)
    if not ev:
        raise HTTPException(404, "Save this plan first — co-hosts can only join a saved plan.")
    member = await conn.fetchval(
        "select 1 from studio_members where studio_id=$1 and user_id=$2::uuid", ev["studio_id"], principal.get("id"))
    if not member:
        raise HTTPException(403, "Only the host can manage co-hosts.")
    return ev


def _roles(r) -> Optional[dict]:
    if "can_money" not in r.keys():
        return None
    return {k: bool(r[c]) for k, c in ROLE_COLUMNS.items()}


def _view(r) -> dict:
    v = {"id": str(r["id"]), "email": r["email"], "status": "joined" if r["accepted_at"] else "invited"}
    roles = _roles(r)
    if roles is not None:
        v["roles"] = roles
    return v


async def _list(conn, event_id):
    cols = "id, email, accepted_at" + (", can_money, can_message, can_run_of_show, can_hand_off" if await _roles_ready(conn) else "")
    rows = await conn.fetch(
        f"select {cols} from public.event_cohosts where event_id=$1 order by created_at", event_id)
    return [_view(r) for r in rows]


# ── THE INVITE EMAIL IS RECORDED (Messages view, owner 11/20/2026) ───────────
# The send was never kept anywhere: only the event_cohosts row, which says who
# was invited and whether they joined, not whether an email went. It is now
# written where every other email the app sends is written (event_messages,
# metadata.delivery), with Resend's id, so the delivery webhook updates it the
# same way. Recorded at send time only; nothing earlier is back-filled.
# Fail-soft: a record that cannot be written never undoes the invite.
async def _record_invite_email(event_id: str, email: str, subject: str, ok: bool, result) -> None:
    from .communication import _channel   # late: communication imports rsvp, and so on
    delivery = {"intent": "cohost_invite", "recipient_email": email, "subject": subject,
                "status": "accepted" if ok else "failed", "provider": "resend"}
    if ok and isinstance(result, dict) and result.get("id"):
        delivery["resend_id"] = result["id"]
    try:
        pool = await get_pool()
        async with pool.acquire() as conn:
            ch = await _channel(conn, event_id, "INTERNAL_TEAM")
            await conn.execute(
                """insert into event_messages (event_id, channel_id, message_type, author_role, body, metadata)
                   values ($1, $2, 'operational_update', 'system', $3, $4)""",
                event_id, ch["id"], subject, json.dumps({"delivery": delivery}))
    except Exception as e:  # noqa: BLE001
        log.error("cohost invite record failed event=%s error=%s", event_id, failure_reason(e))


def cohost_subject(name: str) -> str:
    # No "You're invited" on a mourning day (owner, 12/30/2026).
    return f"Co-host {name[:80]}" if is_solemn(name) else f"You're invited to co-host {name[:80]}"


def compose_cohost_invite(name: str, email: str, host=None) -> tuple[str, str]:
    """(html, text) in the shared frame (email_frame): to someone who will
    plan with the host, so no RSVP parts."""
    host = real_host_name(host)[:80]     # "Your host" is no name (outward.real_host_name)
    words = (f"Open the app and sign in with this email address ({email}). "
             "The plan will be there for you to see and change.")
    return frame(
        kind="cohost_invite", hue=hue_for(name), eyebrow="Co-host" if is_solemn(name) else "You’re invited to co-host", title=name,
        blocks=[(_html.escape(words), words)],
        # The app is hostv2; the site root is the frozen CRA shell (audit 2, E P1-5).
        primary=("Open the app", APP_BASE_URL.rstrip("/") + "/hostv2/"),
        fine="If you weren't expecting this, ignore it. Nothing happens unless you sign in.",
        footer=f"Sent by {host} with No Guesswork Events." if host else "Sent with No Guesswork Events.")


@router.get("/api/events/{event_id}/cohosts")
async def list_cohosts(event_id: str, authorization: Optional[str] = Header(default=None),
                       x_planner_token: Optional[str] = Header(default=None)):
    principal = await require_planner(authorization, x_planner_token)
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn):
            raise HTTPException(503, "Co-hosts aren't switched on yet.")
        await _assert_host(conn, event_id, principal)
        return {"ok": True, "cohosts": await _list(conn, event_id)}


@router.post("/api/events/{event_id}/cohosts")
async def invite_cohost(event_id: str, payload: CohostInvite, authorization: Optional[str] = Header(default=None),
                        x_planner_token: Optional[str] = Header(default=None)):
    principal = await require_planner(authorization, x_planner_token)
    email = payload.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "That doesn't look like an email address.")
    if email == str(principal.get("email") or "").strip().lower():
        raise HTTPException(422, "That's your own email — you're already the host.")
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn):
            raise HTTPException(503, "Co-hosts aren't switched on yet.")
        ev = await _assert_host(conn, event_id, principal)
        n = await conn.fetchval("select count(*) from public.event_cohosts where event_id=$1", event_id)
        if (n or 0) >= MAX_COHOSTS:
            raise HTTPException(429, f"An event can have up to {MAX_COHOSTS} co-hosts.")
        created = await conn.fetchval(
            """insert into public.event_cohosts (event_id, email, invited_by) values ($1, $2, $3::uuid)
               on conflict (event_id, email) do nothing returning id""",
            event_id, email, principal.get("id"))
        # Each NEW invite sends an email; count them per event per day in the
        # database (security self-test M4). Past the cap the invite is undone.
        if created and not await bump(conn, f"cohost-invite:{event_id}", INVITE_EMAILS_PER_EVENT_PER_DAY):
            await conn.execute("delete from public.event_cohosts where id=$1", created)
            raise HTTPException(429, "This event has sent today's co-host invites. Try again tomorrow.")
        cohosts = await _list(conn, event_id)
        stopped = bool(created) and not await may_email(conn, event_id, email)
    emailed = False
    if created and not stopped and is_email_configured():
        name = (ev["name"] or "an event").strip()
        subject = cohost_subject(name)
        result = None
        try:
            body, text = await with_picture(*compose_cohost_invite(name, email, _host_line(ev)))
            result = await _send_via_resend(to=email, subject=subject, html=body, text=text)
            emailed = True
        except Exception as e:  # noqa: BLE001 — the invite stands; the host can tell them directly
            log.error("cohost invite email failed event=%s error=%s", event_id, failure_reason(e))
        await _record_invite_email(event_id, email, subject, emailed, result)
    return {"ok": True, "cohosts": cohosts, "emailed": emailed, "already_invited": not created}


@router.delete("/api/events/{event_id}/cohosts/{cohost_id}")
async def remove_cohost(event_id: str, cohost_id: str, authorization: Optional[str] = Header(default=None),
                        x_planner_token: Optional[str] = Header(default=None)):
    principal = await require_planner(authorization, x_planner_token)
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn):
            raise HTTPException(503, "Co-hosts aren't switched on yet.")
        if cohost_id == "me":   # a co-host leaving: their own row, found by who they are
            row = await conn.fetchrow(
                "select id, user_id from public.event_cohosts where user_id=$1::uuid and event_id=$2",
                principal.get("id"), event_id)
        else:
            row = await conn.fetchrow(
                "select id, user_id from public.event_cohosts where id::text=$1 and event_id=$2", cohost_id, event_id)
        if not row:
            raise HTTPException(404, "not found")
        is_self = row["user_id"] is not None and str(row["user_id"]) == str(principal.get("id"))
        if not is_self:
            await _assert_host(conn, event_id, principal)
        await conn.execute("delete from public.event_cohosts where id=$1", row["id"])
        return {"ok": True, "removed": True}


@router.patch("/api/events/{event_id}/cohosts/{cohost_id}")
async def set_cohost_roles(event_id: str, cohost_id: str, payload: CohostRoles,
                           authorization: Optional[str] = Header(default=None),
                           x_planner_token: Optional[str] = Header(default=None)):
    """The host decides what one co-host may change (concept C14). Host only."""
    principal = await require_planner(authorization, x_planner_token)
    changes = {ROLE_COLUMNS[k]: v for k, v in payload.model_dump().items() if v is not None}
    if not changes:
        raise HTTPException(422, "Say what to change.")
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn) or not await _roles_ready(conn):
            raise HTTPException(503, "Co-host roles aren't switched on yet.")
        await _assert_host(conn, event_id, principal)
        sets = ", ".join(f"{c}=${i + 3}" for i, c in enumerate(changes))
        row = await conn.fetchrow(
            f"update public.event_cohosts set {sets} where id::text=$1 and event_id=$2 "
            "returning id, email, accepted_at, can_money, can_message, can_run_of_show, can_hand_off",
            cohost_id, event_id, *changes.values())
        if not row:
            raise HTTPException(404, "not found")
        return {"ok": True, "cohost": _view(row)}


@router.get("/api/events/{event_id}/cohosts/me")
async def my_cohost_roles(event_id: str, authorization: Optional[str] = Header(default=None),
                          x_planner_token: Optional[str] = Header(default=None)):
    """A co-host reads what the host lets them change on this event. Their own row only."""
    principal = await require_planner(authorization, x_planner_token)
    refuse_sample_event_id(event_id)
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn) or not await _roles_ready(conn):
            return {"ok": True, "roles": None}
        row = await conn.fetchrow(
            "select id, email, accepted_at, can_money, can_message, can_run_of_show, can_hand_off "
            "from public.event_cohosts where event_id=$1 and user_id=$2::uuid and accepted_at is not null",
            event_id, principal.get("id"))
        if not row:
            raise HTTPException(404, "not found")
        return {"ok": True, "roles": _roles(row)}


@router.post("/api/cohosts/claim")
async def claim_cohost_invites(authorization: Optional[str] = Header(default=None),
                               x_planner_token: Optional[str] = Header(default=None)):
    """On sign-in: make every invite to this person's CONFIRMED email theirs.
    Returns the events they co-host. Idempotent."""
    principal = await require_planner(authorization, x_planner_token)
    if principal.get("via") == "dev_token":
        return {"ok": True, "events": []}
    pool = await get_pool()
    async with pool.acquire() as conn:
        if not await _table_ready(conn):
            return {"ok": True, "events": []}
        user = await conn.fetchrow(
            "select lower(email) as email, email_confirmed_at from auth.users where id=$1::uuid", principal.get("id"))
        if user and user["email"] and user["email_confirmed_at"]:
            await conn.execute(
                """update public.event_cohosts set user_id=$1::uuid, accepted_at=now()
                   where email=$2 and user_id is null""",
                principal.get("id"), user["email"])
        rows = await conn.fetch(
            "select event_id from public.event_cohosts where user_id=$1::uuid and accepted_at is not null",
            principal.get("id"))
    return {"ok": True, "events": [r["event_id"] for r in rows]}
