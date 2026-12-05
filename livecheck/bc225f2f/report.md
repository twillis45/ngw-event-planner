# v2026.12.05.3 (bc225f2f: #489 edits from other devices show when you come back to the tab) live check, 12/5/2026 EST

Live on hostv2 at 3:16 AM EST (build 3:06 AM EST); tag v2026.12.05.3 points at bc225f2f (the tag landed after deploy; confirmed). Read-only, mocked signed-in session, every backend request answered in the browser. Nothing sent.

## Regressions
None.

## #489 checklist (b489.cjs): PASS, 5/5
Setup: the sign-in settles (+31 s), then the server row's name changes to "E2E_TEST_ Supper on the porch". A return to the tab is simulated as the spec does it (visibilityState hidden → visible).

| | 390 | 1194 | pre-fix (v2026.12.05.1) |
|---|---|---|---|
| sign-in pulls | 1 | 1 | 1 |
| one return: pulls | **1** | **1** | 0 |
| one return: new name shows, no reload | yes, 0 reloads | yes, 0 reloads | no |
| one return: co-host claims / profile syncs | 0 / 0 | 0 / 0 | — |
| five quick returns: pulls / claims | **1** / 0 | **1** / 0 | 0 / 0 |

0 page errors. Only 1 claim per page load, at sign-in: the #488 fix holds.

## What's New at 390 and 1194
"Version 2026.12.05.3 (bc225f2)"; top "Edits from your other devices show when you come back to the tab" (3:06 AM EST); 100 entries.

## New-shell flows at 390, 1194 and 1440 vs the v2026.12.05.1 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
