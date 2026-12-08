# v2026.12.07.5 (c9aabf9b, #519 venue address search): live check, built 10:31 PM EST 12/7, checked 10:36–10:50 PM EST
**Stamp:** hostv2 `ngw-build` reads c9aabf9b (2026-12-08T03:31:16Z); What's New and the version line read "Version 2026.12.07.5 (c9aabf9)".
**Tag:** v2026.12.07.5 **not yet created** at 10:43 PM EST. The site already serves this build, but its Deploy Pages run (47978844427) still reads `queued` (runners are backed up with queued PR Checks), and the tag is made at the end of it. Not a product problem; re-check the tag later.

## Regressions
None.

## Expected change: #519. PASS 9/9 (new check, no before: it ships already, each value is checked against the PR's rules)
The address lookup (OpenStreetMap Nominatim) is answered inside my test browser only, as the PR's own spec does: **0 real lookups**, 0 app sends, 0 page errors. Made-up plan E2E_TEST_ Game night, made-up address "8100 Example Way". Dark, 390 and 1194. Venue → More → Everything on one page → the address box.
| Check | Result |
|---|---|
| L1 failed lookup (429, HTML body) | calm line **"We couldn’t look that up. Type the address and we’ll save it as typed."**, no rows (both sizes) |
| L2 an honest empty list | no failure line (both sizes) |
| L3 three answers: a city row, a suburb-only row, a row with no ISO state | all three listed: "8100 Example Way, Greenbelt, MD 20770", "8102 Example Way, Springhill Lake, MD 20770", "8104 Example Way, Greenbelt, MD 20770" (both sizes) |
| L4 an older, slower answer arrives after a newer one | the newer list stays; the stale row ("1 Example Way") never replaces it (2 requests, both sizes) |
Screenshots: b519-after/L1-failed, L2-empty, L3-rows, L4-order at 390 and 1194.
Not checked: the "Md" → Maryland read, the multi-postcode read, the pick that saves no 0,0 coordinates, and live Nominatim behavior (real 429s or HTML bodies), which stays unverified as the PR says.

## Sweep and regressions
- Smoke (b481): PASS. Old-layout bar: PASS 10/10 (768 still 29 / 31 against 32).
- #518 allergies (b512, b518): PASS. #517 Venue (b517): PASS. #514 calendar (b514): unchanged.
- What's New: the top entry is "Venue address search keeps your list and tells you when it can’t look something up", Dec 7, 2026 · 10:31 PM EST.
- Scheduled "Dependency audit" on c9aabf9 **failed** at 02:58 UTC (not deploy-gating); a later PR-time Dependency audit run passed.

**Totals: PASS; FAIL 0.**
