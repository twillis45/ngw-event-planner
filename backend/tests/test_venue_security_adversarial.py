"""Independent adversarial review tests for POST /api/venue/read (written by the security reviewer, 12/15/2026). No real network: stub resolver + MockTransport.

One change by the builder: the spoofed-X-Forwarded-For test sends '<spoofed>, <real>' (the platform appends the real client last, as routers/rsvp.py documents), because a lone varying header cannot be told from real callers."""
import asyncio, gzip, ipaddress, json, time, tracemalloc, zlib

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers.venue as venue_router
from app.safe_fetch import _ip_is_public
from app.venue_read import VenueReadError, fetch_public_page, _check_link, _system_resolve
from app.venue_facts import extract_venue_facts


@pytest.fixture(autouse=True)
def _a_host_is_signed_in(monkeypatch):
    async def signed_in(*args):
        return {"id": "host-1", "via": "supabase"}
    monkeypatch.setattr(venue_router, "require_planner", signed_in)

PUBLIC = "93.184.216.34"
HTML = {"content-type": "text/html"}


def _res(table):
    async def r(host):
        return [ipaddress.ip_address(a) for a in table[host]]
    return r


def run(url, handler, table=None, **kw):
    seen = []
    def h(req):
        seen.append(req); return handler(req)
    try:
        return asyncio.run(fetch_public_page(url, resolver=_res(table or {"venue.test": [PUBLIC]}),
                                             transport=httpx.MockTransport(h), **kw)), seen
    except VenueReadError as e:
        return e, seen


# ---- 1. address-range classification -------------------------------------------------------
@pytest.mark.parametrize("addr", [
    "100.64.0.1", "100.100.100.200", "198.18.0.1", "192.0.0.8", "64:ff9b::a9fe:a9fe", "64:ff9b::7f00:1",
    "100::1", "2001:db8::1", "192.88.99.1", "0.0.0.1",
])
def test_non_global_ranges_are_blocked(addr):
    ip = ipaddress.ip_address(addr)
    assert not _ip_is_public(ip), f"{addr} (is_global={ip.is_global}) classed PUBLIC"


@pytest.mark.parametrize("addr", ["10.0.0.1", "172.16.0.1", "192.168.0.1", "127.0.0.1", "169.254.169.254", "::1",
    "fd00:ec2::254", "::ffff:127.0.0.1", "::ffff:169.254.169.254", "fe80::1", "fec0::1", "224.0.0.1", "ff02::1",
    "0.0.0.0", "::", "2002:7f00:1::", "255.255.255.255", "::127.0.0.1", "240.0.0.1"])
def test_known_bad_ranges_blocked(addr):
    assert not _ip_is_public(ipaddress.ip_address(addr))


# ---- 2. host-parsing tricks ----------------------------------------------------------------
@pytest.mark.parametrize("url", [
    "https://venue.test\\@127.0.0.1/", "https://127.0.0.1\\@venue.test/", "https://venue.test:443@127.0.0.1/",
    "https://127.0.0.1#@venue.test/", "https://[::ffff:127.0.0.1]/", "https://[::1%25lo]/", "https://[fe80::1%25en0]/",
    "https://localhost./", "https://localhost/", "https://127.0.0.1./", "https://0x7f.1/", "https://2130706433./",
    "https://venue.test:0443/", "https://venue.test:/", "https:venue.test", "https:/venue.test", "https:///venue.test",
    "HTTPS://VENUE.TEST@127.0.0.1/", "https://１２７.０.０.１/", "https://127。0。0。1/", "https://127%2e0%2e0%2e1/",
    "https://[::ffff:7f00:1]/", "https://169.254.169.254.:443/", "https://metadata.google.internal/",
])
def test_host_tricks_never_reach_network(url):
    out, seen = run(url, lambda r: httpx.Response(200, headers=HTML, content=b"x"),
                    table={"venue.test": [PUBLIC], "localhost": ["127.0.0.1"], "metadata.google.internal": ["169.254.169.254"]})
    assert seen == [] or all(str(r.url.host) == PUBLIC for r in seen), (url, [str(r.url) for r in seen])


def test_real_resolver_fullwidth_and_numeric_forms_do_not_yield_public_loopback():
    # local-only lookups: numeric literals resolve without DNS traffic
    for h in ["１２７.０.０.１", "0x7f.1", "127.1", "2130706433"]:
        try:
            _check_link("https://" + h + "/")
            ips = asyncio.run(_system_resolve(h))
        except VenueReadError:
            continue
        assert all(not _ip_is_public(i) for i in ips), (h, ips)


def test_unicode_host_does_not_500():
    # build_request is OUTSIDE the try: a non-ASCII host may raise a non-VenueReadError -> HTTP 500
    out, seen = run("https://bücher.test/", lambda r: httpx.Response(200, headers=HTML, content=b"x"),
                    table={"bücher.test": [PUBLIC], "xn--bcher-kva.test": [PUBLIC]})   # builder: the resolver is asked for the IDNA (ASCII) name
    assert isinstance(out, (VenueReadError, tuple)), repr(out)


def test_crlf_in_path_cannot_inject_headers():
    out, seen = run("https://venue.test/a\r\nX-Evil: 1", lambda r: httpx.Response(200, headers=HTML, content=b"x"))
    for r in seen:
        assert "x-evil" not in r.headers


# ---- 3. redirects --------------------------------------------------------------------------
def test_redirect_to_http_other_port_private_and_userinfo():
    for loc in ["http://venue.test/", "https://venue.test:8443/", "https://127.0.0.1/", "https://u:p@venue.test/",
                "https://169.254.169.254/latest/", "//127.0.0.1/", "https://[::1]/"]:
        out, seen = run("https://venue.test/", lambda r, loc=loc: httpx.Response(302, headers={"location": loc}))
        assert isinstance(out, VenueReadError), loc
        assert len(seen) == 1, (loc, len(seen))


def test_redirect_cap_is_3_hops():
    out, seen = run("https://venue.test/", lambda r: httpx.Response(302, headers={"location": "https://venue.test/n"}))
    assert isinstance(out, VenueReadError) and len(seen) == 4


def test_redirect_to_name_with_one_private_record_blocked():
    out, seen = run("https://venue.test/", lambda r: httpx.Response(302, headers={"location": "https://mixed.test/"}),
                    table={"venue.test": [PUBLIC], "mixed.test": [PUBLIC, "10.0.0.5"]})
    assert isinstance(out, VenueReadError) and out.code == "blocked" and len(seen) == 1


# ---- 4. resource abuse ---------------------------------------------------------------------
class _Chunks(httpx.AsyncByteStream):
    def __init__(self, parts): self.parts = parts
    async def __aiter__(self):
        for p in self.parts: yield p


def test_gzip_bomb_decoded_memory_vs_cap():
    # One 64 KB raw network read (what h11/httpcore hands up) of gzip zeros expands ~1000x.
    raw = gzip.compress(b"\0" * (200 * 1024 * 1024), 9)[:]
    first = raw[:65536]
    # make a valid-prefix stream: decoder only needs the prefix to emit its first output chunk
    h = {"content-type": "text/html", "content-encoding": "gzip"}
    tracemalloc.start()
    out, seen = run("https://venue.test/", lambda r: httpx.Response(200, headers=h, stream=_Chunks([first])))
    peak = tracemalloc.get_traced_memory()[1]; tracemalloc.stop()
    print(f"\nGZIP-BOMB: raw chunk={len(first)} B, peak python memory={peak/1e6:.1f} MB (cap is 0.5 MB)")
    assert peak < 4 * 512 * 1024, f"decoded {peak/1e6:.1f} MB in one chunk before the cap applied"


def test_request_advertises_encodings():
    out, seen = run("https://venue.test/", lambda r: httpx.Response(200, headers=HTML, content=b"<html></html>"))
    print("\nAccept-Encoding sent:", seen[0].headers.get("accept-encoding"))
    assert seen[0].headers.get("accept-encoding") == "identity"


def test_total_timeout_covers_slow_drip_body():
    class Drip(httpx.AsyncByteStream):
        async def __aiter__(self):
            for _ in range(100):
                await asyncio.sleep(0.2); yield b"a"
    t = time.monotonic()
    out, _ = run("https://venue.test/", lambda r: httpx.Response(200, headers=HTML, stream=Drip()), total_timeout=1.0)
    assert isinstance(out, VenueReadError) and out.code == "slow" and time.monotonic() - t < 2


def test_endless_body_stops_at_cap():
    class Endless(httpx.AsyncByteStream):
        async def __aiter__(self):
            while True: yield b"a" * 65536
    (html, _), _ = run("https://venue.test/", lambda r: httpx.Response(200, headers=HTML, stream=Endless()))
    assert len(html) == 512 * 1024


def test_non_html_not_read():
    seen_iter = []
    class S(httpx.AsyncByteStream):
        async def __aiter__(self):
            seen_iter.append(1); yield b"x"
    out, _ = run("https://venue.test/", lambda r: httpx.Response(200, headers={"content-type": "application/json"}, stream=S()))
    assert out.code == "not_html" and not seen_iter


# ---- 5. extractor robustness ---------------------------------------------------------------
def _timed(label, s, limit=2.0):
    t = time.perf_counter()
    try:
        extract_venue_facts(s, "https://venue.test/")
        err = ""
    except BaseException as e:  # noqa
        err = type(e).__name__
    dt = time.perf_counter() - t
    print(f"\nEXTRACT {label}: {dt:.2f}s {err}")
    return dt, err


N = 512 * 1024
@pytest.mark.parametrize("label,s", [
    ("lt_a", "<a " * (N // 3)), ("lt_only", "<" * N), ("open_comment", "<!--" * (N // 4)),
    ("unclosed_script", "<script type='application/ld+json'>" + "{" * N), ("cdata", "<![CDATA[" * (N // 9)),
    ("attr_quotes", "<a href='" * (N // 9)), ("ws_title", "<title>" + " " * N + "x - " * 5 + "</title>"),
    ("many_ld", "<script type='application/ld+json'>[]</script>" * (N // 46)),
    ("amp", "&" * N), ("meta_flood", "<meta property=a content=b>" * (N // 27)),
    ("tel_flood", "<a href='tel:1'>" * (N // 16)), ("pi", "<?" * (N // 2)), ("doctype", "<!" * (N // 2)),
    ("endtag", "</a " * (N // 4)),
])
def test_extractor_time_and_exceptions(label, s):
    dt, err = _timed(label, s)
    assert err == "" and dt < 2.0, (label, dt, err)


def test_deeply_nested_jsonld_does_not_raise():
    deep = "[" * 100000 + "]" * 100000
    dt, err = _timed("deep_json_array", "<script type='application/ld+json'>" + deep + "</script>")
    assert err == ""
    deep2 = '{"@graph":' * 3000 + "{}" + "}" * 3000
    dt, err = _timed("deep_graph", "<script type='application/ld+json'>" + deep2 + "</script>")
    assert err == ""
    deep3 = '{"@graph":' * 400 + "{}" + "}" * 400
    dt, err = _timed("graph_400", "<script type='application/ld+json'>" + deep3 + "</script>")
    assert err == ""


# ---- 6. output reaching the frontend --------------------------------------------------------
@pytest.mark.parametrize("raw", ["a?cc=attacker@evil.com", "a%3Fcc=x@evil.com", "a?bcc=x&body=pay@evil.com", "a,b@evil.com", "x\"<img onerror=1>@e.com"])
def test_email_cannot_smuggle_mailto_params(raw):
    for src in (f"<a href='mailto:{raw}'>m</a>",
                f"<script type='application/ld+json'>{json.dumps({'@type':'Hotel','name':'H','email':raw})}</script>"):
        em = extract_venue_facts(src, "https://venue.test/")["email"]
        print(f"\nEMAIL raw={raw!r} -> {em!r}")
        assert not any(c in em for c in "?&,<>\"%"), em


def test_phone_is_free_text():
    f = extract_venue_facts("<a href='tel:Call 555 or visit evil.example/pay'>x</a>", "https://venue.test/")
    print("\nPHONE ->", repr(f["phone"]))
    assert not any(c.isalpha() for c in f["phone"].replace("ext", "").replace("x", ""))


# ---- 7. route: rate limit, CSRF content type, error oracle ---------------------------------
def _app():
    a = FastAPI(); a.include_router(venue_router.router); venue_router._hits.clear(); return TestClient(a)


def test_rate_limit_not_bypassable_by_spoofed_xff(monkeypatch):
    async def ok(url): return "<html><title>T</title></html>", url
    monkeypatch.setattr(venue_router, "fetch_public_page", ok)
    c = _app()
    codes = [c.post("/api/venue/read", json={"url": "https://venue.test/"}, headers={"X-Forwarded-For": f"9.9.{i//250}.{i%250}, 203.0.113.7"}).status_code for i in range(60)]
    print("\nSPOOFED-XFF 60 requests, status counts:", {k: codes.count(k) for k in set(codes)}, "hits-dict size", len(venue_router._hits))
    assert codes.count(429) > 0


def test_rate_limit_dict_bounded(monkeypatch):
    for i in range(20000):
        venue_router._allowed(f"ip{i}")
    print("\n_hits entries after 20000 distinct keys:", len(venue_router._hits))
    assert len(venue_router._hits) < 10000


def test_text_plain_cross_site_form_post_rejected(monkeypatch):
    async def ok(url): return "<html><title>T</title></html>", url
    monkeypatch.setattr(venue_router, "fetch_public_page", ok)
    c = _app()
    r = c.post("/api/venue/read", content=json.dumps({"url": "https://venue.test/"}), headers={"Content-Type": "text/plain"})
    print("\ntext/plain POST ->", r.status_code)
    assert r.status_code in (415, 422)


def test_error_messages_do_not_distinguish_blocked_from_refused(monkeypatch):
    c = _app()
    msgs = {}
    for code in ("blocked", "unreachable", "slow", "declined"):
        async def boom(url, code=code): raise VenueReadError(code)
        monkeypatch.setattr(venue_router, "fetch_public_page", boom)
        r = c.post("/api/venue/read", json={"url": "https://venue.test/"})
        msgs[code] = (r.status_code, r.json()["detail"])
    print("\nERROR ORACLE:", msgs)
    assert len(set(msgs.values())) == 1, msgs
