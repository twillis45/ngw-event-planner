"""What the server sends to OpenAI. No network: httpx is faked, so no key is used.

gpt-4o and gpt-4o-mini shut down 2027-01-14
(developers.openai.com/api/docs/deprecations). Their listed replacement,
gpt-6-luna, is a reasoning model, so the request shape changes too.
"""
import json
import sys
import types

import pytest

# Stub asyncpg at import time (C extension, not installed in test env)
if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

from fastapi import FastAPI                        # noqa: E402
from fastapi.testclient import TestClient          # noqa: E402

import app.routers.ai as ai_mod                    # noqa: E402

PARSE = {"reply_text": "arrive at 2", "provider": "openai"}
DOC = {"document_url": "https://files.example-project.supabase.co/c"}

# route, body, fetched document type (document route only), output cap
CASES = [
    ("/api/ai/feature", {"feature": "message", "prompt": "hi"}, None, ai_mod.AI_FEATURE_MAX_TOKENS),
    ("/api/ai/parse-vendor-reply", PARSE, None, ai_mod.AI_FEATURE_MAX_TOKENS),
    ("/api/ai/extract-document", DOC, "application/pdf", 1500),
    ("/api/ai/extract-document", DOC, "image/png", 1500),
]


@pytest.mark.parametrize("route,body,doc_type,cap", CASES, ids=["feature", "vendor-reply", "pdf", "image"])
def test_the_openai_request_fits_gpt_6_luna(monkeypatch, route, body, doc_type, cap):
    sent = []

    class _Resp:
        def raise_for_status(self): return None
        def json(self): return {"choices": [{"message": {"content": json.dumps({})}}]}

    class _Client:
        def __init__(self, *a, **k): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *a): return False
        async def post(self, url, **k):
            sent.append(k["json"])
            return _Resp()

    async def planner(*a, **k):
        return {"id": "planner-1"}

    async def no_budget(*a, **k):
        return None

    async def fetched(url, **k):
        return b"bytes", doc_type, url

    ai_mod._ai_rate.clear()
    monkeypatch.setattr(ai_mod, "require_planner", planner)
    monkeypatch.setattr(ai_mod, "_daily_budget", no_budget)
    monkeypatch.setattr(ai_mod, "safe_get", fetched)
    monkeypatch.setattr(ai_mod, "is_ai_configured", lambda: True)
    monkeypatch.setattr(ai_mod.httpx, "AsyncClient", _Client)
    app = FastAPI()
    app.include_router(ai_mod.router)

    assert TestClient(app).post(route, json=body).status_code == 200
    payload, = sent
    assert payload["model"] == "gpt-6-luna"
    # `max_tokens` is deprecated and reasoning models reject it.
    assert payload["max_completion_tokens"] == cap
    assert "max_tokens" not in payload
    # The default effort is medium, and reasoning tokens count against the cap:
    # a long think could leave no visible answer.
    assert payload["reasoning_effort"] == "none"
    assert "temperature" not in payload
