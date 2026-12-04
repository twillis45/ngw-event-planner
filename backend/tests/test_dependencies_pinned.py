"""Every package the backend installs, direct or transitive, is pinned.

12/4/2026: opentelemetry-api 1.46.0 was published between two CI runs of the
same commit. Nothing pinned it (fastapi pulls it in), so the Deploy run got it,
fastapi 0.163.1's telemetry called its changed get_logger(), and 407 backend
tests failed. Render's backend build runs the same unpinned install.

The class: a transitive dependency nobody pinned. The one source is
constraints.txt, which requirements.txt loads with -c, so CI and Render resolve
the same versions. This walks the installed dependency graph from the declared
roots and fails on any package that constraints.txt does not pin, or that is
installed at a version other than the pin.
"""
from importlib import metadata
from pathlib import Path

from packaging.requirements import Requirement
from packaging.utils import canonicalize_name

BACKEND = Path(__file__).resolve().parents[1]


def _lines(name):
    for raw in (BACKEND / name).read_text(encoding="utf-8").splitlines():
        line = raw.split("#", 1)[0].strip()
        if line and not line.startswith("-"):
            yield line


def _pins():
    pins = {}
    for line in _lines("constraints.txt"):
        req = Requirement(line)
        spec = str(req.specifier)
        assert spec.startswith("==") and "," not in spec, f"constraints.txt: {line!r} is not an exact pin"
        pins[canonicalize_name(req.name)] = spec[2:]
    return pins


def _installed_graph():
    roots = [Requirement(l) for f in ("requirements.txt", "requirements-dev.txt") for l in _lines(f)]
    seen, stack = {}, [(r, set(r.extras)) for r in roots]
    while stack:
        req, extras = stack.pop()
        name = canonicalize_name(req.name)
        prev = seen.get(name)
        if prev is not None and extras <= prev:
            continue
        seen[name] = (prev or set()) | extras
        dist = metadata.distribution(req.name)
        for dep in map(Requirement, dist.requires or []):
            env_extras = [""] + sorted(seen[name])
            if dep.marker is None or any(dep.marker.evaluate({"extra": e}) for e in env_extras):
                stack.append((dep, set(dep.extras)))
    return {n: metadata.version(n) for n in seen}


def test_constraints_is_loaded_by_requirements():
    assert "-c constraints.txt" in (BACKEND / "requirements.txt").read_text(encoding="utf-8").splitlines()


def test_every_installed_dependency_is_pinned_at_its_installed_version():
    pins = _pins()
    graph = _installed_graph()
    unpinned = sorted(n for n in graph if n not in pins)
    drifted = sorted(f"{n} {v} (pinned {pins[n]})" for n, v in graph.items() if n in pins and pins[n] != v)
    assert not unpinned, f"not pinned in constraints.txt: {unpinned}"
    assert not drifted, f"installed version differs from constraints.txt: {drifted}"
