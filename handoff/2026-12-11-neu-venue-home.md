## 2026-12-11 · neu-venue-home — a host's own street is home

**Owner report:** the cookout's Venue part read Open while Next step treated the address as handled.

**Cause:** `venueFor` makes an unnamed place a home only on a `recordKind: 'host_event'` record, and nothing in the host app ever stamped one (only `demoSeed`). So 6211 Dimrill Court read as a hired hall: the place checks asked for a venue contact and venue rules, and the last step was "Book the venue".

**Change:**
- `src/lib/eventFromSentence.js` stamps `recordKind: 'host_event'` on every created event.
- `hostv2/src/eventPool.js` `loadCustomEvents` stamps it on stored events that have none (explicit values win).
- New test `src/lib/__tests__/aHostsOwnStreetIsHome.test.js`.

**Effect on the walked cookout:** Venue's open items go from 4 (parking, rain backup, venue contact, venue rules) to 2 (parking, rain backup), and the last step reads "Confirmed" (confirm it's your home) instead of "Booked". A named venue on a host event, or an explicit `venueKind`, is unchanged; `venueFor({})` is still not home.

**Checks:** new test passes through an esbuild-bundled node runner (no node_modules here for jest). Only `venueFor` and `welcomeGate` read `event.recordKind`; `welcomeGate` already treats a missing value as `host_event`.

**Still open:** Next step never asks "Is this your home?", so Venue stays Open until the host opens the Venue page and answers it.
