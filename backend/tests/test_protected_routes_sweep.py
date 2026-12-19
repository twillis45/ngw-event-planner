"""Stage-5 sweep: every route in a security-sensitive router either gates its
caller or is on the NAMED public allowlist below.

The 2026-08-21 security checklist found the auth tests covered the routes
someone had already worried about, not the enumerated surface — which is
exactly how the next unauthenticated route ships. This walks the actual
routers two ways:

1. SOURCE gate — each endpoint's parsed code must call an auth/verification gate
   (require_planner, admin auth, webhook signature verify, or a brief-token
   resolve) unless its "METHOD /path" is listed in PUBLIC with a reason.
2. LIVE gate — every signed-in endpoint, hit bare over a TestClient
   (no headers, schema-valid body/query and path params), must answer 401 — never 200 and never a
   500 from assuming a user exists.

A new route in these routers fails (1) until it either gates or is
explicitly argued onto the allowlist here. Fully offline: bare requests are
refused before any external call.
"""
import ast
import textwrap
import inspect
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient
from pydantic import TypeAdapter

from app.main import app as MOUNTED_APP


def _walk(routes):
    """Every APIRoute the app serves. FastAPI 0.115 (the pinned version)
    flattens included routers into app.routes; newer FastAPI keeps each one
    behind an _IncludedRouter wrapper with .original_router. Walk both, so the
    sweep sees the same surface whichever version runs it."""
    for r in routes:
        if isinstance(r, APIRoute):
            yield r
        elif hasattr(r, "original_router"):
            yield from _walk(r.original_router.routes)


# ENUMERATED, not hand-listed (board condition C4-2, 2026-11-02). Until then
# this was a hand list of 8 of the 16 routers main.py mounts, so a new router
# could ship with no gate and nothing here would go red. Now the sweep is
# whatever the deployed app actually serves — main.py's own routes included.
MOUNTED = list(_walk(MOUNTED_APP.routes))

# Routes that are PUBLIC by design. Every entry carries its reason — an entry
# without a defensible reason is a finding, not a config.
PUBLIC = {
    # Config-presence health checks: no data, no writes.
    "GET /api/ai/status": "config presence only",
    "GET /api/docusign/status": "config presence only",
    "GET /api/stripe/status": "config presence only",
    "GET /api/webhooks/status": "config presence only",
    # OAuth dance: the caller has no session with us yet by definition.
    "GET /api/docusign/connect": "OAuth entry — redirects to DocuSign",
    "GET /api/docusign/callback": "OAuth return leg — carries DocuSign's code, not our auth",
    # DocuSign Connect notifications: LOG-ONLY today (no state change) — the
    # moment this route mutates anything it must verify Connect's HMAC first;
    # see checklist finding "webhook is unverified but inert".
    "POST /api/docusign/webhook": "log-only; must add HMAC before any state change",
    # Vendor-facing surfaces: the vendor is anonymous BY DESIGN; the
    # unguessable code in the path IS the credential.
    "GET /api/public/vendor-brief/{code}": "brief code in path is the credential",
    "POST /api/public/vendor-brief/{code}/confirm": "brief code is the credential",
    # Helper link (11/15/2026): a host's helper has no account BY DESIGN; the
    # unguessable code in the path is the credential, same as the brief.
    "GET /api/public/helper/{code}": "helper code in path is the credential",
    "POST /api/public/helper/{code}/answer": "helper code is the credential",
    # Guest questions (11/16/2026): the same credential as a guest's own RSVP —
    # the invite code plus the device key, matched in the WHERE clause
    # (test_guest_messages).
    "POST /api/public/questions/{rsvp_code}/mine": "guest's own thread; code + device key in body",
    "POST /api/public/questions/{rsvp_code}/ask": "guest's own thread; code + device key in body",
    "POST /api/public/questions/{rsvp_code}/email": "guest's own thread; code + device key in body",
    "POST /api/public/questions/{rsvp_code}/delete": "guest's own thread; code + device key in body",
    "GET /api/public/questions/unsubscribe/{token}": "shows a button only; no state change",
    "GET /api/public/announcements/{rsvp_code}": "the invite's host updates: body and time only, resolved from the code",
    "POST /api/public/questions/unsubscribe/{token}": "stop reply emails; the thread's emailed-link token (024 guest_token)",
    "GET /api/public/email/stop/{token}": "shows a button only; no state change",
    "POST /api/public/email/stop/{token}": "stop host emails about one event to one address; the emailed-link token (031 email_stops), same page whether or not it matched",
    "POST /api/public/invite/{rsvp_code}/opened": "invite code; records an open only for a device key already identified by a reply or a question",
    # Guest RSVP: guests never have accounts; the rsvp code is the credential.
    "GET /api/public/invite/{rsvp_code}": "guest-facing; code is the credential",
    "POST /api/public/rsvp/{rsvp_code}": "guest-facing; code is the credential",
    # A guest's OWN reply: the code plus the random key minted in her browser is
    # the credential, matched in the WHERE clause (test_rsvp_guest_owns_reply).
    "POST /api/public/rsvp/{rsvp_code}/mine": "guest's own reply; code + device key in body",
    "POST /api/public/rsvp/{rsvp_code}/withdraw": "guest's own reply; code + device key in body",
    # Guest photos (11/16/2026): the invite code, plus the guest's device key
    # (header on upload, body otherwise) matched in the WHERE clause. The
    # approved list needs only the code, and returns no name or key.
    "POST /api/public/photos/{rsvp_code}": "guest upload; code + device key header; after the event only",
    "POST /api/public/photos/{rsvp_code}/mine": "guest's own photos; code + device key in body",
    "POST /api/public/photos/{rsvp_code}/{photo_id}/delete": "guest's own photo; code + device key in body",
    "POST /api/public/photos/{rsvp_code}/privacy": "guest's own photos' share switch; code + device key in body",
    "GET /api/public/photos/{rsvp_code}": "host-APPROVED photos only, for invite holders; no names",
    "GET /api/public/invite-card/{rsvp_code}": "the invitation picture for the invite email; by the long invite code only, the facts the invite page already shows",
    "GET /api/public/host-photo/{rsvp_code}": "the host's own opt-in photo on her invite; by the long invite code only, never by event or studio id",
    "GET /api/public/email-card/{token}": "the picture at the top of an email; by its own 128-bit random token only (32 hex, strict shape), never by event id; what that email already says",
    "GET /api/public/calendar/{code}.ics": "calendar subscription feed; long host-minted code is the credential; dates and step names only",
    "GET /api/public/family/{code}": "read-only family link; long host-minted code is the credential; allow-listed plan (no guest names, money, contacts or codes)",
    # portal-respond: the portal_token in the BODY is the credential, matched
    # against metadata.portal_token stamped on the approval_request message.
    "POST /api/events/{event_id}/communication/messages/{message_id}/portal-respond":
        "portal_token in body is the credential",
    # ── main.py's own routes ────────────────────────────────────────────────
    "GET /health": "liveness probe — no data, no writes",
    "GET /api/capabilities": "booleans only (is X configured) — never a secret",
    # Device notifications (033): the VAPID PUBLIC key is public by definition —
    # every browser that subscribes is handed it, and it signs nothing. 503 when
    # unset. Subscribing and unsubscribing are signed in (routers/push.py).
    "GET /api/push/public-key": "the VAPID public key, public by design; no data, no writes",
    # ── Read-only reference feeds (board condition 6, 2026-11-02) ──────────
    # These serve no account data and write nothing, so there is no caller to
    # authenticate: the planner app calls them before and without sign-in.
    # THE COST WE ACCEPT, written down because nothing recorded it before:
    # anyone who finds the API can spend OUR third-party quota through them
    # (OpenWeather, BLS, Instacart, Kroger) and use the server as a fetcher for
    # the two lodging hosts. There is no per-IP rate limit today. If a quota
    # bill or a provider ban ever shows up, the fix is a rate limit or a
    # require_planner gate here — not a quieter allowlist.
    "GET /api/weather/status": "config presence only",
    "GET /api/relay/{path:path}": "PostHog relay: fixed upstream, no data of ours; the browser already sent these to PostHog directly",
    "POST /api/relay/{path:path}": "PostHog relay: fixed upstream, 1 MB cap, cookies and auth stripped (test_analytics_relay)",
    "GET /api/weather/geocode": "public reference data; spends OUR OpenWeather quota",
    "GET /api/weather/onecall": "public reference data; spends OUR OpenWeather quota",
    "GET /api/fares/status": "config presence only",
    "POST /api/fares/search": "host-started fare search; spends OUR Duffel quota, bounded by a per-address per-minute cap and FARES_DAILY_CAP (app/routers/fares.py)",
    "POST /api/venue/read": "host-pasted venue page read: one https URL, every SSRF guard in app/venue_read.py, fixed facts back, nothing stored or logged, 10 reads a minute per caller address and 8 in flight (app/routers/venue.py)",
    "GET /api/food-prices/status": "config presence only",
    "GET /api/food-prices": "public BLS averages, cached per region+month; spends OUR BLS quota",
    "GET /api/shopping/instacart/status": "config presence only",
    "POST /api/shopping/instacart-cart":
        "builds a shopping-list link from the body, stores nothing; spends OUR Instacart key",
    "GET /api/shopping/kroger/status": "config presence only",
    "POST /api/shopping/kroger/search-list":
        "public product prices; records a price observation insert-if-absent (never overwrites); list capped at 80; spends OUR Kroger client credentials",
    "GET /api/shopping/kroger/locations": "public store locations; spends OUR Kroger client credentials",
    "GET /api/lodging/unfurl":
        "https Airbnb/Vrbo listing hosts only, every redirect hop re-checked by safe_get (no SSRF)",
    "GET /api/lodging/results":
        "https Airbnb/Vrbo search pages only, same safe_get hop check (no SSRF)",
}

# Source markers that count as a caller gate.
GATES = (
    "require_planner",
    "require_fee_planner",
    "require_admin",             # admin console: app_metadata.role, server-side
    "stripe.Webhook.construct_event",   # Stripe signature verification (fixed 2026-08-07)
    "_verify_resend_signature",  # Resend (Svix) HMAC, main.py
)


def gate_calls(source):
    """Executed call syntax only; comments, strings, and bare names are not gates."""
    tree = ast.parse(textwrap.dedent(source))
    calls = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            name = ast.unparse(node.func)
            if name in GATES:
                calls.add(name)
    return calls


def test_documentation_cannot_impersonate_a_gate():
    assert not gate_calls('async def route():\n    """require_planner"""\n    # require_admin()\n    return "require_fee_planner()"')
    assert gate_calls('async def route():\n    await require_planner(None, None)') == {'require_planner'}


def _routes():
    for r in MOUNTED:
        for m in sorted(r.methods - {"HEAD", "OPTIONS"}):
            yield m, r


def _key(method, route):
    return f"{method} {route.path}"


def test_every_sensitive_route_is_gated_or_argued_public():
    ungated = []
    for method, r in _routes():
        src = inspect.getsource(r.endpoint)
        key = _key(method, r)
        if gate_calls(src):
            continue
        if key in PUBLIC:
            continue
        ungated.append(key)
    assert ungated == [], (
        "Routes with no caller gate and no argued PUBLIC entry: " + ", ".join(ungated)
    )


def test_public_allowlist_matches_reality():
    # An allowlist entry for a route that no longer exists (or now gates) is
    # stale doctrine — it would silently bless a FUTURE route at that path.
    keys = {_key(m, r) for m, r in _routes()}
    stale = [k for k in PUBLIC if k not in keys]
    assert stale == [], "PUBLIC entries with no matching route: " + ", ".join(stale)


def test_the_sweep_reaches_every_router_main_mounts():
    # The enumeration's own guard: if the walk ever stops descending into
    # included routers (a FastAPI upgrade changing the wrapper again), this
    # goes red instead of the sweep silently checking three routes.
    import app.main as main_mod
    import pathlib, re
    mounted = set(re.findall(r"app\.include_router\((\w+)\.router\)",
                             pathlib.Path(main_mod.__file__).read_text()))
    reached = {r.endpoint.__module__.rsplit(".", 1)[-1] for r in MOUNTED}
    assert len(mounted) >= 16, f"main.py mounts {len(mounted)} routers — parse broke?"
    assert mounted - reached == set(), f"mounted but not swept: {sorted(mounted - reached)}"


@pytest.fixture()
def bare_client():
    return TestClient(MOUNTED_APP, raise_server_exceptions=False)


def schema_value(schema, root=None):
    """Build structurally valid input: validation must not hide missing auth."""
    root = root or schema
    if "$ref" in schema:
        target = root
        for part in schema["$ref"].split("/")[1:]:
            target = target[part]
        return schema_value(target, root)
    if "default" in schema:
        return schema["default"]
    if "enum" in schema:
        return schema["enum"][0]
    if "const" in schema:
        return schema["const"]
    if "anyOf" in schema:
        return schema_value(next(x for x in schema["anyOf"] if x.get("type") != "null"), root)
    kind = schema.get("type")
    if kind == "object":
        return {k: schema_value(schema["properties"][k], root) for k in schema.get("required", [])}
    if kind == "array":
        return [schema_value(schema.get("items", {}), root) for _ in range(schema.get("minItems", 0))]
    if kind in ("integer", "number"):
        return max(1, schema.get("minimum", 1), schema.get("exclusiveMinimum", 0) + 1)
    if kind == "boolean":
        return False
    return "x" * max(1, schema.get("minLength", 1))


def test_planner_gated_routes_answer_401_bare(bare_client):
    hit = 0
    for method, r in _routes():
        src = inspect.getsource(r.endpoint)
        if not gate_calls(src) & {"require_planner", "require_admin", "require_fee_planner"}:
            continue
        path = r.path
        for name in r.param_convertors:
            path = path.replace("{" + name + "}", "INTERNAL_TEAM" if name == "channel_type" else "x")
        payload = schema_value(TypeAdapter(r.body_field.field_info.annotation).json_schema()) if r.body_field else None
        params = {f.alias: schema_value(TypeAdapter(f.field_info.annotation).json_schema())
                  for f in r.dependant.query_params if f.field_info.is_required()}
        resp = bare_client.request(method, path, json=payload, params=params)
        hit += 1
        # Valid route/body/query input must reach authentication. A validation
        # error is a broken probe, never evidence of an auth boundary.
        assert resp.status_code == 401, (
            f"{method} {path}: expected 401 bare, got {resp.status_code}"
        )
    assert hit >= 20, f"sweep only reached {hit} require_planner routes — wiring broke?"


# ── EVERY ROUTE OBJECT, RED-PROOFED (SEC-4 board 11/19/2026, condition C4) ──
# L10 was a sweep that saw only objects named `router`, so `public_router`'s
# stop routes and main.py's `@app` routes were invisible to it. This sweep reads
# the app's live route table, which holds every object main.py mounts. The test
# below pins that: each object main.py names in include_router(module.attr),
# public_router included, and each `@app.<method>` route must be in MOUNTED.
# `_unswept` is the check itself; the test after it red-proofs it by taking
# public_router's routes out and requiring the check to notice.

def _mounted_objects():
    import app.main as main_mod
    import importlib, pathlib, re
    src = pathlib.Path(main_mod.__file__).read_text()
    objs = {}
    for mod, attr in re.findall(r"app\.include_router\((\w+)\.(\w+)\)", src):
        objs[f"{mod}.{attr}"] = getattr(importlib.import_module(f"app.routers.{mod}"), attr)
    app_routes = sorted({(m.upper(), p) for m, p in
                         re.findall(r'^@app\.(get|post|put|patch|delete)\("([^"]+)"', src, re.M)})
    return objs, app_routes


def _unswept(mounted):
    """Route objects, or @app routes, with something the sweep would not see."""
    objs, app_routes = _mounted_objects()
    endpoints = {r.endpoint for r in mounted}
    keys = {(m, r.path) for r in mounted for m in r.methods}
    missing = [name for name, obj in objs.items()
               if not obj.routes or any(r.endpoint not in endpoints for r in obj.routes)]
    missing += [f"@app {m} {p}" for m, p in app_routes if (m, p) not in keys]
    return missing


def test_every_route_object_main_mounts_is_swept():
    objs, app_routes = _mounted_objects()
    assert "communication.public_router" in objs, "main.py no longer mounts public_router; the premise moved"
    assert len(objs) >= 30 and len(app_routes) >= 3, (len(objs), app_routes)
    assert _unswept(MOUNTED) == []


def test_the_object_check_goes_red_when_public_router_is_ignored():
    from app.routers import communication
    blind = [r for r in MOUNTED if r not in communication.public_router.routes]
    assert blind != MOUNTED, "public_router has no routes in MOUNTED; red-proof is vacuous"
    assert "communication.public_router" in _unswept(blind)


def test_the_object_check_goes_red_when_app_routes_are_ignored():
    import app.main as main_mod
    blind = [r for r in MOUNTED if r.endpoint.__module__ != main_mod.__name__]
    assert any(x.startswith("@app ") for x in _unswept(blind))


def test_no_public_entry_now_requires_sign_in():
    # Stale in the other direction: a route argued public that now gates. The
    # entry is a reason nobody re-reads, and it would bless a future ungated
    # route at that path (C4: "fail on stale entries").
    gated = {_key(m, r) for m, r in _routes() if gate_calls(inspect.getsource(r.endpoint))}
    assert sorted(k for k in PUBLIC if k in gated) == []


def test_every_public_route_has_a_reason():
    assert [k for k, why in PUBLIC.items() if not (why and why.strip())] == []


# ── THE TESTER'S ROUTE INVENTORY (C4), generated from this sweep ─────────────
# scripts/route_inventory.py writes docs/security/ROUTE_INVENTORY.md from
# inventory_rows(). This test fails when the committed file differs from what
# the code on this commit serves, so the inventory handed over always matches
# the SHA under test. Regenerate: python scripts/route_inventory.py

INVENTORY = __import__("pathlib").Path(__file__).resolve().parents[2] / "docs" / "security" / "ROUTE_INVENTORY.md"


def inventory_rows():
    import os
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    rows = []
    for method, r in _routes():
        gates = sorted(gate_calls(inspect.getsource(r.endpoint)))
        access = ("public: " + PUBLIC[_key(method, r)]) if not gates and _key(method, r) in PUBLIC \
            else ("gate: " + ", ".join(gates)) if gates else "UNGATED, NOT ARGUED"
        # File and function, not line: a line number would make this test fail
        # on any edit above the route, and the function name finds it as fast.
        f = inspect.getsourcefile(r.endpoint)
        rows.append((r.path, method, access, f"{os.path.relpath(f, root)} {r.endpoint.__name__}()"))
    return sorted(rows)


def render_inventory():
    rows = inventory_rows()
    pub = [x for x in rows if x[2].startswith("public: ")]
    out = [
        "# API route inventory (SEC-4, for the independent tester)",
        "",
        "Generated from the code by `backend/scripts/route_inventory.py`; do not edit by hand.",
        "`backend/tests/test_protected_routes_sweep.py` fails when this file differs from the routes",
        "the app serves, so it matches the commit it was committed in. Hand the tester this file",
        "from the SHA under test.",
        "",
        "- **gate** names the check the route's own code calls (`require_planner` is a signed-in",
        "  Supabase user; `require_admin` an admin role; `require_fee_planner` a signed-in planner",
        "  with the fee feature; the webhook entries verify a provider signature).",
        "- **public** routes take no sign-in on purpose. The reason names what stands in for it,",
        "  usually an unguessable code or token in the path or body.",
        "",
        f"{len(rows)} method-and-path pairs: {len(rows) - len(pub)} gated, {len(pub)} public.",
        "",
        "| Method | Path | Access | Source |",
        "|---|---|---|---|",
    ]
    for path, method, access, src in rows:
        out.append(f"| {method} | `{path}` | {access.replace('|', '/')} | `{src}` |")
    return "\n".join(out) + "\n"


def test_the_committed_inventory_matches_the_code():
    assert INVENTORY.exists(), "docs/security/ROUTE_INVENTORY.md missing; run python scripts/route_inventory.py"
    assert INVENTORY.read_text() == render_inventory(), \
        "ROUTE_INVENTORY.md is stale; run python scripts/route_inventory.py and commit it"


def test_the_inventory_lists_nothing_ungated_and_unargued():
    assert [r for r in inventory_rows() if r[2] == "UNGATED, NOT ARGUED"] == []
