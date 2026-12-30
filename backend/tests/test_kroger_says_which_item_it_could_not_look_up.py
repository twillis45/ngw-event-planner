"""An item the store service refused is not an item the store does not carry (REVIEW-eggs2, 12/29/2026).

Both came back `matched: False`, and the app then said "No price found at [store]" of a lookup that never happened.
"""
import asyncio

from app.routers import kroger


class _Resp:
    def __init__(self, status, body):
        self.status_code, self._body, self.text = status, body, ""

    def json(self):
        return self._body


class _Client:
    def __init__(self, *a, **k):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def get(self, url, params=None, headers=None):
        return _Resp(429, {}) if params["filter.term"] == "eggs" else _Resp(200, {"data": []})


def test_a_refused_item_is_marked_failed_and_an_empty_answer_is_not(monkeypatch):
    async def token():
        return "t"

    async def nothing(*a):
        return 0

    monkeypatch.setattr(kroger, "_configured", lambda: True)
    monkeypatch.setattr(kroger, "_get_token", token)
    monkeypatch.setattr(kroger, "_persist_observations", nothing)
    monkeypatch.setattr(kroger.httpx, "AsyncClient", _Client)
    req = kroger.SearchListRequest(items=[{"name": "Eggs", "term": "eggs"}, {"name": "Ham", "term": "ham"}], locationId="09700001")
    out = asyncio.run(kroger.kroger_search_list(req))
    assert out["results"] == [{"name": "Eggs", "matched": False, "failed": True}, {"name": "Ham", "matched": False}]
