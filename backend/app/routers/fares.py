"""
Fare lookup — a host-started flight search through Duffel (owner ruling 12/13/2026).

The key lives in Render's env (DUFFEL_API_KEY), never in the repo or the browser. Until it is set every route says so
(status: configured false; search: 503) and the app hides its "Find fares" key. A search is ONE adult for the route and
dates given, so every total is per person and the app multiplies by travelers. It returns only what Duffel returned:
nothing is estimated, and an offer that cannot be read as a fare is dropped, not guessed.

Signed-in hosts only (owner, 12/22/2026): every search spends our Duffel quota, and the old per-address cap trusted a
spoofable X-Forwarded-For. The per-minute cap is now per signed-in host.

Cost is bounded because Duffel bills past its free tier and we have not confirmed that search-only use is free:
a per-host per-minute cap and a daily cap on searches (FARES_DAILY_CAP, default 200).
"""

import logging
import os
import re
import time
from typing import Optional
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from ..auth import require_planner

log = logging.getLogger("ngw.fares")
router = APIRouter(prefix="/api/fares", tags=["fares"])

DUFFEL_API_KEY = os.environ.get("DUFFEL_API_KEY")
OFFER_REQUESTS_URL = "https://api.duffel.com/air/offer_requests?return_offers=true"
DUFFEL_VERSION = "v2"
MAX_OFFERS = 8
PER_MINUTE = 6
DAILY_CAP = int(os.environ.get("FARES_DAILY_CAP", "200") or 200)

_CODE = re.compile(r"^[A-Z]{3}$")
_DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_DUR = re.compile(r"^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$")

_minute: dict = {}
_day = {"date": None, "n": 0}


def _reset_caps():
    _minute.clear()
    _day.update(date=None, n=0)


def _allow(ip: str) -> bool:
    """One search for this address, or False when its minute or the day is spent. Counts only the ones allowed."""
    now = time.monotonic()
    recent = [t for t in _minute.get(ip, []) if t > now - 60.0]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if _day["date"] != today:
        _day.update(date=today, n=0)
    if len(recent) >= PER_MINUTE or _day["n"] >= DAILY_CAP:
        _minute[ip] = recent
        return False
    recent.append(now)
    _minute[ip] = recent
    _day["n"] += 1
    return True


def _why(r) -> str:
    """The status, plus Duffel's own error type and code when it sent them. Never its message text, never the key."""
    out = f"http_{r.status_code}"
    try:
        e = ((r.json() or {}).get("errors") or [{}])[0]
        bits = [str(e.get(k))[:60] for k in ("type", "code") if re.match(r"^[a-z0-9_]+$", str(e.get(k) or ""))]
        return out + (":" + ":".join(bits) if bits else "")
    except Exception:
        return out + ":not_json"   # e.g. a gateway's HTML page: something in front of Duffel answered


def _configured() -> bool:
    return bool(DUFFEL_API_KEY)


def _minutes(iso):
    m = _DUR.match(str(iso or ""))
    if not m or not any(m.groups()):
        return None
    d, h, mi = (int(x or 0) for x in m.groups())
    return d * 24 * 60 + h * 60 + mi


def _leg(sl):
    segs = (sl or {}).get("segments") or []
    if not segs or not segs[0].get("departing_at") or not segs[-1].get("arriving_at"):
        return None
    return {"departAt": segs[0]["departing_at"], "arriveAt": segs[-1]["arriving_at"],
            "stops": len(segs) - 1, "durationMin": _minutes((sl or {}).get("duration"))}


def _to_offer(o):
    """A Duffel offer as the app reads it; None when it is not a readable fare."""
    try:
        total = float(o.get("total_amount"))
    except (TypeError, ValueError):
        return None
    slices = o.get("slices") or []
    out = _leg(slices[0]) if slices else None
    if not out or not o.get("id"):
        return None
    out.update(id=o["id"], airline=((o.get("owner") or {}).get("name") or "").strip() or "Airline",
               total=total, currency=o.get("total_currency") or "USD", expiresAt=o.get("expires_at"))
    back = _leg(slices[1]) if len(slices) > 1 else None
    if back:
        out["back"] = back
    # Key order is the app's reading order.
    keys = ["id", "airline", "total", "currency", "expiresAt", "departAt", "arriveAt", "stops", "durationMin"]
    return {**{k: out[k] for k in keys}, **({"back": out["back"]} if "back" in out else {})}


def _pick(offers):
    """The cheapest few, lowest first. Nothing is ranked by anything but the total."""
    read = [x for x in (_to_offer(o) for o in offers or []) if x]
    return sorted(read, key=lambda x: x["total"])[:MAX_OFFERS]


def _check(origin, dest, depart, back):
    o, d = str(origin or "").strip().upper(), str(dest or "").strip().upper()
    if not (_CODE.match(o) and _CODE.match(d)):
        raise ValueError("airport codes must be three letters")
    if not _DAY.match(str(depart or "")) or (back and not _DAY.match(str(back))):
        raise ValueError("dates must be YYYY-MM-DD")
    return o, d


def _body(origin, dest, depart, back):
    o, d = _check(origin, dest, depart, back)
    slices = [{"origin": o, "destination": d, "departure_date": depart}]
    if back:
        slices.append({"origin": d, "destination": o, "departure_date": back})
    return {"data": {"slices": slices, "passengers": [{"type": "adult"}], "cabin_class": "economy"}}


class FareSearch(BaseModel):
    origin: str
    destination: str
    depart: str
    back: str | None = None


@router.get("/status")
async def fares_status():
    if not _configured():
        return {"configured": False}
    # Which Duffel environment the key is for, from its prefix only. Never the key, never any part of it.
    key = str(DUFFEL_API_KEY)
    mode = "test" if key.startswith("duffel_test_") else "live" if key.startswith("duffel_live_") else ""
    return {"configured": True, "mode": mode}


@router.post("/search")
async def fares_search(
    req: FareSearch,
    authorization: Optional[str] = Header(default=None),
    x_planner_token: Optional[str] = Header(default=None),
):
    # First, before the 503 check and any cap: a refused caller learns nothing and uses none of the quota.
    principal = await require_planner(authorization, x_planner_token)
    if not _configured():
        raise HTTPException(status_code=503, detail="Fare lookup is not set up")
    try:
        body = _body(req.origin, req.destination, req.depart, req.back)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if not _allow(str(principal["id"])):
        raise HTTPException(status_code=429, detail="Too many searches; try again in a minute")
    searched_at = datetime.now(timezone.utc).isoformat()
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            r = await client.post(OFFER_REQUESTS_URL, json=body, headers={
                "Authorization": f"Bearer {DUFFEL_API_KEY}", "Duffel-Version": DUFFEL_VERSION,
                "Accept": "application/json", "Content-Type": "application/json"})
    except Exception as e:  # network down, timeout: the app falls back to a typed total
        log.warning("duffel unreachable: %s", type(e).__name__)
        return {"status": "unreachable", "searchedAt": searched_at, "offers": [], "reason": type(e).__name__}
    if r.status_code not in (200, 201):
        log.warning("duffel answered %s", r.status_code)   # status only: never the body, never the key
        return {"status": "unreachable", "searchedAt": searched_at, "offers": [], "reason": _why(r)}
    try:
        offers = _pick(((r.json() or {}).get("data") or {}).get("offers"))
    except Exception:
        return {"status": "unreachable", "searchedAt": searched_at, "offers": []}
    return {"status": "ok" if offers else "none", "searchedAt": searched_at, "source": "Duffel", "offers": offers}
