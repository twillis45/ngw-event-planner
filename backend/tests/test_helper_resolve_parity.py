"""The server's helper resolver and the client's read ONE table (data/helper_resolve_cases.json)."""
import json
import pathlib
import sys
import types

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
import app.routers.helper_link as hl_mod

_T = json.loads((pathlib.Path(__file__).parent / "data" / "helper_resolve_cases.json").read_text())


@pytest.mark.parametrize("c", _T["cases"], ids=[c["why"] for c in _T["cases"]])
def test_server_resolves_like_the_table(c):
    key, _ = hl_mod._resolve(c["owner"], _T["guests"], c["guestId"])
    assert (None if key.startswith("helper-") else key) == c["expect"]
