"""NT4: a model reply cut off before it finished is refused, never passed on as whole.

Every route that reads a model's answer for the host, on every provider it can
use. The cut text below is deliberately parseable and valid, so only the stop
reason can catch it.
"""
import base64
import json
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers.ai as ai_mod

JPEG = b"\xff\xd8\xff\xe0" + b"pixels" * 8
RECEIPT = {"legible": True, "currency": "USD", "total": 55.4, "lines": []}
VENDOR = {"arrival_time": {"value": "14:00", "evidence": "at 2"}, "confidence": "high"}

# name, path, request body, the model's text
ROUTES = {
    "feature": ("/api/ai/feature", {"feature": "event_brief", "prompt": "x"}, "A brief that stops mid"),
    "document": ("/api/ai/extract-document", {"document_url": "https://s.example.com/a.pdf"},
                 json.dumps({"key_dates": [], "confidence": "high"})),
    "vendor-openai": ("/api/ai/parse-vendor-reply", {"reply_text": "at 2"}, json.dumps(VENDOR)),
    "vendor-claude": ("/api/ai/parse-vendor-reply", {"reply_text": "at 2", "provider": "claude"}, json.dumps(VENDOR)),
    "receipt": ("/api/ai/parse-receipt",
                {"image_base64": base64.b64encode(JPEG).decode(), "media_type": "image/jpeg"}, json.dumps(RECEIPT)),
}
CLAUDE = ("vendor-claude", "receipt")
CASES = [(r, why) for r in ROUTES
         for why in (("max_tokens", "model_context_window_exceeded", "refusal") if r in CLAUDE
                     else ("length", "content_filter"))]
WHOLE = [(r, why) for r in ROUTES for why in (("end_turn" if r in CLAUDE else "stop"), None)]


def _call(monkeypatch, route, reason):
    path, body, text = ROUTES[route]
    if route in CLAUDE:
        data = {"content": [{"type": "text", "text": text}], "stop_reason": reason, "usage": {}}
    else:
        data = {"choices": [{"message": {"content": text}, "finish_reason": reason}], "usage": {}}

    class Resp:
        def raise_for_status(self): return None
        def json(self): return data

    class Client:
        async def __aenter__(self): return self
        async def __aexit__(self, *a): return False
        async def post(self, *a, **k): return Resp()

    async def planner(*a, **k): return {"id": "planner-1"}
    async def budget(user_id): return True
    async def document(*a, **k): return b"%PDF-1.4", "application/pdf", "https://s.example.com/a.pdf"

    monkeypatch.setattr(ai_mod, "require_planner", planner)
    monkeypatch.setattr(ai_mod, "is_ai_configured", lambda: True)
    monkeypatch.setattr(ai_mod, "is_orchestrator_configured", lambda: True)
    monkeypatch.setattr(ai_mod, "_daily_budget", budget)
    monkeypatch.setattr(ai_mod, "_receipt_budget", budget)
    monkeypatch.setattr(ai_mod, "_ai_rate", {})
    monkeypatch.setattr(ai_mod, "safe_get", document)
    monkeypatch.setattr(ai_mod, "storage_allowed_hosts", lambda: ("s.example.com",))
    monkeypatch.setattr(ai_mod.httpx, "AsyncClient", lambda *a, **k: Client())
    app = FastAPI()
    app.include_router(ai_mod.router)
    return TestClient(app).post(path, json=body)


@pytest.mark.parametrize("route,reason", CASES)
def test_a_cut_off_reply_is_refused(monkeypatch, route, reason):
    r = _call(monkeypatch, route, reason)
    assert r.status_code == (422 if route == "receipt" else 502), r.text
    assert not {"ok", "text", "fields", "extracted", "receipt"} & set(r.json())


@pytest.mark.parametrize("route,reason", WHOLE)
def test_a_complete_reply_is_unchanged(monkeypatch, route, reason):
    r = _call(monkeypatch, route, reason)
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True
