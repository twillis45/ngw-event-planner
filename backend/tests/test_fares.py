# ── THE FARE LOOKUP (owner 12/13/2026): a host-started search through Duffel, server-side ──────────────
# The key lives in Render's env (DUFFEL_API_KEY), never in the repo or the browser. These tests pin the parts that
# matter: nothing is called without the key, the answer is the shape the app reads, a fare is never invented, and a
# runaway cannot spend our quota (a per-minute and a daily cap).
import pytest

from app.routers import fares

OFFER = {
    "id": "off_1", "total_amount": "640.50", "total_currency": "USD", "expires_at": "2027-03-01T12:00:00Z",
    "owner": {"name": "Delta Air Lines", "iata_code": "DL"},
    "slices": [
        {"duration": "PT3H15M", "segments": [{"departing_at": "2027-03-13T07:05:00", "arriving_at": "2027-03-13T09:20:00"}]},
        {"duration": "PT8H35M", "segments": [
            {"departing_at": "2027-03-18T06:10:00", "arriving_at": "2027-03-18T09:00:00"},
            {"departing_at": "2027-03-18T10:30:00", "arriving_at": "2027-03-18T13:45:00"}]},
    ],
}


def test_an_offer_becomes_the_shape_the_app_reads():
    o = fares._to_offer(OFFER)
    assert o == {
        "id": "off_1", "airline": "Delta Air Lines", "total": 640.5, "currency": "USD", "expiresAt": "2027-03-01T12:00:00Z",
        "departAt": "2027-03-13T07:05:00", "arriveAt": "2027-03-13T09:20:00", "stops": 0, "durationMin": 195,
        "back": {"departAt": "2027-03-18T06:10:00", "arriveAt": "2027-03-18T13:45:00", "stops": 1, "durationMin": 515},
    }


def test_a_one_way_offer_has_no_back_and_a_malformed_one_is_dropped():
    one = dict(OFFER, slices=OFFER["slices"][:1])
    assert "back" not in fares._to_offer(one)
    assert fares._to_offer({"id": "x"}) is None                     # no total, no slices: not a fare
    assert fares._to_offer(dict(OFFER, total_amount="free")) is None  # a total that is not a number is not shown


def test_the_cheapest_few_come_back_lowest_first():
    offers = [dict(OFFER, id=f"o{i}", total_amount=str(900 - i * 10)) for i in range(12)]
    out = fares._pick(offers)
    assert len(out) == fares.MAX_OFFERS
    assert [o["total"] for o in out] == sorted(o["total"] for o in out)
    assert out[0]["id"] == "o11"


def test_a_duration_in_iso_form_is_minutes():
    assert fares._minutes("PT3H15M") == 195
    assert fares._minutes("PT45M") == 45
    assert fares._minutes("P1DT2H") == 26 * 60
    assert fares._minutes("nonsense") is None


def test_the_search_body_is_one_adult_and_the_route():
    b = fares._body("iad", "cun", "2027-03-13", "2027-03-18")
    assert b["data"]["passengers"] == [{"type": "adult"}]
    assert [s["origin"] for s in b["data"]["slices"]] == ["IAD", "CUN"]
    assert len(fares._body("IAD", "CUN", "2027-03-13", None)["data"]["slices"]) == 1


@pytest.mark.parametrize("bad", [("IA", "CUN", "2027-03-13"), ("IAD", "CUNN", "2027-03-13"), ("IAD", "CUN", "03/13/2027"), ("1AD", "CUN", "2027-03-13")])
def test_a_bad_route_or_date_is_refused_before_any_call(bad):
    with pytest.raises(ValueError):
        fares._check(*bad, None)


def test_the_caps_stop_a_runaway(monkeypatch):
    fares._reset_caps()
    monkeypatch.setattr(fares, "PER_MINUTE", 2)
    monkeypatch.setattr(fares, "DAILY_CAP", 3)
    assert fares._allow("1.1.1.1") and fares._allow("1.1.1.1")
    assert not fares._allow("1.1.1.1")                 # third in a minute from one address
    assert fares._allow("2.2.2.2")                     # another address is its own bucket; this is the 3rd of the day
    assert not fares._allow("3.3.3.3")                 # the day's cap is spent


def test_no_key_means_not_configured(monkeypatch):
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", None)
    assert fares._configured() is False
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", "duffel_test_x")
    assert fares._configured() is True


# ── THE ROUTE, WITH DUFFEL MOCKED ────────────────────────────────────────────────────────────────────────
from fastapi import FastAPI
from fastapi.testclient import TestClient


class _Resp:
    def __init__(self, status, data):
        self.status_code, self._d = status, data

    def json(self):
        return self._d


def _client(monkeypatch, resp=None, boom=False, signed_in=True):
    fares._reset_caps()
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", "duffel_test_x")
    seen = {}

    class _AC:
        def __init__(self, *a, **k):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, url, json=None, headers=None):
            seen.update(url=url, json=json, headers=headers)
            if boom:
                raise RuntimeError("down")
            return resp

    monkeypatch.setattr(fares.httpx, "AsyncClient", _AC)
    async def signed_in_stub(*args):                       # a signed-in host (the refusal is tested below)
        return {"id": "host-1", "via": "supabase"}
    if signed_in:
        monkeypatch.setattr(fares, "require_planner", signed_in_stub, raising=False)
    app = FastAPI()
    app.include_router(fares.router)
    return TestClient(app), seen


GOOD = {"origin": "IAD", "destination": "CUN", "depart": "2027-03-13", "back": "2027-03-18"}


def test_a_search_returns_offers_with_their_source_and_time(monkeypatch):
    c, seen = _client(monkeypatch, _Resp(201, {"data": {"offers": [OFFER]}}))
    r = c.post("/api/fares/search", json=GOOD).json()
    assert r["status"] == "ok" and r["source"] == "Duffel" and r["searchedAt"]
    assert r["offers"][0]["airline"] == "Delta Air Lines" and r["offers"][0]["total"] == 640.5
    assert seen["headers"]["Authorization"] == "Bearer duffel_test_x"     # sent to Duffel only; never echoed back
    assert "duffel_test_x" not in str(r)


def test_no_offers_is_none_and_an_error_or_outage_is_unreachable(monkeypatch):
    c, _ = _client(monkeypatch, _Resp(201, {"data": {"offers": []}}))
    assert c.post("/api/fares/search", json=GOOD).json()["status"] == "none"
    c, _ = _client(monkeypatch, _Resp(500, {"errors": [{"message": "secret detail"}]}))
    r = c.post("/api/fares/search", json=GOOD).json()
    assert r["status"] == "unreachable" and r["offers"] == [] and "secret" not in str(r)
    assert r["reason"] == "http_500"                                   # the status code only, so a bad token is diagnosable
    c, _ = _client(monkeypatch, _Resp(403, {"errors": [{"type": "authentication_error", "code": "access_token_not_found", "message": "secret detail"}]}))
    r = c.post("/api/fares/search", json=GOOD).json()
    assert r["reason"] == "http_403:authentication_error:access_token_not_found" and "secret" not in str(r)
    c, _ = _client(monkeypatch, boom=True)
    assert c.post("/api/fares/search", json=GOOD).json()["status"] == "unreachable"


def test_no_key_is_503_and_a_bad_route_is_422_before_any_call(monkeypatch):
    c, seen = _client(monkeypatch, _Resp(201, {"data": {"offers": [OFFER]}}))
    assert c.post("/api/fares/search", json=dict(GOOD, origin="IA")).status_code == 422
    assert seen == {}                                                    # Duffel was never called
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", None)
    assert c.post("/api/fares/search", json=GOOD).status_code == 503
    assert c.get("/api/fares/status").json() == {"configured": False}


def test_the_seventh_search_in_a_minute_is_429(monkeypatch):
    c, _ = _client(monkeypatch, _Resp(201, {"data": {"offers": []}}))
    codes = [c.post("/api/fares/search", json=GOOD).status_code for _ in range(7)]
    assert codes[:6] == [200] * 6 and codes[6] == 429


def test_status_says_test_or_live_from_the_key_prefix_and_never_the_key(monkeypatch):
    c, _ = _client(monkeypatch, _Resp(201, {"data": {"offers": []}}))
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", "duffel_test_abc123secret")
    body = c.get("/api/fares/status").json()
    assert body == {"configured": True, "mode": "test"}
    assert "abc123" not in str(body)
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", "duffel_live_zzz")
    assert c.get("/api/fares/status").json() == {"configured": True, "mode": "live"}
    monkeypatch.setattr(fares, "DUFFEL_API_KEY", "something_else")
    assert c.get("/api/fares/status").json() == {"configured": True, "mode": ""}


# ── SIGN-IN (owner 12/22/2026): a search spends OUR Duffel quota, so an anonymous caller is refused first ─────────────
def test_an_anonymous_search_is_401_and_spends_nothing(monkeypatch):
    c, seen = _client(monkeypatch, _Resp(201, {"data": {"offers": [OFFER]}}), signed_in=False)   # the real require_planner answers
    r = c.post("/api/fares/search", json=GOOD)
    assert r.status_code == 401
    assert seen == {}                                  # Duffel was never called
    assert fares._day["n"] == 0 and fares._minute == {}  # a refused caller uses none of the caps


def test_the_search_limit_is_per_host_not_per_forwarded_address(monkeypatch):
    c, _ = _client(monkeypatch, _Resp(201, {"data": {"offers": []}}))
    codes = [c.post("/api/fares/search", json=GOOD, headers={"X-Forwarded-For": f"9.9.9.{i}"}).status_code for i in range(7)]
    assert codes[:6] == [200] * 6 and codes[6] == 429   # a changed header does not buy a fresh minute


def test_the_status_check_stays_open(monkeypatch):
    c, _ = _client(monkeypatch, _Resp(201, {"data": {"offers": []}}))
    assert c.get("/api/fares/status").status_code == 200
