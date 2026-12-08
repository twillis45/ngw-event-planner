# ── A SAMPLE PLAN IS NEVER SAVED OR SENT ─────────────────────────────────────
#
# Sample plans (src/data/sampleEvents*.js, the CRA seeds, the demo-* seeds) are
# exploration. The server must refuse their ids at the shared access guards so
# no event_owners row, channel, message or envelope is ever made for one.
# `demoqa-` ids are cloud-backed demo/QA events and MUST stay allowed, and so
# must every id shape a real plan is minted with.
#
# DB-free, asyncio.run style, matching tests/test_event_access_no_cross_studio_claim.py.
import asyncio
import inspect
import re
import sys
import types
from pathlib import Path

import pytest
from fastapi import HTTPException

if "asyncpg" not in sys.modules:  # match the existing suite
    try:
        import asyncpg  # noqa: F401
    except ImportError:
        _stub = types.ModuleType("asyncpg")
        _stub.Pool = object
        sys.modules["asyncpg"] = _stub

from app.sample_events import SAMPLE_PLAN_MESSAGE, refuse_sample_event_id
from app.routers import communication as C
from app.routers import docusign as D
from app.routers import rsvp as R

REPO = Path(__file__).resolve().parents[2]
DATA = REPO / "src" / "data"
MESSAGE = "Sample plans can't be saved or sent."


def _top_level_ids(path):
    # Both generated files list events as `  {` objects whose own id sits at
    # exactly four spaces of indent; nested rows (budget, guests) are deeper.
    ids = re.findall(r'^    "id": "([^"]+)",?$', path.read_text(encoding="utf-8"), re.M)
    assert ids, f"found no top-level ids in {path.name}: the file format changed"
    return ids


def _quoted_ids_after(path, marker):
    text = path.read_text(encoding="utf-8")
    line = next(l for l in text.splitlines() if marker in l)
    return re.findall(r"'((?:ev|demo)-[a-z0-9-]+)'", line)


SAMPLE_IDS = (
    _top_level_ids(DATA / "sampleEventsDMV.js")
    + _top_level_ids(DATA / "sampleEventsExtra.js")
    # the other bundled samples
    + re.findall(r"^  id: '([^']+)'", (DATA / "wandaGoldEvent.js").read_text(encoding="utf-8"), re.M)
    + re.findall(r"^  id: '([^']+)'", (DATA / "repastSampleEvent.js").read_text(encoding="utf-8"), re.M)
    + re.findall(r"SAMPLE_HOST_DINNER_DEMO_ID = '([^']+)'", (DATA / "sampleHostPlaybookDemo.js").read_text(encoding="utf-8"))
    # the CRA shell's own seeds
    + _quoted_ids_after(REPO / "src" / "App.js", "const SEED_EVENT_IDS")
    + ["ev-june", "demo-jun"]
)

# Every id shape a real plan is minted with, plus the QA/demo ids that stay allowed.
REAL_OR_ALLOWED_IDS = [
    "cust-lq3x9k2a-a1b2c3",       # hostv2 mintEventId (src/lib/eventIds.js)
    "ev-copy-lq3x9k2a",           # hostv2 duplicate-a-plan (HostShellV2.jsx)
    "ev-k3j9x2",                  # legacy CRA 'ev-' + uid(): a REAL client stub
    "ev-1",                       # the id the existing access tests use
    "demoqa-cookout-1",           # cloud-backed demo/QA events (DEMO_ID_PREFIX)
    "3f2b8c1e-9d4a-4f7e-8a21-0c5d6e7f8a9b",
]


def test_the_id_list_is_not_empty_and_covers_both_data_files():
    assert len(SAMPLE_IDS) >= 40
    assert "ev-dmv-wedding" in SAMPLE_IDS and "ev-x-engagement-party" in SAMPLE_IDS


@pytest.mark.parametrize("event_id", sorted(set(SAMPLE_IDS)))
def test_every_sample_id_is_refused_with_the_plain_403(event_id):
    with pytest.raises(HTTPException) as e:
        refuse_sample_event_id(event_id)
    assert e.value.status_code == 403
    assert e.value.detail == MESSAGE == SAMPLE_PLAN_MESSAGE


@pytest.mark.parametrize("event_id", REAL_OR_ALLOWED_IDS)
def test_real_and_demoqa_ids_are_allowed(event_id):
    assert refuse_sample_event_id(event_id) is None


@pytest.mark.parametrize("junk", [None, "", 0])
def test_a_missing_id_is_not_this_guards_business(junk):
    assert refuse_sample_event_id(junk) is None


class _TripwireDB:
    """Any query or write means the guard ran too late."""

    def __getattr__(self, name):
        raise AssertionError(f"touched the database ({name}) before refusing a sample id")


PLANNER = {"id": "user-alice", "email": "alice@a.test"}
SAMPLE = "ev-dmv-wedding"


@pytest.mark.parametrize("principal", [PLANNER, {"id": "dev", "via": "dev_token"}, None])
@pytest.mark.parametrize("claim", [True, False])
def test_comms_access_refuses_a_sample_before_any_read_or_owner_insert(principal, claim):
    with pytest.raises(HTTPException) as e:
        asyncio.run(C._assert_event_access(_TripwireDB(), SAMPLE, principal, claim=claim))
    assert (e.value.status_code, e.value.detail) == (403, MESSAGE)


@pytest.mark.parametrize("principal", [PLANNER, {"id": "dev", "via": "dev_token"}, None])
def test_studio_read_refuses_a_sample_before_any_read(principal):
    with pytest.raises(HTTPException) as e:
        asyncio.run(R._assert_event_studio_read(_TripwireDB(), SAMPLE, principal))
    assert (e.value.status_code, e.value.detail) == (403, MESSAGE)


def test_read_access_wrapper_inherits_the_refusal():
    with pytest.raises(HTTPException) as e:
        asyncio.run(C._assert_event_read_access(_TripwireDB(), "ev-x-wanda", PLANNER))
    assert e.value.detail == MESSAGE


def test_an_allowed_id_still_reaches_the_database_in_both_guards():
    for guard in (C._assert_event_access, R._assert_event_studio_read):
        with pytest.raises(AssertionError, match="touched the database"):
            asyncio.run(guard(_TripwireDB(), "demoqa-cookout-1", PLANNER))


@pytest.mark.parametrize("fn", [C._assert_event_access, R._assert_event_studio_read])
def test_the_guard_is_the_first_statement_not_buried_below_a_query(fn):
    body = inspect.getsource(fn).split('"""', 2)[2]  # after the docstring
    first_code = next(l.strip() for l in body.splitlines() if l.strip() and not l.strip().startswith("#"))
    assert first_code == "refuse_sample_event_id(event_id)"


def _envelope(event_id):
    return D.SendEnvelopeRequest(
        contract_url="https://example.test/c.pdf", document_name="c.pdf",
        vendor_name="Fake Florist", vendor_email="v@example.test",
        planner_name="Fake Planner", planner_email="p@example.test",
        event_name="Fake Event", event_id=event_id, vendor_id="v1", access_token="fake",
    )


def test_docusign_refuses_a_sample_event_id_in_the_body(monkeypatch):
    async def _planner(*a, **k):
        return PLANNER
    monkeypatch.setattr(D, "require_planner", _planner)
    monkeypatch.setattr(D, "is_docusign_configured", lambda: pytest.fail("reached DocuSign config"))
    with pytest.raises(HTTPException) as e:
        asyncio.run(D.send_envelope(_envelope("ev-x-engagement-party"), None, None))
    assert (e.value.status_code, e.value.detail) == (403, MESSAGE)


def test_docusign_lets_a_real_event_id_through_to_the_next_check(monkeypatch):
    async def _planner(*a, **k):
        return PLANNER
    monkeypatch.setattr(D, "require_planner", _planner)
    monkeypatch.setattr(D, "is_docusign_configured", lambda: False)
    with pytest.raises(HTTPException) as e:
        asyncio.run(D.send_envelope(_envelope("cust-lq3x9k2a-a1b2c3"), None, None))
    assert e.value.status_code == 503


# The two other event-id gates (the co-host invite sends an email; the pass
# route charges a card). Same one rule, same first-statement placement.
from app.routers import cohosts as CH
from app.routers import stripe_payments as SP


@pytest.mark.parametrize("guard", [CH._assert_host, SP._studio_for_event])
def test_cohost_and_pass_gates_refuse_a_sample_before_any_read(guard):
    with pytest.raises(HTTPException) as e:
        asyncio.run(guard(_TripwireDB(), SAMPLE, PLANNER))
    assert (e.value.status_code, e.value.detail) == (403, MESSAGE)


@pytest.mark.parametrize("fn", [CH._assert_host, SP._studio_for_event])
def test_cohost_and_pass_gates_call_the_shared_rule_first(fn):
    body = inspect.getsource(fn).split('"""', 2)[2]
    first_code = next(l.strip() for l in body.splitlines() if l.strip() and not l.strip().startswith("#"))
    assert first_code == "refuse_sample_event_id(event_id)"
