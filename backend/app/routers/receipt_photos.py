"""Receipt photos (owner, 12/8/2026): the host keeps the photo with the receipt.

  POST   /api/events/{event_id}/receipt-photos        the photo as the raw body.
  GET    /api/events/{event_id}/receipt-photos/url    ?path=  a short-lived signed URL.
  DELETE /api/events/{event_id}/receipt-photos        ?path=  the file is deleted.

WHAT IS STORED. A new JPEG of at most 1600 px on its long side, built from the
pixels alone (guest_photos.clean_photo: no EXIF, GPS, camera, time, ICC or text
survives). The original is never stored; the browser already sends a shrunk copy.
The file is receipts/{event_id}/{id}.jpg in the private guest-photos bucket, which
has no storage policy at all: only this server's service role touches it. The
receipt record in the plan carries only that PATH (events.data.foodReceipts[].photo),
never image bytes.

WHO CAN READ IT. Whoever can already read that plan's data, by the one check the
RSVP and guest-photo routes use (rsvp._assert_event_studio_read): members of the
plan's studio and a claimed per-event co-host. There is no separate "money"
permission in the app today; a co-host reads and edits the whole plan, receipts
included. A path is signed only when this server's own table says it belongs to
the plan in the URL, and the browser gets a signed URL good for five minutes.

WHEN IT GOES. See supabase/migrations/042_receipt_photos.sql, 043 (the 7-day
grace) and
purge_receipt_photos below: the file goes when its receipt, its plan or the
account is deleted (nightly sweep; the account at once, in account.py), and
at once when the host taps Remove photo (DELETE).

Nothing here is logged except the plan id, a size and the outcome.
"""
import io
import logging
import re
import uuid
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from PIL import Image

from ..auth import require_planner
from ..body_cap import read_capped
from ..rate_counter import bump
from ..db import get_pool
from ..sample_events import refuse_sample_event_id
from .guest_photos import (SIGNED_URL_TTL_SECONDS, PhotoRefused, _storage_configured,
                           _storage_put, _storage_remove, _storage_sign, clean_photo, on_decoder)
from .rsvp import _assert_event_studio_read

router = APIRouter(tags=["receipt-photos"])
log = logging.getLogger("ngw.receipt_photos")

PHOTO_MAX_BYTES = 4_000_000        # the upload, before re-encoding; the browser sends ~0.5 MB
STORED_EDGE = 1600                 # longest side of what is kept
JPEG_QUALITY = 82
PER_PLAN_MAX = 60                  # photos kept per plan
UPLOADS_PER_USER_PER_DAY = 100     # own counter key; a stuck client cannot fill the bucket
SWEEP_GRACE_HOURS = 168            # 7 days; migration 042 (was 48 in 041). A week so Undo and a slow sync never lose a photo; an implementer's choice.


def _event_seg(event_id: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]", "_", str(event_id))[:80] or "event"


def photo_path(event_id: str, photo_id) -> str:
    return f"receipts/{_event_seg(event_id)}/{photo_id}.jpg"


def keep_image(raw: bytes) -> bytes:
    """The pixels, nothing else, at most STORED_EDGE on the long side. Raises PhotoRefused."""
    clean, _w, _h = clean_photo(raw)
    return on_decoder(_to_stored_edge, clean)


def _to_stored_edge(clean: bytes) -> bytes:
    img = Image.open(io.BytesIO(clean))
    if max(img.size) <= STORED_EDGE:
        return clean
    img = img.convert("RGB")
    img.thumbnail((STORED_EDGE, STORED_EDGE), Image.LANCZOS)
    flat = Image.frombytes("RGB", img.size, img.tobytes())   # a new image: .info is empty
    out = io.BytesIO()
    flat.save(out, "JPEG", quality=JPEG_QUALITY, optimize=True)
    return out.getvalue()


async def _ready(conn) -> bool:
    return bool(await conn.fetchval("select to_regclass('public.receipt_photos') is not null"))


async def _gate(conn, event_id: str, principal: dict, *, need_plan: bool = False) -> None:
    """Refuse unless the caller can read this plan's data; the one rule everything else uses."""
    refuse_sample_event_id(event_id)
    if not await _ready(conn):
        raise HTTPException(503, "Keeping receipt photos isn't turned on yet.")
    if need_plan and not await conn.fetchval("select 1 from public.events where id=$1", event_id):
        raise HTTPException(409, "Save this plan first. A receipt photo can only be kept with a saved plan.")
    await _assert_event_studio_read(conn, event_id, principal)


async def _row(conn, event_id: str, path: str):
    row = await conn.fetchrow(
        "select id, storage_path from public.receipt_photos where event_id=$1 and storage_path=$2", event_id, path)
    if not row:
        raise HTTPException(404, "That photo isn't kept with this plan.")
    return row


@router.post("/api/events/{event_id}/receipt-photos")
async def keep_receipt_photo(
    event_id: str,
    request: Request,
    authorization: Optional[str] = Header(default=None),
    x_planner_token: Optional[str] = Header(default=None),
):
    principal = await require_planner(authorization, x_planner_token)
    if not _storage_configured():
        raise HTTPException(503, "Photos can't be kept right now.")
    raw = await read_capped(request, PHOTO_MAX_BYTES)      # never held past the cap
    if raw is None:
        raise HTTPException(413, "That photo is too large to keep.")
    pool = await get_pool()
    async with pool.acquire() as conn:
        await _gate(conn, event_id, principal, need_plan=True)
        if not await bump(conn, f"receipt_keep:user:{principal.get('id') or 'unknown'}", UPLOADS_PER_USER_PER_DAY):
            raise HTTPException(429, "You've kept as many receipt photos as we allow in a day. Try again tomorrow.")
        if await conn.fetchval("select count(*) from public.receipt_photos where event_id=$1", event_id) >= PER_PLAN_MAX:
            raise HTTPException(409, "This plan already keeps as many receipt photos as it can. Remove one first.")
    # No connection is held while the photo waits its turn to be decoded: the
    # pool is small.
    try:
        data = await run_in_threadpool(keep_image, raw)
    except PhotoRefused as e:
        raise HTTPException(e.status, e.message)
    async with pool.acquire() as conn:
        pid = uuid.uuid4()
        path = photo_path(event_id, pid)
        if not await _storage_put(path, data, "image/jpeg"):
            log.error("receipt_photo event=%s outcome=storage_refused", event_id)
            raise HTTPException(502, "That photo couldn't be kept. Try again.")
        try:
            await conn.execute(
                "insert into public.receipt_photos (id, event_id, storage_path, byte_size, created_by) "
                "values ($1, $2, $3, $4, $5::uuid)",
                pid, event_id, path, len(data), principal.get("id") if principal.get("via") != "dev_token" else None)
        except Exception:
            await _storage_remove([path])          # no file without a row
            log.error("receipt_photo event=%s outcome=row_failed", event_id)
            raise HTTPException(502, "That photo couldn't be kept. Try again.")
    log.info("receipt_photo event=%s outcome=kept bytes=%d", event_id, len(data))
    return {"ok": True, "path": path, "bytes": len(data)}


@router.get("/api/events/{event_id}/receipt-photos/url")
async def receipt_photo_url(
    event_id: str,
    path: str,
    authorization: Optional[str] = Header(default=None),
    x_planner_token: Optional[str] = Header(default=None),
):
    principal = await require_planner(authorization, x_planner_token)
    if not _storage_configured():
        raise HTTPException(503, "Photos can't be shown right now.")
    pool = await get_pool()
    async with pool.acquire() as conn:
        await _gate(conn, event_id, principal)
        row = await _row(conn, event_id, path)
    signed = await _storage_sign([row["storage_path"]], SIGNED_URL_TTL_SECONDS)
    url = signed.get(row["storage_path"])
    if not url:
        raise HTTPException(404, "That photo is no longer there.")
    return {"ok": True, "url": url, "expires_in": SIGNED_URL_TTL_SECONDS}


@router.delete("/api/events/{event_id}/receipt-photos")
async def remove_receipt_photo(
    event_id: str,
    path: str,
    authorization: Optional[str] = Header(default=None),
    x_planner_token: Optional[str] = Header(default=None),
):
    principal = await require_planner(authorization, x_planner_token)
    if not _storage_configured():
        raise HTTPException(503, "Photos can't be removed right now.")
    pool = await get_pool()
    async with pool.acquire() as conn:
        await _gate(conn, event_id, principal)
        row = await _row(conn, event_id, path)
        if not await _storage_remove([row["storage_path"]]):
            raise HTTPException(502, "That photo couldn't be removed. Try again.")
        await conn.execute("delete from public.receipt_photos where id=$1", row["id"])
    log.info("receipt_photo event=%s outcome=removed", event_id)
    return {"ok": True}


async def purge_receipt_photos(grace_hours: int = SWEEP_GRACE_HOURS) -> int:
    """Remove the files whose receipt, plan or photo link is gone, then their rows,
    100 at a time. A Storage failure stops the run with the rows in place so the
    next run retries. Returns how many were removed."""
    pool = await get_pool()
    removed = 0
    async with pool.acquire() as conn:
        if not await _ready(conn):
            return 0
        due = await conn.fetch("select id, storage_path from public.receipt_photos_due_for_purge($1)", grace_hours)
        for start in range(0, len(due), 100):
            batch = due[start:start + 100]
            if not await _storage_remove([r["storage_path"] for r in batch]):
                raise RuntimeError(f"Storage refused the receipt photo purge after {removed}; rows kept for retry.")
            await conn.execute("delete from public.receipt_photos where id = any($1::uuid[])", [r["id"] for r in batch])
            removed += len(batch)
    return removed
