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
    "legible": True, "currency": "USD", "store": "Harris Teeter", "date": "2026-12-05",
    "subtotal": 52.1, "tax": 3.3, "total": 55.4,
    "lines": [{"name": "Chicken wings", "qty": 2, "amount": 24.0}, {"name": "Chips", "qty": None, "amount": 28.1}],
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
        return True

    monkeypatch.setattr(ai_mod, "require_planner", fake_require_planner)
    monkeypatch.setattr(ai_mod, "is_orchestrator_configured", lambda: key)
    monkeypatch.setattr(ai_mod, "ANTHROPIC_KEY", "sk-ant-test" if key else None)
    monkeypatch.setattr(ai_mod, "_receipt_budget", no_budget)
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
        return False
    monkeypatch.setattr(ai_mod, "_receipt_budget", spent)
    r = post(c)
    assert r.status_code == 429 and _Fake.sent == [] and r.json()["reason"]


def test_photo_reads_have_their_own_lower_budget_key(monkeypatch):
    """Not ai:user: (shared with every text call). Its own key, 30 a day."""
    import asyncio
    seen = []

    async def fake_bump(conn, key, limit):
        seen.append((key, limit))
        return True

    class _Pool:
        def acquire(self):
            class _Ctx:
                async def __aenter__(s): return object()
                async def __aexit__(s, *a): return False
            return _Ctx()

    async def fake_pool():
        return _Pool()
    monkeypatch.setattr(ai_mod, "bump", fake_bump)
    monkeypatch.setattr(ai_mod, "get_pool", fake_pool)
    assert asyncio.run(ai_mod._receipt_budget("u-9")) is True
    assert seen == [("receipt:user:u-9", 30)]
    assert ai_mod.RECEIPT_DAILY_PER_USER < ai_mod.AI_DAILY_PER_USER

    async def over(conn, key, limit):
        return False
    monkeypatch.setattr(ai_mod, "bump", over)
    assert asyncio.run(ai_mod._receipt_budget("u-9")) is False


def test_dollars_only_a_receipt_in_another_currency_is_refused(monkeypatch):
    for cur in ("EUR", "GBP", "CAD", None, "", "€", 5):
        r = post(_client(monkeypatch, json.dumps({**GOOD, "currency": cur})))
        assert r.status_code == 422, cur
        assert "dollars" in r.json()["reason"], cur
    no_field = {k: v for k, v in GOOD.items() if k != "currency"}
    assert post(_client(monkeypatch, json.dumps(no_field))).status_code == 422
    assert post(_client(monkeypatch, json.dumps({**GOOD, "currency": "usd"}))).status_code == 200


def test_the_prompt_says_dollars_only_and_never_to_add_a_tip(monkeypatch):
    s = ai_mod.RECEIPT_SYSTEM
    assert '"currency"' in s and "Never assume dollars" in s
    assert "tip" in s.lower() and "never add a tip to the total" in s.lower()


def test_checks_out_is_true_when_the_printed_arithmetic_holds(monkeypatch):
    assert post(_client(monkeypatch)).json()["receipt"]["checks_out"] is True


def test_checks_out_is_false_when_lines_do_not_sum_to_the_subtotal(monkeypatch):
    bad = {**GOOD, "lines": [{"name": "Wings", "qty": None, "amount": 24.0}]}      # 24.0 vs 52.10
    assert post(_client(monkeypatch, json.dumps(bad))).json()["receipt"]["checks_out"] is False


def test_checks_out_is_false_when_subtotal_plus_tax_is_not_the_total(monkeypatch):
    bad = {**GOOD, "total": 65.4}                       # e.g. a tip printed in the total
    assert post(_client(monkeypatch, json.dumps(bad))).json()["receipt"]["checks_out"] is False


def test_checks_out_is_null_when_nothing_can_be_checked(monkeypatch):
    bare = {"legible": True, "currency": "USD", "total": 12.5, "lines": []}
    assert post(_client(monkeypatch, json.dumps(bare))).json()["receipt"]["checks_out"] is None


def test_a_cent_of_rounding_still_checks_out():
    out = ai_mod.receipt_checks_out([{"name": "a", "qty": None, "amount": 10.01}, {"name": "b", "qty": None, "amount": 5.0}],
                                    False, 15.0, 1.0, 16.0)
    assert out is True


def test_truncated_lines_cannot_vouch_for_the_subtotal():
    # 60 of 75 lines kept: their sum says nothing about the subtotal, so that check is skipped.
    assert ai_mod.receipt_checks_out([{"name": "a", "qty": None, "amount": 1.0}], True, 99.0, None, 99.0) is None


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


# ── The contract with the browser ────────────────────────────────────────────
# tests/fixtures/receipt_parse_contract.json holds the response shapes this route
# really sends. This test fails if the route stops producing them, and the jest
# test src/lib/__tests__/receiptContract.test.js feeds the same file to the
# browser's readingFrom and parseReceiptPhoto, so neither side can drift alone.
import pathlib  # noqa: E402

CONTRACT = pathlib.Path(__file__).parent / "fixtures" / "receipt_parse_contract.json"


def real_shapes(monkeypatch):
    ok = post(_client(monkeypatch))
    refused = post(_client(monkeypatch, json.dumps({**GOOD, "total": None})))
    wrong_currency = post(_client(monkeypatch, json.dumps({**GOOD, "currency": "EUR"})))
    no_key = post(_client(monkeypatch, key=False))
    monkeypatch.setattr(ai_mod, "_rate_check", lambda uid: (False, 7))
    slow = post(_client(monkeypatch))
    return {
        "ok_200": ok.json(),
        "no_total_422": refused.json(),
        "not_dollars_422": wrong_currency.json(),
        "not_configured_503": no_key.json(),
        "rate_limited_429": slow.json(),
        "statuses": {"ok_200": ok.status_code, "no_total_422": refused.status_code, "not_dollars_422": wrong_currency.status_code,
                     "not_configured_503": no_key.status_code, "rate_limited_429": slow.status_code},
    }


def test_the_route_sends_exactly_the_shapes_the_browser_contract_file_holds(monkeypatch):
    assert real_shapes(monkeypatch) == json.loads(CONTRACT.read_text())
