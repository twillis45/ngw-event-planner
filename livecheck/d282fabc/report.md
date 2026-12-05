# v2026.12.05.1 (d282fabc: #488 the co-host claim loop) live check, 12/5/2026 EST

Live on hostv2 at 12:52 AM EST (build 12:49 AM EST). Tag v2026.12.05.1 points at d282fabc; the date rolled over, so this is the build planned as ".20". Read-only, mocked signed-in session; every write was answered in-browser and Sentry envelopes were captured locally. Nothing was sent.

## Regressions
None.

## #488 checklist (b488.cjs): PASS, 2/2
Setup: the account pull returns the plan as a row whose updated_at moves on every read; Your invite; 30 s.

| | claims | events GETs | preview loads | Sentry sessions | preview shows the plan |
|---|---|---|---|---|---|
| .19 (pre-fix), 390 | 193 | 386 | 192 | 192 | no (blank) |
| .19 (pre-fix), 1194 | 165 | 330 | 164 | 165 | no |
| **v2026.12.05.1, 390** | **1** | **2** | **1** | 2 | **yes**: "AN INVITATION · DEC 2026 · E2E_TEST_ Claim Supper · It wouldn't be the same without you" |
| **v2026.12.05.1, 1194** | **1** | **2** | **2** | 2 | **yes** |

0 page errors.

## What's New
Unchanged, as expected (#488 has no entry). "Version 2026.12.05.1 (d282fab)"; top is still "Buttons on an iPad stay easy to tap with a keyboard attached"; 98 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
16 differ, all from the date crossing midnight EST:
- 14 flows at 1194 and 1440: the sample plan's date reads "Sunday, January …", not "Saturday, January …".
- invite@1194 and invite@1440: the date-relative "Resolve "Seated dinner or buffet / family-style" 1 day late" line is back.

There are no other changes, 0 errors and no sideways scroll. New baseline: baseline-new-v2026.12.05.1 (taken after the rollover).
