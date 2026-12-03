"""Write docs/security/ROUTE_INVENTORY.md, the tester's route inventory (SEC-4 C4).

Run from backend/:  python scripts/route_inventory.py
The rows come from tests/test_protected_routes_sweep.py (the app's live route
table), and that test fails when the committed file is stale.
"""
import importlib.util
import pathlib
import sys

BACKEND = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
spec = importlib.util.spec_from_file_location(
    "sweep", BACKEND / "tests" / "test_protected_routes_sweep.py")
sweep = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sweep)
sweep.INVENTORY.write_text(sweep.render_inventory())
print(f"wrote {sweep.INVENTORY.relative_to(BACKEND.parent)}")
