"""POST /api/venue/read — the public facts on ONE venue web page the host pasted.

Signed-in hosts only. Host-directed and single-page: it reads the one link it is given, never follows links, never stores a page, and
returns only a fixed set of facts (name, address parts, phone, email, the page's host). It is the venue's own
public page, read the way a person would read it; the phone and email it returns are offered to the host with
their source and are never added to any shared directory. Not a search: no query ever goes to a search engine.

Privacy: the URL and the host are never logged, here or in venue_read. Limits (security review 12/15/2026): 10 reads a
minute per caller address, taken from the RIGHTMOST X-Forwarded-For hop (the one the platform appends; routers/rsvp.py
_client_ip, reused), a bounded table of callers, and at most MAX_INFLIGHT reads at once. All are held in memory, so they
reset on a deploy and are per worker. The extraction runs in a worker thread under a hard wall clock, off the event loop.
"""
import asyncio
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, List, Optional

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from ..auth import require_planner
from ..venue_facts import extract_venue_facts
from ..client_ip import client_ip as _client_ip
from ..venue_read import VenueReadError, fetch_public_page

router = APIRouter(prefix="/api/venue", tags=["venue"])

RATE_WINDOW = 60
RATE_MAX = 10
MAX_TRACKED = 5000          # callers kept at once; expired ones are swept, and a full table refuses new callers
MAX_INFLIGHT = 8            # reads in flight at once, all callers together
EXTRACT_SECONDS = 2.0
_hits: Dict[str, List[float]] = {}
_inflight = 0
_inflight_lock = threading.Lock()      # the slot is released from the worker thread, the claim is taken on the loop
_pool = ThreadPoolExecutor(max_workers=MAX_INFLIGHT, thread_name_prefix="venue-extract")   # own pool: slow pages never starve the shared one

# One sentence and one status for every way a read can fail past the link's own shape, so the answer tells a caller
# nothing about where a name points or why a page was refused.
_COULDNT = (502, "We couldn’t read that page.")
_SAYS = {
    "bad_link": (400, "That needs to be a full https link to the venue’s website."),
    "not_html": _COULDNT, "blocked": _COULDNT, "declined": _COULDNT, "slow": _COULDNT, "unreachable": _COULDNT,
}
_BUSY = "That’s a lot of reads. Try again in a minute."


class VenueReadIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    url: str = Field(..., min_length=8, max_length=2048)


class VenueFacts(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = ""
    kind: str = ""
    street: str = ""
    city: str = ""
    region: str = ""
    postcode: str = ""
    country: str = ""
    addressText: str = ""
    phone: str = ""
    email: str = ""
    sourceHost: str = ""
    found: List[str] = []


def _allowed(ip: str) -> bool:
    now = time.monotonic()
    if len(_hits) >= MAX_TRACKED:                       # sweep the expired, then refuse new callers if still full
        for k in [k for k, v in _hits.items() if not v or now - v[-1] >= RATE_WINDOW]:
            del _hits[k]
        if ip not in _hits and len(_hits) >= MAX_TRACKED:
            return False
    hits = [t for t in _hits.get(ip, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_MAX:
        _hits[ip] = hits
        return False
    hits.append(now)
    _hits[ip] = hits
    return True


def _release() -> None:
    global _inflight
    with _inflight_lock:
        _inflight -= 1


@router.post("/read", response_model=VenueFacts)
async def read_venue_page(
    body: VenueReadIn,
    request: Request,
    authorization: Optional[str] = Header(default=None),
    x_planner_token: Optional[str] = Header(default=None),
):
    global _inflight
    # Signed-in hosts only (owner, 12/19/2026): an anonymous caller could otherwise fill the in-flight slots with slow
    # pages. Checked before the rate limit so a refused caller uses none of it.
    await require_planner(authorization, x_planner_token)
    # Capacity first, rate second: a read refused for capacity must not spend the caller's per-minute budget.
    if _inflight >= MAX_INFLIGHT or not _allowed(_client_ip(request)):
        raise HTTPException(status_code=429, detail=_BUSY)
    with _inflight_lock:
        _inflight += 1
    handed_off = False
    try:
        html, final_url = await fetch_public_page(body.url)
        work = _pool.submit(extract_venue_facts, html, final_url)
        # A thread cannot be stopped, so a timeout leaves it running: its slot is held until it really ends, which
        # keeps MAX_INFLIGHT a true bound on threads, not just on waiting requests.
        work.add_done_callback(lambda _f: _release())
        handed_off = True
        return await asyncio.wait_for(asyncio.wrap_future(work), EXTRACT_SECONDS)
    except VenueReadError as exc:
        status, say = _SAYS.get(exc.code, _COULDNT)
        raise HTTPException(status_code=status, detail=say)
    except Exception:       # a timed-out or failed extraction is "nothing read", never a 500 and never logged with the page
        raise HTTPException(status_code=_COULDNT[0], detail=_COULDNT[1])
    finally:
        if not handed_off:
            _release()
