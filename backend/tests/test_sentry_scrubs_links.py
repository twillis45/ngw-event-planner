# ─── THE SERVER'S SENTRY NEVER GETS A CAPABILITY LINK (REL review F2, 12/26/2026) ─
#
# /api/public/invite/{code}, ?g=TOKEN and signed storage links open things with
# no sign-in. send_default_pii=False leaves the address, the query string, the
# Referer and exception text as they are, so app/link_scrub.py cleans every
# string of every event. These tests run the real SDK with a transport that
# keeps what it is given: nothing is sent.
import ast
import json
import pathlib
import re
import sys
import types
from urllib.parse import quote

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
import sentry_sdk

import app.main as main_mod

SECRET = "capabilityBBBBBBBBBBBBBBBB"
ROOT = pathlib.Path(__file__).resolve().parents[2]


class _Kept(sentry_sdk.transport.Transport):
    def __init__(self):
        super().__init__()
        self.events = []

    def capture_envelope(self, envelope):
        for item in envelope.items:
            if item.headers.get("type") in ("event", "transaction"):
                self.events.append(item.payload.json)


@pytest.fixture
def client(monkeypatch):
    """The client main._init_sentry configures, on its own scope."""
    monkeypatch.setenv("SENTRY_DSN", "https://public@o0.ingest.sentry.io/0")
    inits = []
    monkeypatch.setattr(main_mod.sentry_sdk, "init", lambda **kw: inits.append(kw))
    assert main_mod._init_sentry() is True
    monkeypatch.undo()
    kept = _Kept()
    real = sentry_sdk.Client(**inits[0], transport=kept, default_integrations=False,
                             auto_enabling_integrations=False)
    with sentry_sdk.new_scope() as scope:
        scope.set_client(real)
        yield kept
    real.close()


def _links():
    return [
        f"https://app.example.test/?rsvp={SECRET}&reply=Yes",
        f"https://app.example.test/?g={SECRET}",
        f"https://x.supabase.co/storage/v1/object/sign/p/a.jpg?token={SECRET}",
        f"https://app.example.test/#provider_token={SECRET}",
        f"https://app.example.test/#provider_refresh_token={SECRET}",
        f"https://api.example.test/api/public/invite/{SECRET}",
        f"https://api.example.test/api/public/email/stop/{SECRET}",
        "https://app.example.test/in?next=" + quote(f"https://a.test/?rsvp={SECRET}&x=1", safe=""),
        "https://app.example.test/in?next=" + quote(quote(f"https://a.test/api/public/helper/{SECRET}", safe=""), safe=""),
    ]


def test_an_error_carries_no_link_anywhere(client):
    sentry_sdk.add_breadcrumb(category="httplib", message=_links()[0], data={"url": _links()[2]})
    event = {
        "message": " then ".join(_links()),
        "request": {"url": _links()[5], "query_string": f"g={SECRET}&reply=Yes",
                    "headers": {"referer": _links()[0]}},
        "extra": {"links": _links(), "nested": [{"url": u} for u in _links()]},
    }
    sentry_sdk.capture_event(event)
    try:
        raise RuntimeError(f"502 for url {_links()[2]}")
    except RuntimeError as exc:
        sentry_sdk.capture_exception(exc)
    assert len(client.events) == 2
    sent = json.dumps(client.events)
    assert SECRET not in sent
    assert "reply=Yes" in sent and "RuntimeError" in sent


@pytest.mark.parametrize("name", ["appid", "api_key", "key"])
def test_a_third_party_key_in_an_outgoing_call_is_not_sent(client, name):
    # The shape the SDK's httpx breadcrumb has: the query held on its own.
    for query in (f"{name}={SECRET}&q=Austin", f"q=Austin&{name}={SECRET}"):
        sentry_sdk.add_breadcrumb(category="httplib", data={"url": "https://api.example.test/x", "http.query": query})
    sentry_sdk.capture_message("the call failed")
    assert len(client.events) == 1
    sent = json.dumps(client.events)
    assert SECRET not in sent and "q=Austin" in sent


def _query_names_the_server_sends():
    """Keys of every `params` dict in app/: passed as params=, assigned, or added to."""
    for path in (ROOT / "backend/app").rglob("*.py"):
        for node in ast.walk(ast.parse(path.read_text())):
            dicts = []
            if isinstance(node, ast.keyword) and node.arg == "params":
                dicts = [node.value]
            elif isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name) and target.id == "params":
                        dicts = [node.value]
                    elif (isinstance(target, ast.Subscript) and isinstance(target.value, ast.Name)
                          and target.value.id == "params" and isinstance(target.slice, ast.Constant)):
                        yield target.slice.value
            for d in dicts:
                if isinstance(d, ast.Dict):
                    yield from (k.value for k in d.keys if isinstance(k, ast.Constant))


def test_every_credential_the_server_puts_in_a_query_is_listed():
    from app.link_scrub import LINK_SECRETS

    credential = re.compile(r"key|token|secret|appid|sig|password|auth", re.I)
    sent = {n for n in _query_names_the_server_sends() if credential.search(n)}
    assert {"appid", "api_key"} <= sent  # the reader still sees the calls
    assert sorted(sent - set(LINK_SECRETS)) == []


def test_a_transaction_carries_no_link(client):
    # A caller's sentry-trace header can turn sampling on at rate 0.
    sentry_sdk.capture_event({
        "type": "transaction", "transaction": _links()[6],
        "start_timestamp": "2026-12-26T00:00:00Z", "timestamp": "2026-12-26T00:00:01Z",
        "contexts": {"trace": {"trace_id": "a" * 32, "span_id": "b" * 16, "data": {"url": _links()[0]}}},
        "spans": [{"description": "GET " + _links()[2], "data": {"http.query": f"token={SECRET}"}}],
    })
    assert len(client.events) == 1
    assert SECRET not in json.dumps(client.events)


def test_every_public_route_the_app_serves_loses_its_code():
    from app.link_scrub import scrub_links

    def walk(routes):
        for r in routes:
            inner = getattr(r, "original_router", None)
            if inner is not None:
                yield from walk(inner.routes)
            elif getattr(r, "path", None):
                yield r.path

    secret_part = re.compile(r"\{\w*(code|token)\}")
    paths = [p for p in walk(main_mod.app.routes)
             if p.startswith("/api/public/") and secret_part.search(p)]
    assert "/api/public/email/stop/{token}" in paths
    leaked = [p for p in paths if SECRET in scrub_links("https://api.example.test" + secret_part.sub(SECRET, p))]
    assert leaked == []


@pytest.mark.parametrize("name", ["LINK_SECRETS", "TWO_PART_ROUTES"])
def test_the_server_and_the_browser_hold_the_same_list(name):
    from app import link_scrub

    js = (ROOT / "src/lib/sentry.js").read_text()
    found = re.search(name + r" = \[(.*?)\]", js, re.S)
    assert found, f"src/lib/sentry.js no longer declares {name}"
    assert sorted(re.findall(r"'([^']+)'", found.group(1))) == sorted(getattr(link_scrub, name))


def test_thousands_of_encoded_parameters_neither_overflow_nor_leak():
    from app.link_scrub import scrub_links

    assert SECRET not in scrub_links("/in?next=" + f"%26g%3D{SECRET}" * 20000)


def test_text_that_is_not_a_link_is_left_alone():
    from app.link_scrub import scrub_links

    for text in ["https://app.example.test/?img=1&rsvps=2&flag=3", "GET /api/events/e1/guests", 7, None, True]:
        assert scrub_links(text) == text
