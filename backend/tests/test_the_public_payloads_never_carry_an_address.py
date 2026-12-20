"""NO PAGE A STRANGER OPENS CARRIES THE HOST'S ADDRESS AS HER NAME (nye25 root H, 12/16/2026).

outward.host_name_for skips an email address and takes the next real source. The
public invite whitelisted the RAW `hostNames` beside the computed `hostName`, and
family's WHEN_WHERE did the same, so an event whose host line was only an address
shipped it to the guest page ("Hosted by <address>") even though hostName was
withheld. The computed `hostName` is the one field a guest-facing payload carries
for who hosts; the raw `hostNames` is never shipped.

Pinned for each public payload: the invite, the family plan, the helper page, the
vendor brief. The client half, rendered, is
hostv2/test/theHostIsNeverNamedByAnAddressOnAGuestPage.test.mjs.
"""
import asyncio
import json

import pytest

from app import outward as O
from app.routers import family_view as fv
from app.routers import helper_link as hl
from app.routers import rsvp as R
from app.routers import vendor_brief as vb

from tests._wanda_sample import INVITE_CODE, wanda

ADDR = "host.person@example.com"
OTHER = "rsvp.desk@example.org"


def _event(**host):
    ev = wanda()
    for k in ("host", "hostName", "hostNames"):
        ev.pop(k, None)
    ev.update(host)
    ev["rsvpCode"] = INVITE_CODE
    return ev


def _invite(ev):
    class Conn:
        async def fetchrow(self, sql, *a):
            return {"id": ev.get("id", "ev-1"), "data": ev, "host_photo": None}
    return asyncio.run(R._resolve_event(Conn(), INVITE_CODE))[1]


def _helper(ev):
    ev = {**ev, "timeline": [{"id": "t1", "task": "Bring chairs", "owner": "Jordan"}],
          "guests": [{"id": "g1", "name": "Jordan Avery"}]}
    return hl.build_helper_payload(ev, "g1")


def _vendor(ev):
    return vb.build_vendor_brief_payload({"id": "v1", "name": "Demo DJ", "category": "DJ"}, "ev-1", ev)


PAYLOADS = {"invite": _invite, "family": fv.family_projection, "helper": _helper, "vendor": _vendor}


@pytest.mark.parametrize("kind", sorted(PAYLOADS))
@pytest.mark.parametrize("host", [
    {"hostNames": ADDR},
    {"hostName": ADDR},
    {"hostName": ADDR, "hostNames": ADDR},
    {"hostName": ADDR, "hostNames": OTHER, "host": ADDR},
    {"hostNames": [ADDR, OTHER]},
])
def test_an_address_is_never_shipped_as_the_host(kind, host):
    payload = PAYLOADS[kind](_event(**host))
    blob = json.dumps(payload, ensure_ascii=False, default=str)
    assert ADDR not in blob and OTHER not in blob, kind
    assert not payload.get("hostName"), kind        # no name: none is sent, never a guess
    assert "hostNames" not in payload, kind          # the raw field is not a second channel


@pytest.mark.parametrize("kind", sorted(PAYLOADS))
def test_the_next_real_name_is_the_host(kind):
    payload = PAYLOADS[kind](_event(hostName=ADDR, hostNames="Rosa Diaz"))
    assert payload["hostName"] == "Rosa Diaz"
    assert ADDR not in json.dumps(payload, ensure_ascii=False, default=str)


@pytest.mark.parametrize("kind", sorted(PAYLOADS))
def test_control_a_real_name_still_ships(kind):
    assert PAYLOADS[kind](_event(hostName="Dana & Lee"))["hostName"] == "Dana & Lee"


def test_a_list_of_hosts_is_filtered_entry_by_entry():
    # a host line kept as a list: each entry is held to the rule, the names are joined
    assert O.host_name_for({"hostNames": [ADDR, "Dana", "Lee"]}) == "Dana & Lee"
    assert O.host_name_for({"hostNames": [ADDR, OTHER]}) == ""
    assert O.host_name_for({"hostName": ADDR, "hostNames": ["Dana"]}) == "Dana"
    assert O.host_name_for({"hostNames": []}) == ""


def test_the_cohost_invite_reads_the_host_line_by_the_one_rule():
    # cohosts.py read coalesce(hostName, hostNames) in SQL: an address in hostName hid a real name in hostNames.
    from app.routers.cohosts import _host_line
    assert _host_line({"data": {"hostName": ADDR, "hostNames": "Rosa Diaz"}}) == "Rosa Diaz"
    assert _host_line({"data": json.dumps({"hostName": ADDR, "hostNames": ADDR})}) == ""
    assert _host_line({"data": {"hostNames": [ADDR, "Dana"]}}) == "Dana"
    assert _host_line({"data": None}) == ""
    assert _host_line({}) == ""


# ── The ratchet: the server reads the host line in ONE place (outward.host_name_for) ──
# Nothing grandfathered. A new `.get("hostName")`, `["hostName"]` read of an
# event, or the raw "hostNames" in a whitelist or a SQL string, brings the
# address back. `helper[...]` reads the helper payload the server already built
# with host_name_for, so it is the one allowed receiver.
import pathlib
import re

_APP = pathlib.Path(__file__).resolve().parents[1] / "app"
_RAW = re.compile(r"""(?<!helper)\.get\(\s*["']host(?:Name|Names)?["']|(?<!helper)\[\s*["']host(?:Name|Names)["']\s*\](?!\s*=)|["']hostNames["']|->>\s*'host(?:Name|Names)'""")


def _raw_reads():
    hits = []
    for f in sorted(_APP.rglob("*.py")):
        if f.name == "outward.py":
            continue
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if line.lstrip().startswith("#"):
                continue
            if _RAW.search(line):
                hits.append(f"{f.relative_to(_APP)}:{n}  {line.strip()}")
    return hits


def test_the_pattern_catches_the_reads_it_exists_to_stop():
    for bad in ('x = ev.get("hostName")', 'x = data["hostNames"]', '"inviteStyle", "hostNames", "rsvpCode",',
                "select coalesce(data->>'hostName', data->>'hostNames')", "ev.get('host')"):
        assert _RAW.search(bad), bad
    for ok in ('"hostName": host_name_for(data),', 'out["hostName"] = host[:120]', 'real_host_name(helper["hostName"])'):
        assert not _RAW.search(ok), ok


def test_no_server_file_reads_the_host_line_but_the_one_reader():
    assert _raw_reads() == [], "read it with outward.host_name_for(data)"
