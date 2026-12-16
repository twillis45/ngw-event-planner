# Demo trips: one tap of Seed shows lodging and trips

Builder record, branch `neu-demo-trips` (from `neu-preview`), 12/15/2026. Not scored: a builder never scores its own work.

**Owner request (12/15 18:54):** "inject a sample that will show lodging and trips."

## What Seed makes now

`?demo=1` arms the demo bar; **Seed / reset** calls `withDemoSeeded` (`src/lib/demoSeed.js`), which now returns three samples. Every id starts `demoqa-`, so passGate treats each as a sample (never consumes the free tier) and `withDemoRemoved` removes all three. Ids are fresh on every seed.

| Sample | id | Type | Dates (from today) | Lodging stage | Also holds |
|---|---|---|---|---|---|
| Army Retirement Celebration at the VFW | `demoqa-<run>` | Retirement Party | about 84 days out (unchanged) | none | the old flagship before-states ("Set your budget" beat) |
| Anniversary in Charleston | `demoqa-<run>-couples` | Couples Trip (pair trip: type matches `/couple/`, count 2) | +72 to +76 days | **Go look** (step 2 of 5, no stay saved yet) | flights (Delta chosen, Frontier typed), Hertz rental and Amtrak, Allianz cover, two reservations |
| Nashville Weekend | `demoqa-<run>-group` | Group Trip, 8 people | +63 to +66 days | **On the books** (step 5 of 5): Lakeside House, typed total $3,200 ($400 each), typed deposit $100 each, share due +30 days | flights (Frontier chosen, Delta typed), Music City Shuttle and Amtrak, Allianz cover, two reservations; "Is anyone traveling in?" answered (`isDestination` plus a typed town) |

After Seed the host lands on the **last** sample, the Couples Trip (`buildDemoSamples` puts it last; the host shell picks the last demo row, the legacy shell already took the last row). The other two are in the event switcher.

**Assumption stated:** the request named both a "Go look" step and a booked stay. One event has one lodging stage, so the Couples Trip carries Go look and the Group Trip carries the booked stay.

## Nothing looked up, nothing collected

- Flights are typed fares in the existing `flights.options` shape. No Duffel call, no network (the e2e spec records every outbound request and asserts none leave localhost or the mock host).
- The stay carries typed amounts only (`totalCost`, `depositEach`, `payBy`); the cockpit itself says the host collects through her own app.
- Phones: only Delta, Frontier and Amtrak resolve a phone, all from the verified `OFFICIAL` table in `src/lib/companyContacts.js`. Hertz, Allianz, the shuttle, the stay and the reservations carry none and show "Add a phone". The unit test fails on any phone not in that table.

## Safety: Seed and Remove cannot touch a real event

The host shell passes `allowRemovingUserEvents: true` to `saveCustomEvents` for Seed and Remove, so the fence is `removed`. `removed` is built only from `events.filter(isDemoEvent)`, and `isDemoEvent` is `id` is a string starting `demoqa-`. So `removed` can contain only `demoqa-` ids, and the kept list is `events.filter(e => !isDemoEvent(e))`, which is the real events untouched (same objects, no copy or edit).

Proof, `src/lib/__tests__/demoTripsSeed.test.js`:
- a store with a real event (`cust-real-wedding`) and look-alikes (`demo-jun`, `test-cookout`, `xdemoqa-1`, `DEMOQA-1`, `demoqa`): Seed, re-Seed and Remove keep all of them byte for byte (compared as JSON);
- a sweep over subsets of a pool (real, look-alikes, the samples, `null`, `{}`, a numeric id) asserts every id in `removed` is a string starting `demoqa-`;
- the e2e `demoSeedMakesTrips.spec.mjs` does the same through the real button with a real event in the browser store, then asserts the stored real row is identical and that its id is never tombstoned.

**Red-proof:** `isDemoEvent` changed to `(e) => !!e` (the remover matches every event): 5 of 18 unit tests failed (the real-event survival, the `removed` fence, and the landing and replacement tests in `demoSeed.test.js`). Reverted: 18 of 18 pass. The trip tests were red before the builder existed (`buildDemoTrips is not a function`).

## Files

- `src/lib/demoSeed.js`: `buildDemoTrips`, `buildDemoSamples`; `withDemoSeeded` returns all three.
- `hostv2/src/HostShellV2.jsx`: `demoSeed` lands on the last sample, cloud-saves each sample when signed in, toast names three events.
- `src/lib/__tests__/demoTripsSeed.test.js` (new), `demoSeed.test.js` (one count 1 to 3).
- `hostv2/e2e/demoSeedMakesTrips.spec.mjs` (new); `theDemoResetsToTheSamePlace.spec.mjs` and `theDemoShowsWhatItSays.spec.mjs` updated: Seed makes three and lands on the Couples Trip, so the flagship-beat tests open the Retirement Party the way the app remembers an open event (`ngw-hostv2-last-event`).
- No new hex, no routing, no new dependency; `singleSourceBaseline.json` not touched (new dates use `localISO`, not `toISOString`).

## Screenshots

`hostv2/review-artifacts/demo-trips/`, at 1440 and 390: `couples-your-plan`, `couples-bookings`, `couples-lodging`, `group-bookings`, `group-lodging`, `party-your-plan`.

## Not verified

See the handoff entry for the neighbor-run results and anything not run.
