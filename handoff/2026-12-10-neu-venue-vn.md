## 2026-12-10 — neu-venue-vn: Venue in the depth look (canvas VN1-VN7, HO1)

Branch `neu-venue-vn`. Behind `?neu=1` only; the page without the flag is unchanged (`VenuePage` returns `NeuVenuePage` only when `neuIsOn()`).

**What moved.** Your plan → Venue now follows the canvas flow: lights kicker ("n of 4", the step it is on); "Where is it?" as two keys (A private home / A venue) that write the app's own `confirmVenue`; the shell's own capture (`a.capture`) as the carved name/address field with Save as the one lit key; the "Find venues / Write my inquiry / I'll sort this" help as keys; one ask card for the step the path is on (the town, Check the space, Is it booked? → Hiring via `a.vendors`); the steps as one plate of rows with lights; the place checks as rows with lights (each opens its own editor); Parked (VN5) as a sunk card with the bottom key "Put it back"; the hand-over (HO1) is the existing `DoneCard`, restyled so "Next in your plan" reads as its own line.

**Files.** `hostv2/src/NeuVenuePage.jsx` (new), `hostv2/src/neu-venue.css` (new, imported from `neu.css`), `hostv2/src/PartsKitV2.jsx` (one branch in `VenuePage`), `hostv2/test/venueIsTwoKeysAndLights.test.mjs`.

**Traps.** A home named with a "home-ish" name ("Our place") keeps no name; typedPlaceEdit stores only the town, so `venueFor().display` stays empty and the page asks "Where is it?" again until a street address is given. That is the app's rule, not this page's. The sample plan has a booked venue vendor, so its Booked step is green from the start.

**Left out (no data or no flow in the app).** Canvas VN4 "place notes" sample rows (Parking / House rules text) are not shown as notes; the checks rows show "To check" only. VN6 key sub-lines ("near the town you give", "dates, headcount, the ask") are not in the shell's capture. HO1 "Not now" has no app behaviour. VN7's ⋯ sheet is still the kit's list rows, not two keys.
