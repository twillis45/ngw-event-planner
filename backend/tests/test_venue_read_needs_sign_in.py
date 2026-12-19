"""POST /api/venue/read needs a signed-in host (owner, 12/19/2026).

Without it an anonymous caller could fill the in-flight slots with slow pages. The refusal comes before any rate-limit
slot is used and before any page is fetched."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers.venue as venue_router


def _client(monkeypatch):
    fetched = []

    async def fetch(url, **kw):
        fetched.append(url)
        return ("<meta property='og:site_name' content='Hall'>", "https://venue.test/")
    monkeypatch.setattr(venue_router, "fetch_public_page", fetch)
    venue_router._hits.clear()
    a = FastAPI()
    a.include_router(venue_router.router)
    return TestClient(a), fetched


def test_an_anonymous_read_is_refused_and_fetches_nothing(monkeypatch):
    c, fetched = _client(monkeypatch)
    r = c.post("/api/venue/read", json={"url": "https://venue.example.com/"})
    assert r.status_code == 401
    assert fetched == []


def test_a_refused_caller_uses_no_rate_limit_slot(monkeypatch):
    c, _ = _client(monkeypatch)
    for _ in range(venue_router.RATE_MAX + 3):
        assert c.post("/api/venue/read", json={"url": "https://venue.example.com/"}).status_code == 401
    assert venue_router._hits == {}
