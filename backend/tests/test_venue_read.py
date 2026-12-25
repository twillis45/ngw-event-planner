"""POST /api/venue/read and the guarded page fetch behind it.

The server reads ONE page a host pasted, so every guard is tested: https only, port 443 only, no IP-literal or
numeric hosts, every resolved address public, every redirect hop re-checked (max 3), the connection pinned to
the address that was checked (DNS rebinding), 5 s total, 512 KB cap, text/html only, no cookies or auth
forwarded, nothing logged. No network: DNS is a stub and the transport is httpx.MockTransport."""
import asyncio
import ipaddress
import logging

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers.venue as venue_router
from app.venue_read import MAX_BYTES, VenueReadError, fetch_public_page

PUBLIC = "93.184.216.34"
PAGE = b"<html><head><title>Hall</title></head><body>ok</body></html>"


@pytest.fixture(autouse=True)
def _a_host_is_signed_in(monkeypatch):
    # The route needs a signed-in host (test_venue_read_needs_sign_in.py tests the refusal); these tests are about the read.
    async def signed_in(*args):
        return {"id": "host-1", "via": "supabase"}
    monkeypatch.setattr(venue_router, "require_planner", signed_in)


def resolver_for(table):
    calls = []

    async def resolve(host):
        calls.append(host)
        ans = table.get(host)
        if isinstance(ans, list) and ans and isinstance(ans[0], list):   # successive answers (rebinding)
            ans = ans.pop(0)
        if ans is None:
            raise VenueReadError("unreachable")
        return [ipaddress.ip_address(a) for a in ans]
    resolve.calls = calls
    return resolve


def run(url, resolver=None, handler=None, **kw):
    seen = []

    def h(request):
        seen.append(request)
        return handler(request) if handler else httpx.Response(200, headers={"content-type": "text/html; charset=utf-8"}, content=PAGE)
    resolver = resolver or resolver_for({"venue.test": [PUBLIC]})
    try:
        out = asyncio.run(fetch_public_page(url, resolver=resolver, transport=httpx.MockTransport(h), **kw))
    except VenueReadError as e:
        return e, seen, resolver
    return out, seen, resolver


def refused(url, code, **kw):
    err, seen, resolver = run(url, **kw)
    assert isinstance(err, VenueReadError), f"{url} was read"
    assert err.code == code, (url, err.code)
    assert seen == [], f"{url} reached the network"
    return resolver


def test_a_public_https_page_is_read():
    (html, final), seen, _ = run("https://venue.test/about")
    assert "ok" in html and final == "https://venue.test/about"
    assert seen[0].url.host == PUBLIC and seen[0].headers["host"] == "venue.test"   # pinned to the checked address


@pytest.mark.parametrize("url", ["http://venue.test/", "ftp://venue.test/", "file:///etc/passwd", "javascript:alert(1)", "//venue.test/", "venue.test", ""])
def test_only_https_links_are_read(url):
    refused(url, "bad_link")


@pytest.mark.parametrize("url", ["https://user:pw@venue.test/", "https://venue.test:8443/", "https://venue.test:80/", "https://venue.test:22/"])
def test_no_credentials_and_only_port_443(url):
    refused(url, "bad_link")


@pytest.mark.parametrize("url", [
    "https://127.0.0.1/", "https://10.0.0.5/", "https://192.168.1.1/", "https://169.254.169.254/latest/meta-data/",
    "https://[::1]/", "https://[fe80::1]/", "https://[::ffff:127.0.0.1]/", "https://[fd00::1]/",
    "https://2130706433/", "https://0x7f000001/", "https://0177.0.0.1/", "https://127.1/", "https://0/", "https://93.184.216.34/",
])
def test_ip_literals_and_numeric_hosts_are_refused_before_any_lookup(url):
    resolver = refused(url, "bad_link")
    assert resolver.calls == []


@pytest.mark.parametrize("answer", [["127.0.0.1"], ["10.1.2.3"], ["169.254.169.254"], ["::1"], ["0.0.0.0"], [PUBLIC, "10.0.0.5"], ["::ffff:10.0.0.1"]])
def test_a_name_that_resolves_to_a_non_public_address_is_refused(answer):
    refused("https://venue.test/", "blocked", resolver=resolver_for({"venue.test": answer}))


def test_dns_rebinding_cannot_move_the_connection():
    # The name answers public the first time and private the second. The connection goes to the address that was
    # checked, so the second answer is never used (and the lookup runs once for the one hop).
    r = resolver_for({"venue.test": [[PUBLIC], ["127.0.0.1"]]})
    (html, _), seen, resolver = run("https://venue.test/", resolver=r)
    assert [s.url.host for s in seen] == [PUBLIC]
    assert resolver.calls == ["venue.test"]


def test_a_redirect_to_a_private_address_is_refused():
    r = resolver_for({"venue.test": [PUBLIC], "inner.test": ["10.0.0.9"]})
    err, seen, _ = run("https://venue.test/", resolver=r, handler=lambda q: httpx.Response(302, headers={"location": "https://inner.test/admin"}))
    assert isinstance(err, VenueReadError) and err.code == "blocked"
    assert [s.url.host for s in seen] == [PUBLIC]


@pytest.mark.parametrize("loc", ["http://venue.test/x", "https://127.0.0.1/", "https://venue.test:8443/", "file:///etc/passwd"])
def test_a_redirect_to_a_bad_link_is_refused(loc):
    err, seen, _ = run("https://venue.test/", handler=lambda q: httpx.Response(301, headers={"location": loc}))
    assert isinstance(err, VenueReadError) and err.code == "bad_link"
    assert len(seen) == 1


def test_three_redirects_are_followed_and_a_fourth_is_not():
    def chain(n):
        def h(q):
            k = int(q.url.path.strip("/") or 0)
            return httpx.Response(302, headers={"location": f"https://venue.test/{k + 1}"}) if k < n else httpx.Response(200, headers={"content-type": "text/html"}, content=PAGE)
        return h
    (html, final), seen, _ = run("https://venue.test/", handler=chain(3))
    assert final == "https://venue.test/3" and len(seen) == 4
    err, seen, _ = run("https://venue.test/", handler=chain(4))
    assert isinstance(err, VenueReadError) and err.code == "unreachable" and len(seen) == 4


def test_an_oversize_page_is_cut_at_the_cap_not_buffered():
    big = b"<html><head><title>Big</title></head><body>" + b"x" * (2 * 1024 * 1024)
    (html, _), _, _ = run("https://venue.test/", handler=lambda q: httpx.Response(200, headers={"content-type": "text/html"}, content=big))
    assert len(html.encode()) <= MAX_BYTES == 512 * 1024


@pytest.mark.parametrize("ctype", ["application/json", "application/pdf", "image/png", "text/plain", ""])
def test_only_html_is_read(ctype):
    err, _, _ = run("https://venue.test/", handler=lambda q: httpx.Response(200, headers={"content-type": ctype}, content=b"{}"))
    assert isinstance(err, VenueReadError) and err.code == "not_html"


@pytest.mark.parametrize("status", [401, 403, 404, 429, 500])
def test_a_page_that_declines_is_said_plainly(status):
    err, _, _ = run("https://venue.test/", handler=lambda q: httpx.Response(status, headers={"content-type": "text/html"}, content=b"no"))
    assert isinstance(err, VenueReadError) and err.code == "declined"


def test_a_slow_page_gives_up_inside_the_total_timeout():
    async def slow_resolver(host):
        await asyncio.sleep(5)
        return [ipaddress.ip_address(PUBLIC)]
    err, _, _ = run("https://venue.test/", resolver=slow_resolver, total_timeout=0.2)
    assert isinstance(err, VenueReadError) and err.code == "slow"


def test_no_cookie_auth_or_caller_header_is_ever_sent():
    def h(q):
        if q.url.path == "/":
            return httpx.Response(302, headers={"location": "https://venue.test/2", "set-cookie": "sid=1; Path=/"})
        return httpx.Response(200, headers={"content-type": "text/html"}, content=PAGE)
    _, seen, _ = run("https://venue.test/", handler=h)
    for s in seen:
        names = {k.lower() for k in s.headers.keys()}
        assert not names & {"cookie", "authorization", "referer", "x-forwarded-for", "origin"}
        assert "@" not in s.headers["user-agent"] and "ngw" not in s.headers["user-agent"].lower()


# ── the route ──
def client(monkeypatch, result=None, error=None):
    async def fake(url, **kw):
        if error:
            raise error
        return result or ("<meta property='og:site_name' content='Hall'><a href='tel:+15555550100'>x</a>", "https://venue.test/about")
    monkeypatch.setattr(venue_router, "fetch_public_page", fake)
    venue_router._hits.clear()
    app = FastAPI()
    app.include_router(venue_router.router)
    return TestClient(app)


def test_the_route_returns_only_the_schema(monkeypatch):
    r = client(monkeypatch).post("/api/venue/read", json={"url": "https://venue.test/about"})
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"name", "kind", "street", "city", "region", "postcode", "country", "addressText", "phone", "email", "sourceHost", "found"}
    assert body["name"] == "Hall" and body["phone"] == "+15555550100" and body["sourceHost"] == "venue.test"


@pytest.mark.parametrize("code,status", [("bad_link", 400), ("blocked", 502), ("not_html", 502), ("declined", 502), ("slow", 502), ("unreachable", 502)])
def test_each_refusal_is_a_plain_fixed_sentence(monkeypatch, code, status):
    r = client(monkeypatch, error=VenueReadError(code)).post("/api/venue/read", json={"url": "https://venue.test/secret-path?token=abc"})
    assert r.status_code == status
    d = r.json()["detail"]
    assert isinstance(d, str) and d.endswith(".") and "secret-path" not in d and "venue.test" not in d


def test_the_url_is_never_logged(monkeypatch, caplog):
    caplog.set_level(logging.DEBUG)
    c = client(monkeypatch, error=VenueReadError("blocked"))
    c.post("/api/venue/read", json={"url": "https://venue.test/secret-path?token=abc"})
    assert "secret-path" not in caplog.text and "token=abc" not in caplog.text


def test_one_address_is_limited_per_minute(monkeypatch):
    c = client(monkeypatch)
    codes = [c.post("/api/venue/read", json={"url": "https://venue.test/"}).status_code for _ in range(12)]
    assert codes[:10] == [200] * 10 and codes[10:] == [429, 429]


def test_a_missing_or_huge_url_is_refused_by_the_schema(monkeypatch):
    c = client(monkeypatch)
    assert c.post("/api/venue/read", json={}).status_code == 422
    assert c.post("/api/venue/read", json={"url": "https://venue.test/" + "a" * 3000}).status_code == 422
    assert c.post("/api/venue/read", json={"url": "https://venue.test/", "extra": 1}).status_code == 422


def test_an_idn_host_is_read_by_its_ascii_name_and_never_a_500():
    from app.venue_read import _check_link
    host, target = _check_link("https://bücher.de/über")
    assert host == "xn--bcher-kva.de"
    with pytest.raises(VenueReadError):
        _check_link("https://１２７.０.０.１/")   # fullwidth digits fold to 127.0.0.1 and are refused as an IP


# ── limits: order of checks, and the worker thread under its wall clock ──
def test_a_read_refused_for_capacity_uses_none_of_the_callers_rate_budget(monkeypatch):
    c = client(monkeypatch)
    monkeypatch.setattr(venue_router, "_inflight", venue_router.MAX_INFLIGHT)
    assert [c.post("/api/venue/read", json={"url": "https://venue.test/"}).status_code for _ in range(10)] == [429] * 10
    assert venue_router._hits == {}                      # nothing was counted against the caller
    monkeypatch.setattr(venue_router, "_inflight", 0)
    assert c.post("/api/venue/read", json={"url": "https://venue.test/"}).status_code == 200


def test_a_timed_out_extraction_keeps_its_slot_until_the_worker_thread_really_ends(monkeypatch):
    import threading
    started, release = threading.Event(), threading.Event()

    def stuck(html, url):
        started.set()
        release.wait(10)
        return {}
    monkeypatch.setattr(venue_router, "extract_venue_facts", stuck)
    monkeypatch.setattr(venue_router, "EXTRACT_SECONDS", 0.05)
    c = client(monkeypatch)
    r = c.post("/api/venue/read", json={"url": "https://venue.test/"})
    try:
        assert started.is_set() and r.status_code == 502
        assert venue_router._inflight == 1               # the thread is still running, so the cap still counts it
    finally:
        release.set()
    for _ in range(100):
        if venue_router._inflight == 0:
            break
        threading.Event().wait(0.02)
    assert venue_router._inflight == 0
