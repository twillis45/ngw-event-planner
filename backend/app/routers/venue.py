"""POST /api/venue/read — the public facts on ONE venue web page the host pasted.

Host-directed and single-page: it reads the one link it is given, never follows links, never stores a page, and
returns only a fixed set of facts (name, address parts, phone, email, the page's host). It is the venue's own
public page, read the way a person would read it; the phone and email it returns are offered to the host with
their source and are never added to any shared directory. Not a search: no query ever goes to a search engine.

Privacy: the URL and the host are never logged, here or in venue_read. A per-address limit (10 a minute, held in
memory, so it resets on a deploy and is per worker) keeps it from being used as a crawler.
"""
import time
from typing import Dict, List

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from ..venue_facts import extract_venue_facts
from ..venue_read import VenueReadError, fetch_public_page

router = APIRouter(prefix="/api/venue", tags=["venue"])

RATE_WINDOW = 60
RATE_MAX = 10
_hits: Dict[str, List[float]] = {}

_SAYS = {
    "bad_link": (400, "That needs to be a full https link to the venue's website."),
    "blocked": (400, "That link can't be read."),
    "not_html": (422, "That link isn't a web page we can read."),
    "declined": (502, "That site wouldn't let us read the page."),
    "slow": (504, "That site took too long to answer."),
    "unreachable": (502, "We couldn't reach that site."),
}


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


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    return fwd or (request.client.host if request.client else "")


def _allowed(ip: str) -> bool:
    now = time.monotonic()
    hits = [t for t in _hits.get(ip, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_MAX:
        _hits[ip] = hits
        return False
    hits.append(now)
    _hits[ip] = hits
    return True


@router.post("/read", response_model=VenueFacts)
async def read_venue_page(body: VenueReadIn, request: Request):
    if not _allowed(_client_ip(request)):
        raise HTTPException(status_code=429, detail="That's a lot of reads. Try again in a minute.")
    try:
        html, final_url = await fetch_public_page(body.url)
    except VenueReadError as exc:
        status, say = _SAYS.get(exc.code, _SAYS["unreachable"])
        raise HTTPException(status_code=status, detail=say)
    return extract_venue_facts(html, final_url)
