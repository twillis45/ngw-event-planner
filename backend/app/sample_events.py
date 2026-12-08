"""The ONE rule for which event ids are sample plans.

Sample plans (src/data/sampleEvents*.js, the legacy CRA shell's seeds) are
exploration. They must never be saved or sent: no event_owners row, channel,
message or envelope may be created for one. Every route that takes an event id
reaches this through `communication._assert_event_access`,
`rsvp._assert_event_studio_read` or the DocuSign route.

WHY AN EXPLICIT LIST AND NOT A BLANKET `ev-` PREFIX: the legacy CRA shell still
mints REAL events as 'ev-' + a 6-char uid() (App.js, the client stub), and
hostv2 duplicates a plan as 'ev-copy-<ts>'. A bare `ev-` rule would refuse a
real plan. Real ids: 'cust-<ts>-<rand>' (src/lib/eventIds.js mintEventId),
'ev-copy-*', 'ev-<6 alnum>', UUIDs. None of those can match the prefixes below
(a uid() is [a-z0-9] only, so it can never contain the hyphen they end in).

'demoqa-' ids (src/lib/demoSeed.js DEMO_ID_PREFIX) are cloud-backed demo/QA
events and stay allowed: 'demo-' does not match 'demoqa-'.

tests/test_sample_event_ids_refused.py loads every top-level id from the two
sample data files (and the other bundled samples and CRA seeds) and asserts
each is refused, so this list cannot drift from them.
"""
from fastapi import HTTPException

SAMPLE_PLAN_MESSAGE = "Sample plans can't be saved or sent."

# ev-x-*   sampleEventsExtra.js, wandaGoldEvent.js, repastSampleEvent.js
# ev-dmv-* sampleEventsDMV.js
# ev-demo- sampleHostPlaybookDemo.js (ev-demo-dinner-party)
# demo-*   the CRA ?demo=1 seed (demo-jun)
SAMPLE_ID_PREFIXES = ("ev-x-", "ev-dmv-", "ev-demo-", "demo-")

# The legacy CRA shell's fixed seeds (src/App.js SEED_EVENT_IDS and ev-june).
SAMPLE_ID_EXACT = frozenset({
    "ev-wedding", "ev-corp", "ev-chaos", "ev-board", "ev-quince", "ev-gala",
    "ev-sweet16", "ev-shower", "ev-conf", "ev-msg", "ev-june",
})


def is_sample_event_id(event_id) -> bool:
    if not isinstance(event_id, str):
        return False
    return event_id in SAMPLE_ID_EXACT or event_id.startswith(SAMPLE_ID_PREFIXES)


def refuse_sample_event_id(event_id) -> None:
    """Raise 403 for a sample plan's id; return None for everything else."""
    if is_sample_event_id(event_id):
        raise HTTPException(status_code=403, detail=SAMPLE_PLAN_MESSAGE)
