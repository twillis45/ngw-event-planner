## 2026-12-15 — neu-lodging-trip-r2 (builder; awaits independent re-score)
Branch `neu-lodging-trip-r2` off `origin/neu-preview` ebc0ba4d5; five commits (items 1 to 5), pushed fast-forward. Record: `docs/audits/2026-12-15_LODGING_TRIP_R2.md`.
- Lodging specs repaired (check 5 was a spec bug, check 11 ratchet deleted, L6/L11 assert the trip voice).
- Booked/weigh: `Panel` sentence-cases titles, `.lc-row-form` labels take a row, one tap-area rule; spec `lodgingBookedAndWeighAreTouchable`.
- Go look: paste in the first screen at 390 (ends y 714), notice and needs in the right column at 1000px and up; spec `lodgingFindFirstScreenHoldsThePaste`. Composites in `hostv2/review-artifacts/lodging-trip-r2/`.
- Trip copy: terms added; Pass line and waiting tile read `tripCopy.js`. Still leaking (tripCopyLeak red by design): seating raise, "Open vendors", shared risk triggers. Owner (b): what a Group Trip calls seating.
- `test/noModuleBuildsAGoogleSearchUrl.test.mjs` pins four grandfathered builders; replacing them is owner (b).
- Next: fix the open copy leaks by passing the event into `CUE_ACTIONS`, the seating raise and `sharedCommon` risks; re-score.
