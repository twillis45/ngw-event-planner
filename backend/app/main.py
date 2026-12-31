"""NGW Events API — FastAPI entrypoint.
Run locally:  uvicorn app.main:app --reload --port 8000
"""
import asyncio
import json
import logging
import os
from datetime import datetime, timezone

import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import base64
import hashlib
import hmac
import time
from .config import ALLOWED_ORIGINS, ALLOWED_ORIGIN_REGEX
from . import analytics
from .db import close_pool, get_pool
from .link_scrub import scrub_links
from .routers import communication, lodging, venue
from .routers import docusign
from .routers import ai
from .routers import weather
from .routers import fares
from .routers import analytics_relay
from .routers import webhooks
from .routers import stripe_payments
from .routers import admin
from .routers import kcr
from .routers import kas
from .routers import food_prices
from .routers import instacart
from .routers import kroger
from .routers import rsvp
from .routers import vendor_brief
from .routers import helper_link
from .routers import guest_messages
from .routers import guest_photos
from .routers import receipt_photos
from .routers import invite_cards
from .routers import host_photos
from .routers import email_cards
from .routers import family_view
from .routers import calendar_feed
from .routers import cohosts
from .routers import announcements
from .routers import research
from .routers import account
from .routers import push
from .emailer import is_email_configured
from .config import STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_WEBHOOK_SECRET

logging.basicConfig(level=logging.INFO)
# httpx logs every request line (URL included) at INFO; the venue read promises its URL and host are never logged.
for _noisy in ("httpx", "httpcore"):
    logging.getLogger(_noisy).setLevel(logging.WARNING)


def _init_sentry() -> bool:
    """Stage 7 board condition C2: handled 500s must reach Sentry, not only admin_error_log.
    Inert unless SENTRY_DSN is set. Privacy: guest RSVP replies carry health data (allergies,
    dietary needs), so no PII, no request bodies, no stack-frame locals, and no tracing.
    Addresses, query strings and error text can carry capability links: every event is scrubbed."""
    dsn = os.environ.get("SENTRY_DSN")
    if not dsn:
        return False
    sentry_sdk.init(
        dsn=dsn,
        send_default_pii=False,
        max_request_body_size="never",
        include_local_variables=False,
        traces_sample_rate=0,
        # Transactions too: a caller's sentry-trace header can sample one at rate 0.
        before_send=lambda event, hint: scrub_links(event),
        before_send_transaction=lambda event, hint: scrub_links(event),
    )
    return True


_init_sentry()

app = FastAPI(title="NGW Events API", version="0.1.0")

# "*" in ALLOWED_ORIGINS opens it to any origin (CORS isn't the security boundary
# here — the Supabase JWT + per-event ownership are). Otherwise allow the explicit
# list plus anything matching ALLOWED_ORIGIN_REGEX (localhost / LAN by default).
_cors = dict(
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    allow_credentials=False,
)
if "*" in ALLOWED_ORIGINS:
    _cors["allow_origins"] = ["*"]
else:
    _cors["allow_origins"] = ALLOWED_ORIGINS
    if ALLOWED_ORIGIN_REGEX:
        _cors["allow_origin_regex"] = ALLOWED_ORIGIN_REGEX

app.add_middleware(CORSMiddleware, **_cors)


@app.middleware("http")
async def _error_capture(request: Request, call_next):
    """Record unhandled exceptions to admin_error_log (A3-err) and return a 500 that STILL carries
    the CORS header. Re-raising sends the exception past CORSMiddleware, so the resulting 500 had no
    Access-Control-Allow-Origin — the browser then masked EVERY backend crash as a 'CORS error',
    hiding the real status. Now the frontend sees an honest 500 it can read. Deliberate
    HTTPExceptions (4xx/5xx) don't reach here — FastAPI handles them (with CORS) at the call site."""
    try:
        return await call_next(request)
    except Exception as e:  # noqa: BLE001 — record then respond; never swallow silently
        try:
            from .error_log import record_error
            await record_error("api", f"{request.method} {request.url.path}: {e}",
                               context={"path": request.url.path, "method": request.method})
        except Exception:  # noqa: BLE001 — capture must never mask the real error
            pass
        try:
            sentry_sdk.capture_exception(e)  # no-op when SENTRY_DSN is unset (no client)
        except Exception:  # noqa: BLE001 — a Sentry failure must never break the 500
            pass
        from fastapi.responses import JSONResponse
        origin = request.headers.get("origin")
        # CORS isn't the security boundary here (JWT + per-event ownership are), and credentials are
        # off — so echoing the request origin (or "*" when the allowlist is open) is safe + valid.
        allow = "*" if "*" in ALLOWED_ORIGINS else origin
        headers = {"Access-Control-Allow-Origin": allow} if allow else {}
        return JSONResponse(status_code=500, content={"detail": "Internal server error"}, headers=headers)


# ── HSTS ON EVERY API RESPONSE (Stage 9 K13, 12/3/2026) ─────────────────────
# The API is HTTPS-only behind Render and Cloudflare, but sent no
# Strict-Transport-Security (EXTERNAL_TEST_KIT §9). One month, the value the
# front end's edge sends; no includeSubDomains and no preload yet, since both
# are hard to undo. A raw ASGI wrapper, added last so it is the OUTERMOST layer:
# CORS preflights (answered inside CORSMiddleware, including refused ones), the
# 500 from _error_capture and every 404 all pass through it.
# tests/test_the_api_sends_hsts_and_no_dev_cors.py.
_HSTS = (b"strict-transport-security", b"max-age=2592000")


class _HSTSMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def send_with_hsts(message):
            if message["type"] == "http.response.start":
                headers = [h for h in message.get("headers", []) if h[0].lower() != _HSTS[0]]
                message["headers"] = headers + [_HSTS]
            await send(message)

        await self.app(scope, receive, send_with_hsts)


app.add_middleware(_HSTSMiddleware)


# When this process started, so /health can say which deploy is answering.
_STARTED_AT = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


@app.get("/health")
async def health():
    # `commit` is the SHA Render deployed: RENDER_GIT_COMMIT is one of Render's
    # default variables for git-backed services ("The commit SHA for a service
    # or deploy", render.com/docs/environment-variables). Unset means "unknown",
    # never a guess. `version` is the calendar release name (vYYYY.MM.DD.N
    # without the v, owner 11/22/2026) from RELEASE_VERSION when the host sets
    # it; Render does not, so "unknown" until configured. Only these five keys;
    # no other env reaches this body.
    return {
        "ok": True,
        "service": "ngw-events-api",
        "commit": os.environ.get("RENDER_GIT_COMMIT") or "unknown",
        "version": os.environ.get("RELEASE_VERSION") or "unknown",
        "started_at": _STARTED_AT,
    }


# THE SECOND CHECK (PF6, 12/30/2026): /health above never asks the database, so
# it says "ok" with the database down. It stays that way (Render restarts the
# service on it, and a restart does not mend a database). Point an uptime
# monitor here. Public, so the answer is kept for a few seconds (the pool holds
# five connections) and says nothing about why a read failed.
_DB_CHECK_TTL_SECONDS = 15
_DB_CHECK_TIMEOUT_SECONDS = 5
_db_checked = (0.0, False)   # (time.monotonic() of the last read, did it work)
_db_reading = None           # the read in flight: callers meanwhile share it


async def _read_database():
    global _db_checked

    async def read():
        pool = await get_pool()
        async with pool.acquire() as conn:
            await conn.fetchval("select 1 from public.events limit 1")
    try:
        # One limit around all of it: opening the pool can hang on its own.
        await asyncio.wait_for(read(), _DB_CHECK_TIMEOUT_SECONDS)
        ok = True
    except Exception as e:   # noqa: BLE001 - any failure is "unreachable"
        logging.getLogger(__name__).warning("health/db: read failed (%s)", type(e).__name__)
        ok = False
    _db_checked = (time.monotonic(), ok)
    return ok


@app.get("/health/db")
async def health_db():
    global _db_reading
    at, ok = _db_checked
    if not at or time.monotonic() - at >= _DB_CHECK_TTL_SECONDS:
        task = _db_reading
        if task is None or task.done() or task.get_loop() is not asyncio.get_running_loop():
            task = _db_reading = asyncio.ensure_future(_read_database())
        ok = await asyncio.shield(task)
    return JSONResponse({"ok": ok, "database": "ok" if ok else "unreachable"}, status_code=200 if ok else 503)


RESEND_WEBHOOK_TOLERANCE_SECONDS = 300   # Svix's own default


def _verify_resend_signature(body: bytes, svix_id: str, svix_timestamp: str, svix_signature: str) -> bool:
    """Verify a Resend/Svix webhook signature.

    Resend signs webhooks using Svix. The signed content is:
        "{svix_id}.{svix_timestamp}.{raw_body}"
    The signature header contains one or more "v1,<base64_hmac_sha256>" values
    separated by spaces.

    Returns True if any signature matches and the timestamp is within
    RESEND_WEBHOOK_TOLERANCE_SECONDS of now (Svix signs each attempt with its
    own time, so a retry passes and a replay does not). Returns False when
    RESEND_WEBHOOK_SECRET is not set: nothing can be verified, so nothing is
    accepted (audit 12/19, BG3).
    """
    if not RESEND_WEBHOOK_SECRET:
        return False
    try:
        age = abs(time.time() - int(svix_timestamp))
    except (TypeError, ValueError):
        return False
    if age > RESEND_WEBHOOK_TOLERANCE_SECONDS:
        return False

    signed_content = f"{svix_id}.{svix_timestamp}.".encode() + body
    try:
        secret_bytes = base64.b64decode(RESEND_WEBHOOK_SECRET.removeprefix("whsec_"))
    except Exception:
        secret_bytes = RESEND_WEBHOOK_SECRET.encode()

    expected_mac = hmac.new(secret_bytes, signed_content, hashlib.sha256).digest()
    expected_b64 = base64.b64encode(expected_mac).decode()

    for sig_part in (svix_signature or "").split(" "):
        if "," not in sig_part:
            continue
        version, sig_b64 = sig_part.split(",", 1)
        if version == "v1" and hmac.compare_digest(sig_b64, expected_b64):
            return True
    return False


# Delivery status map — these are the Resend webhook event types as documented
# at resend.com/docs/api-reference/webhooks/introduction (verified 2026-06).
# Note: Resend does NOT currently emit a `email.delivery_delayed` event; it sends
# `email.bounced` for hard bounces and `email.complained` for spam complaints.
# If Resend adds new event types, add them here and redeploy.
_RESEND_STATUS_MAP = {
    "email.sent":              "email-accepted",   # Resend accepted for delivery
    "email.delivered":         "email-delivered",  # Receiving MTA confirmed delivery
    "email.opened":            "email-opened",
    "email.clicked":           "email-opened",
    "email.bounced":           "email-bounced",    # Hard or soft bounce
    "email.complained":        "email-complained", # Spam complaint — distinct from bounce
    "email.delivery_delayed":  "email-deferred",   # Temporary delivery failure; Resend will retry
}


@app.post("/api/resend-webhook")
async def resend_webhook(request: Request):
    """Resend delivery status webhooks → update event_messages.metadata.delivery.

    Configure in Resend Dashboard → Webhooks → Add endpoint:
      URL:    https://ngw-events-api.onrender.com/api/resend-webhook
      Events: email.sent, email.delivered, email.bounced,
              email.complained, email.delivery_delayed

    Signature verification is required. Set RESEND_WEBHOOK_SECRET (from Resend
    Dashboard → Webhooks → endpoint → Signing Secret); without it every delivery
    is refused with 401.

    Lookup key: metadata->'delivery'->>'resend_id' — set at send time.
    """
    log = logging.getLogger("ngw.resend_webhook")

    raw_body = await request.body()

    # Signature verification (Svix protocol used by Resend)
    svix_id        = request.headers.get("svix-id", "")
    svix_timestamp = request.headers.get("svix-timestamp", "")
    svix_signature = request.headers.get("svix-signature", "")

    if not _verify_resend_signature(raw_body, svix_id, svix_timestamp, svix_signature):
        log.warning("resend_webhook: rejected — %s", "signature or timestamp did not verify"
                    if RESEND_WEBHOOK_SECRET else "RESEND_WEBHOOK_SECRET not set")
        from fastapi import Response
        return Response(status_code=401, content="invalid signature")

    try:
        import json as _json
        payload = _json.loads(raw_body)
    except Exception:
        return {"ok": True}

    event_type = payload.get("type", "")
    data       = payload.get("data", {})
    resend_id  = data.get("email_id") or data.get("id")

    new_status = _RESEND_STATUS_MAP.get(event_type)
    if not new_status or not resend_id:
        log.debug("resend_webhook: unhandled event_type=%s resend_id=%s", event_type, resend_id)
        return {"ok": True}

    try:
        from .db import get_pool
        pool = await get_pool()
        async with pool.acquire() as conn:
            # email_delivery (app/analytics.py): read what the row was BEFORE
            # this write, so only a real change counts. Its own fail-soft step:
            # it can never stop the write below.
            changes = await _delivery_changes(conn, resend_id, new_status)
            # Update the delivery status; also store the event type for audit
            result = await conn.execute(
                """update event_messages
                      set metadata = jsonb_set(
                              jsonb_set(coalesce(metadata,'{}'), '{delivery,status}', to_jsonb($1::text)),
                              '{delivery,provider_event}', to_jsonb($3::text)
                          ),
                          updated_at = now()
                    where metadata->'delivery'->>'resend_id' = $2""",
                new_status, resend_id, event_type,
            )
            log.info("resend_webhook: %s id=%s → %s (%s)", event_type, resend_id, new_status, result)
        for change in changes:
            await analytics.capture(change)      # fail-soft, short timeout, off outside Render
    except Exception as e:
        log.error("resend_webhook error: %s", e)

    return {"ok": True}


# The rows a webhook will change, with their studio owner, read before the
# write. Only when analytics is on and the status is a delivery outcome, so a
# deployment without analytics runs exactly the one statement it always did.
_DELIVERY_ROWS = """
select m.metadata->'delivery' as delivery,
       (select sm.user_id from public.events e
          join public.studio_members sm on sm.studio_id = e.studio_id and sm.role = 'owner'
         where e.id = m.event_id order by sm.user_id limit 1) as owner_id
  from event_messages m
 where m.metadata->'delivery'->>'resend_id' = $1
"""


async def _delivery_changes(conn, resend_id: str, new_status: str) -> list:
    """email_delivery payloads for this status change, or []. Never raises."""
    if not analytics.analytics_enabled() or new_status not in analytics.DELIVERY_STATUS:
        return []
    out = []
    try:
        for row in await conn.fetch(_DELIVERY_ROWS, resend_id):
            d = row["delivery"]
            if isinstance(d, str):              # jsonb arrives as text (no codec is set)
                d = json.loads(d or "{}")
            d = d if isinstance(d, dict) else {}
            if d.get("status") == new_status:   # a replayed callback is not a change
                continue
            p = analytics.email_delivery_payload(row["owner_id"], new_status, d)
            if p:
                out.append(p)
    except Exception:  # noqa: BLE001 — analytics never breaks the webhook
        logging.getLogger("ngw.resend_webhook").warning("resend_webhook: analytics lookup dropped")
        return []
    return out

@app.get("/api/capabilities")
async def capabilities():
    """Tells the frontend what backend features are available.
    Never exposes secrets — only boolean flags."""
    return {
        "email_configured":  is_email_configured(),
        "stripe_configured": bool(STRIPE_SECRET_KEY),
        # ── CAN A PURCHASE BE HONOURED, not just taken (added 2026-10-13) ────
        # `stripe_configured` answers "could this box charge a card". Since the
        # webhook started writing `public.event_passes`, that is no longer the
        # question that matters: without STRIPE_WEBHOOK_SECRET the signature
        # cannot be verified, the grant is refused by design, and a charge would
        # take money and record nothing — the exact outcome the 2026-08-07 board
        # ruling refused and the 2026-10-03 audit re-stated.
        #
        # The shell uses this to keep a buy button off a deployment that cannot
        # record what it sells. A boolean, never the secrets.
        # PASS_SALES_PAUSED forces this false so the shell hides the buy
        # button; `pass_sales_paused` tells it WHY, so it can say "paused"
        # rather than the untrue "free while in preview".
        "stripe_can_honour_purchases": bool(STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET)
                                       and not stripe_payments.pass_sales_paused(),
        "pass_sales_paused": stripe_payments.pass_sales_paused(),
        # The One-Event Pass price test (G86): {cents, share} while on, else
        # null. The browser computes its own device's price from this and its
        # key with the rule the checkout route re-runs (src/lib/passPrice.js).
        "pass_price_test": stripe_payments.pass_price_test(),
        "service": "ngw-events-api",
    }

# THE HELD-REPLY SWEEP (owner decision 12/1/2026; migration 037): replies the
# alert cap held before a restart get their catch-up re-armed. In the
# background, fail-soft: a database that is slow or absent never delays boot.
_startup_tasks: list = []


@app.on_event("startup")
async def _resume_held_alerts():
    import asyncio
    from .host_alerts import resume_held
    _startup_tasks.append(asyncio.get_running_loop().create_task(resume_held()))


@app.on_event("shutdown")
async def _shutdown():
    await close_pool()

app.include_router(communication.router)
app.include_router(communication.public_router)   # the stop link on every email (031)
app.include_router(docusign.router)
app.include_router(ai.router)
app.include_router(weather.router)
app.include_router(fares.router)
app.include_router(analytics_relay.router)  # PostHog via our address (tracker blockers)
app.include_router(webhooks.router)
app.include_router(stripe_payments.router)
app.include_router(admin.router)
app.include_router(kcr.router)
app.include_router(kas.router)
app.include_router(food_prices.router)
app.include_router(instacart.router)
app.include_router(kroger.router)
app.include_router(rsvp.router)
app.include_router(vendor_brief.router)
app.include_router(helper_link.router)
app.include_router(guest_messages.router)
app.include_router(guest_photos.router)
app.include_router(receipt_photos.router)
app.include_router(invite_cards.router)           # the invitation as a picture, for the invite email
app.include_router(host_photos.router)            # the host's photo on her invite (11/24/2026)
app.include_router(email_cards.router)            # every other email's card as a picture
app.include_router(family_view.router)
app.include_router(calendar_feed.router)
app.include_router(cohosts.router)
app.include_router(announcements.router)
app.include_router(research.router)
app.include_router(lodging.router)
app.include_router(venue.router)       # one venue web page the host pasted, read for its public facts

app.include_router(account.router)
app.include_router(push.router)                   # device notifications (033)
