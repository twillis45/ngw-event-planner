"""Photo receipts: POST /api/ai/parse-receipt.

No network: Anthropic's httpx client is faked. A model reading a photo is a
claim, so what is pinned here is what the server refuses to pass on: a reading
with no total, text that is not JSON, a negative or NaN figure; and what it
never does: store or log the photo, or answer without a planner and a key.
"""
import base64
import json
import logging
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

import app.routers.ai as ai_mod

JPEG = b"\xff\xd8\xff\xe0" + b"fake-receipt-pixels-SECRET-4242" * 4
PNG = b"\x89PNG\r\n\x1a\n" + b"x" * 40
WEBP = b"RIFF\x00\x00\x00\x00WEBP" + b"x" * 40
b64 = lambda b: base64.b64encode(b).decode()  # noqa: E731

GOOD = {
    "legible": True, "store": "Harris Teeter", "date": "2026-12-05",
    "subtotal": 52.1, "tax": 3.3, "total": 55.4,
    "lines": [{"name": "Chicken wings", "qty": 2, "amount": 24.0}, {"name": "Chips", "qty": None, "amount": 4.5}],
}


class _Resp:
    def __init__(self, text, status=200):
        self._text, self._status = text, status
        self.status_code = status
        self.text = "UPSTREAM BODY SECRET"

    def raise_for_status(self):
        if self._status >= 400:
            raise httpx.HTTPStatusError("boom", request=httpx.Request("POST", "http://x"), response=self)

    def json(self):
        return {"content": [{"type": "text", "text": self._text}], "usage": {"output_tokens": 50}}


class _Fake:
    sent = []

    def __init__(self, text, status=200, raises=None):
        self.text, self.status, self.raises = text, status, raises

    async def __aenter__(self): return self
    async def __aexit__(self, *a): return False

    async def post(self, url, headers=None, json=None):
        _Fake.sent.append({"url": url, "headers": headers, "json": json})
        if self.raises:
            raise self.raises
        return _Resp(self.text, self.status)


def _client(monkeypatch, model_text=None, *, authed=True, key=True, status=200, raises=None):
    _Fake.sent = []
    model_text = json.dumps(GOOD) if model_text is None else model_text

    async def fake_require_planner(*a, **k):
        if not authed:
            raise HTTPException(401, "Unauthorized")
        return {"id": "planner-1"}

    async def no_budget(user_id):
        return None

    monkeypatch.setattr(ai_mod, "require_planner", fake_require_planner)
    monkeypatch.setattr(ai_mod, "is_orchestrator_configured", lambda: key)
    monkeypatch.setattr(ai_mod, "ANTHROPIC_KEY", "sk-ant-test" if key else None)
    monkeypatch.setattr(ai_mod, "_daily_budget", no_budget)
    monkeypatch.setattr(ai_mod, "_ai_rate", {})
    monkeypatch.setattr(ai_mod.httpx, "AsyncClient", lambda *a, **k: _Fake(model_text, status, raises))
    app = FastAPI(); app.include_router(ai_mod.router)
    return TestClient(app, raise_server_exceptions=True)


def post(c, image=JPEG, media="image/jpeg", **kw):
    return c.post("/api/ai/parse-receipt", json={"image_base64": b64(image), "media_type": media}, **kw)


def test_valid_parse_returns_a_clean_draft(monkeypatch):
    c = _client(monkeypatch)
    r = post(c)
    assert r.status_code == 200
    out = r.json()
    assert out["ok"] is True
    assert out["receipt"]["total"] == 55.4
    assert out["receipt"]["store"] == "Harris Teeter"
    assert out["receipt"]["date"] == "2026-12-05"
    assert out["receipt"]["lines"][0] == {"name": "Chicken wings", "qty": 2.0, "amount": 24.0}
    assert out["receipt"]["lines"][1]["qty"] is None
    assert "by a model" in out["disclaimer"] and "Check" in out["disclaimer"]
    # The photo went to the model as an image block, with a server-owned prompt.
    sent = _Fake.sent[0]["json"]
    assert sent["system"] == ai_mod.RECEIPT_SYSTEM
    assert sent["messages"][0]["content"][0]["source"]["media_type"] == "image/jpeg"
    assert "x-api-key" in _Fake.sent[0]["headers"]


def test_each_accepted_type_goes_through(monkeypatch):
    c = _client(monkeypatch)
    assert post(c, PNG, "image/png").status_code == 200
    assert post(c, WEBP, "image/webp").status_code == 200


def test_total_missing_is_refused_in_plain_words(monkeypatch):
    c = _client(monkeypatch, json.dumps({**GOOD, "total": None}))
    r = post(c)
    assert r.status_code == 422
    assert "total" in r.json()["reason"]


def test_zero_total_is_not_a_total(monkeypatch):
    assert post(_client(monkeypatch, json.dumps({**GOOD, "total": 0}))).status_code == 422


def test_unreadable_photo_is_refused(monkeypatch):
    c = _client(monkeypatch, json.dumps({"legible": False, "total": None, "lines": []}))
    r = post(c)
    assert r.status_code == 422
    assert "couldn't read" in r.json()["reason"]


def test_a_total_with_legible_missing_is_not_trusted(monkeypatch):
    bad = {k: v for k, v in GOOD.items() if k != "legible"}
    assert post(_client(monkeypatch, json.dumps(bad))).status_code == 422


def test_non_json_model_output_is_refused(monkeypatch):
    r = post(_client(monkeypatch, "Sure! The total looks like about fifty dollars."))
    assert r.status_code == 422
    assert r.json()["reason"]


def test_json_in_a_code_fence_is_still_read(monkeypatch):
    r = post(_client(monkeypatch, "```json\n" + json.dumps(GOOD) + "\n```"))
    assert r.status_code == 200 and r.json()["receipt"]["total"] == 55.4


def test_bad_numbers_are_refused(monkeypatch):
    cases = [
        '{"legible": true, "total": NaN, "lines": []}',
        '{"legible": true, "total": Infinity, "lines": []}',
        json.dumps({**GOOD, "total": -5}),
        json.dumps({**GOOD, "total": "55.40"}),
        json.dumps({**GOOD, "total": True}),
        json.dumps({**GOOD, "total": 9_999_999}),
        json.dumps({**GOOD, "tax": -1}),
        json.dumps({**GOOD, "subtotal": "x"}),
        json.dumps({**GOOD, "lines": [{"name": "Chips", "qty": None, "amount": -2}]}),
        json.dumps({**GOOD, "lines": [{"name": "Chips", "qty": 0, "amount": 2}]}),
        json.dumps({**GOOD, "lines": [{"name": "", "qty": None, "amount": 2}]}),
        json.dumps({**GOOD, "lines": [{"name": "Chips", "qty": None}]}),
        json.dumps({**GOOD, "lines": "chips"}),
    ]
    for text in cases:
        r = post(_client(monkeypatch, text))
        assert r.status_code == 422, text
        assert "reason" in r.json(), text


def test_lines_are_capped(monkeypatch):
    many = [{"name": f"Item {i}", "qty": None, "amount": 1.0} for i in range(ai_mod.RECEIPT_MAX_LINES + 15)]
    out = post(_client(monkeypatch, json.dumps({**GOOD, "lines": many}))).json()["receipt"]
    assert len(out["lines"]) == ai_mod.RECEIPT_MAX_LINES
    assert out["lines_truncated"] is True


def test_a_bad_date_and_a_blank_store_become_null_not_errors(monkeypatch):
    out = post(_client(monkeypatch, json.dumps({**GOOD, "date": "2026-13-45", "store": "  "}))).json()["receipt"]
    assert out["date"] is None and out["store"] is None


def test_oversize_image_is_refused(monkeypatch):
    c = _client(monkeypatch)
    monkeypatch.setattr(ai_mod, "RECEIPT_MAX_IMAGE_BYTES", 100)
    monkeypatch.setattr(ai_mod, "RECEIPT_MAX_BODY_BYTES", 100 * 4 // 3 + 4096)
    r = post(c, JPEG + b"y" * 200)
    assert r.status_code == 413 and "too large" in r.json()["reason"]
    assert _Fake.sent == []
    # A body over the cap is refused on its declared length, before it is read.
    monkeypatch.setattr(ai_mod, "RECEIPT_MAX_BODY_BYTES", 50)
    assert post(c).status_code == 413 and _Fake.sent == []


def test_wrong_type_is_refused(monkeypatch):
    c = _client(monkeypatch)
    assert post(c, JPEG, "image/gif").status_code == 415
    assert post(c, b"%PDF-1.4 not a photo", "image/jpeg").status_code == 415   # claims JPEG, is not
    assert post(c, JPEG, "image/png").status_code == 415                        # a JPEG claimed as PNG
    assert _Fake.sent == []


def test_garbage_body_is_refused(monkeypatch):
    c = _client(monkeypatch)
    assert c.post("/api/ai/parse-receipt", json={"image_base64": "!!!notbase64", "media_type": "image/jpeg"}).status_code == 422
    assert c.post("/api/ai/parse-receipt", json={"media_type": "image/jpeg"}).status_code == 422
    assert c.post("/api/ai/parse-receipt", content=b"not json").status_code == 422


def test_unauthenticated_is_401_and_nothing_is_sent(monkeypatch):
    c = _client(monkeypatch, authed=False)
    assert post(c).status_code == 401
    assert _Fake.sent == []


def test_no_key_is_503_with_a_reason(monkeypatch):
    c = _client(monkeypatch, key=False)
    r = post(c)
    assert r.status_code == 503
    assert "isn't turned on" in r.json()["reason"]
    assert _Fake.sent == []


def test_rate_limited_is_429_and_nothing_is_sent(monkeypatch):
    c = _client(monkeypatch)
    monkeypatch.setattr(ai_mod, "_rate_check", lambda uid: (False, 7))
    r = post(c)
    assert r.status_code == 429 and r.headers["retry-after"] == "7"
    assert r.json()["reason"]
    assert _Fake.sent == []


def test_the_daily_budget_still_applies(monkeypatch):
    c = _client(monkeypatch)

    async def spent(uid):
        raise HTTPException(429, "You've used today's AI help. It resets tomorrow.")
    monkeypatch.setattr(ai_mod, "_daily_budget", spent)
    assert post(c).status_code == 429 and _Fake.sent == []


def test_upstream_failure_is_a_plain_502(monkeypatch):
    assert post(_client(monkeypatch, status=500)).status_code == 502
    r = post(_client(monkeypatch, raises=httpx.ConnectError("down")))
    assert r.status_code == 502 and r.json()["reason"]


def test_the_photo_and_the_model_text_are_never_logged(monkeypatch, caplog):
    caplog.set_level(logging.DEBUG)
    post(_client(monkeypatch))                                   # ok
    post(_client(monkeypatch, "my SECRET reading is not json"))  # refused
    post(_client(monkeypatch, status=500))                       # upstream error
    log_text = "\n".join(r.getMessage() for r in caplog.records)
    assert "parse_receipt" in log_text and "outcome=ok" in log_text
    for secret in (b64(JPEG), "SECRET", "Harris Teeter", "55.4"):
        assert secret not in log_text


def test_status_reports_receipt_parse(monkeypatch):
    import asyncio
    monkeypatch.setattr(ai_mod, "is_orchestrator_configured", lambda: True)
    assert asyncio.run(ai_mod.ai_status())["receipt_parse"] is True
    monkeypatch.setattr(ai_mod, "is_orchestrator_configured", lambda: False)
    assert asyncio.run(ai_mod.ai_status())["receipt_parse"] is False
