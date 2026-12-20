"""Which routes let a co-host the host trusts with messaging in (F4-1, F4-3).

The rule lives in ONE place: rsvp._cohost_may_message, reached through the
`message=True` keyword on the two guards. A route that does not pass it admits
no co-host on the comms guard, and only READS on the studio-read guard. These
pins read the routers' source, so a new route cannot quietly widen the rule,
and a route that must ask cannot quietly stop asking.

All names are synthetic.
"""
import ast
import asyncio
import pathlib
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

import app.routers.communication as cm

ROUTERS = pathlib.Path(__file__).resolve().parent.parent / "app" / "routers"
GUARDS = ("_assert_event_access", "_assert_event_studio_read")

# (module, route function, guard) -> what the call passes as `message=`.
# "expr" = a computed condition (create_message). Everything not listed here
# must not pass `message=` at all.
ASKS = {
    ("communication", "guest_links_for_texts", "_assert_event_access"): "True",
    ("communication", "create_message", "_assert_event_access"): "expr",
    ("guest_messages", "host_reply", "_assert_event_studio_read"): "True",
    ("guest_messages", "host_block", "_assert_event_studio_read"): "True",
    ("announcements", "post_announcement", "_assert_event_studio_read"): "True",
    ("announcements", "remove_announcement", "_assert_event_studio_read"): "True",
    ("helper_link", "email_helper_job", "_assert_event_studio_read"): "True",
}


def _calls(path):
    tree = ast.parse(path.read_text())
    for fn in ast.walk(tree):
        if isinstance(fn, (ast.AsyncFunctionDef, ast.FunctionDef)):
            for node in ast.walk(fn):
                if isinstance(node, ast.Call) and getattr(node.func, "id", None) in GUARDS:
                    kw = {k.arg: k.value for k in node.keywords}
                    yield fn.name, node.func.id, kw.get("message")


def _seen():
    out = {}
    for path in sorted(ROUTERS.glob("*.py")):
        for fn, guard, msg in _calls(path):
            if fn.startswith("_assert_"):
                continue
            out[(path.stem, fn, guard)] = None if msg is None else (
                "True" if isinstance(msg, ast.Constant) and msg.value is True else "expr")
    return out


def test_only_the_send_routes_ask_for_the_messaging_allowance():
    asked = {k: v for k, v in _seen().items() if v is not None}
    assert asked == ASKS


def test_the_messaging_rule_has_one_source():
    # No router carries its own copy of the can_message lookup.
    for path in sorted(ROUTERS.glob("*.py")):
        if path.stem == "rsvp":
            continue
        assert "select can_message" not in path.read_text(), path.name
    assert "def _cohost_may_message" not in (ROUTERS / "communication.py").read_text()
    assert cm._cohost_may_message.__module__.endswith("routers.rsvp")


# ── the two send routes, through the real route code, stopped at the guard ────
def _client(monkeypatch):
    seen = []

    async def planner(*a, **k):
        return {"id": "cohost-1", "email": "co@example.test", "via": "jwt"}

    async def access(conn, event_id, principal, claim=True, message=False):
        seen.append(message)
        raise HTTPException(403, "stop here")

    class Conn: pass

    class Pool:
        def acquire(self):
            class Ctx:
                async def __aenter__(s): return Conn()
                async def __aexit__(s, *a): return False
            return Ctx()

    async def pool(): return Pool()

    monkeypatch.setattr(cm, "require_planner", planner)
    monkeypatch.setattr(cm, "_assert_event_access", access)
    monkeypatch.setattr(cm, "get_pool", pool)
    app = FastAPI(); app.include_router(cm.router)
    return TestClient(app), seen


@pytest.mark.parametrize("channel,mtype,asks", [
    ("CLIENT", "standard", True),
    ("INTERNAL_TEAM", "standard", False),
    ("CLIENT", "approval_request", False),
    ("CLIENT", "operational_update", False),
    ("CLIENT", "guest_impact_summary", False),
])
def test_create_message_gives_a_cohost_only_the_client_standard_send(monkeypatch, channel, mtype, asks):
    c, seen = _client(monkeypatch)
    body = {"message_type": mtype, "body": "See you at 3", "approval_context": "Menu"}
    assert c.post(f"/api/events/ev1/communication/channels/{channel}/messages", json=body).status_code == 403
    assert seen == [asks]


def test_the_text_links_route_asks_for_the_messaging_allowance(monkeypatch):
    c, seen = _client(monkeypatch)
    assert c.post("/api/events/ev1/communication/guest-links", json={"guest_ids": ["g1"]}).status_code == 403
    assert seen == [True]
