"""Production CORS admits the app and its native shells, not development origins.

SEC-4 recheck, 12/2/2026 (docs/security/EXTERNAL_TEST_KIT.md §9): the live API
answered a preflight from `http://localhost:3000` and from a LAN address
(`http://192.168.1.50:5173`) with that origin allowed. Credentials are off and
auth is a bearer token, so this was Low, but the same lists also decide where a
Stripe checkout may send the payer back to (`app_origins.is_app_redirect`).

The rule now:
  * production (no flag): the two app origins, plus the native apps' WebView
    origins, which are real production clients: iOS `capacitor://localhost`,
    Android `https://localhost`. Nothing else, no regex.
  * development (`NGW_DEV_ORIGINS=1`): also `http://localhost:3000` and the
    localhost / LAN regex, so local and on-device testing still work.
An explicit `ALLOWED_ORIGINS` / `ALLOWED_ORIGIN_REGEX` in the environment still
wins, as before; `render.yaml`'s production value is checked below for the same
reason, because on Render it overrides the code default.
"""
import importlib
import re
from pathlib import Path

import pytest

APP = ["https://events.noguessworksystems.com", "https://twillis45.github.io"]
NATIVE = ["capacitor://localhost", "https://localhost"]
DEV = ["http://localhost:3000", "http://localhost:5199", "http://127.0.0.1:5233",
       "http://192.168.1.50:5173", "http://10.0.0.5:5199", "http://172.16.4.2:3000"]


def _config(monkeypatch, dev: bool):
    for k in ("ALLOWED_ORIGINS", "ALLOWED_ORIGIN_REGEX", "NGW_DEV_ORIGINS"):
        monkeypatch.delenv(k, raising=False)
    if dev:
        monkeypatch.setenv("NGW_DEV_ORIGINS", "1")
    import app.config as config
    return importlib.reload(config)


def _allowed(cfg, origin: str) -> bool:
    # What CORSMiddleware does: exact list membership, or a fullmatch of the regex.
    if "*" in cfg.ALLOWED_ORIGINS or origin in cfg.ALLOWED_ORIGINS:
        return True
    return bool(cfg.ALLOWED_ORIGIN_REGEX and re.fullmatch(cfg.ALLOWED_ORIGIN_REGEX, origin))


@pytest.fixture(autouse=True)
def _restore_config(monkeypatch):
    yield
    monkeypatch.undo()
    import app.config as config
    importlib.reload(config)


@pytest.mark.parametrize("origin", APP + NATIVE)
def test_production_admits_the_app_and_the_native_shells(monkeypatch, origin):
    assert _allowed(_config(monkeypatch, dev=False), origin)


@pytest.mark.parametrize("origin", DEV)
def test_production_refuses_development_origins(monkeypatch, origin):
    assert not _allowed(_config(monkeypatch, dev=False), origin)


@pytest.mark.parametrize("origin", ["http://events.noguessworksystems.com", "https://evil.example.com", "null"])
def test_production_refuses_the_rest(monkeypatch, origin):
    assert not _allowed(_config(monkeypatch, dev=False), origin)


@pytest.mark.parametrize("origin", APP + NATIVE + DEV)
def test_the_dev_flag_brings_local_and_lan_back(monkeypatch, origin):
    assert _allowed(_config(monkeypatch, dev=True), origin)


def test_render_production_value_has_no_development_origin():
    # On Render, ALLOWED_ORIGINS from render.yaml overrides the code default.
    text = (Path(__file__).resolve().parents[2] / "render.yaml").read_text()
    m = re.search(r"- key: ALLOWED_ORIGINS\s*(?:#[^\n]*)?\n\s*value:\s*([^\s#]+)", text)
    assert m, "render.yaml no longer sets ALLOWED_ORIGINS where this test looks"
    value = [o.strip() for o in m.group(1).split(",") if o.strip()]
    assert not [o for o in value if o.startswith("http://")], value
    for o in APP + NATIVE:
        assert o in value, (o, value)
