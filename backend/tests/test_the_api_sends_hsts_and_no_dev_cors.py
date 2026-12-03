# ─── THE API SENDS HSTS AND REFUSES DEVELOPMENT ORIGINS (Stage 9 K13, 12/3/2026) ───
#
# K13, due before the SEC-4 independent tester starts (start ≤ 12/18/2026):
# remove the CORS development origins from the production API, and send
# Strict-Transport-Security from the API.
#
# test_cors_production_origins.py pins the origin LISTS in app.config. These
# tests go through the real app (app.main and its CORSMiddleware) as configured
# with no CORS env and no NGW_DEV_ORIGINS, which is how production is set up
# apart from render.yaml's ALLOWED_ORIGINS (pinned in that other file). They
# check the headers a browser actually sees:
#   * a preflight from a development origin gets no Access-Control-Allow-Origin;
#   * the app origins and the native shells still get theirs;
#   * every response, including a refused preflight and a 404, carries
#     `strict-transport-security: max-age=2592000`: one month, the same value
#     the front end's edge sends (live check 12/3/2026), with no includeSubDomains
#     and no preload yet.
import os
import sys
import types

import pytest

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

from fastapi.testclient import TestClient

import app.main as main_mod

HSTS = "max-age=2592000"
APP = ["https://events.noguessworksystems.com", "https://twillis45.github.io"]
NATIVE = ["capacitor://localhost", "https://localhost"]
DEV = ["http://localhost:3000", "http://127.0.0.1:5233", "http://192.168.1.50:5173",
       "http://10.0.0.5:5199", "http://172.16.4.2:3000"]

client = TestClient(main_mod.app)


def _preflight(origin):
    return client.options("/health", headers={
        "Origin": origin, "Access-Control-Request-Method": "GET"})


def test_premise_the_app_was_built_with_the_production_cors_config():
    # If the test process had a CORS env or the dev flag, the checks below would
    # be testing some other config. Fail loudly rather than pass on the wrong one.
    for k in ("ALLOWED_ORIGINS", "ALLOWED_ORIGIN_REGEX", "NGW_DEV_ORIGINS"):
        assert k not in os.environ, k
    assert main_mod.ALLOWED_ORIGIN_REGEX == ""
    assert sorted(main_mod.ALLOWED_ORIGINS) == sorted(APP + NATIVE)


@pytest.mark.parametrize("origin", DEV + ["https://evil.example.com", "null"])
def test_a_development_origin_gets_no_allow_origin(origin):
    r = _preflight(origin)
    assert "access-control-allow-origin" not in r.headers, (origin, dict(r.headers))
    g = client.get("/health", headers={"Origin": origin})
    assert "access-control-allow-origin" not in g.headers, (origin, dict(g.headers))


@pytest.mark.parametrize("origin", APP + NATIVE)
def test_the_app_and_native_shells_keep_theirs(origin):
    r = _preflight(origin)
    assert r.status_code == 200
    assert r.headers.get("access-control-allow-origin") == origin


@pytest.mark.parametrize("request_", [
    lambda: client.get("/health"),
    lambda: client.get("/health", headers={"Origin": APP[0]}),
    lambda: _preflight(APP[0]),
    lambda: _preflight("http://localhost:3000"),          # a refused preflight (400)
    lambda: client.get("/no-such-route-k13"),             # a 404
], ids=["get", "get-with-origin", "preflight", "refused-preflight", "not-found"])
def test_every_response_carries_hsts(request_):
    r = request_()
    assert r.headers.get("strict-transport-security") == HSTS, (r.status_code, dict(r.headers))


def test_hsts_has_no_include_subdomains_and_no_preload_yet():
    v = client.get("/health").headers.get("strict-transport-security", "")
    assert "includesubdomains" not in v.lower() and "preload" not in v.lower(), v
