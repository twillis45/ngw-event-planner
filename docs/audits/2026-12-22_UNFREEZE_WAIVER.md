# Unfreeze waiver, CI run 51201121967 at 6f59b21e3

## OWNER DECISION (recorded 12/22/2026, 9:11 PM EST)
Owner (Todd Willis), asked "Answer D1 and sign the 90-ID waiver so landings reopen now?", replied: **"Sign, D1 yes"**.
Recorded as: D1 yes (a choice-first Next step with no lit key is the intended design on trips and groups with no venue kind); the sheet as presented signed, with its recommendations: R1 (74 same-error cells), R2 (90 IDs in the IDS file next to this document, each tied to its current error, expiry 1/15/2027), R3 clears nothing tonight, D3 (the 9 possible defects waived with a tracked fix, first in line after reopening and a blocker for any release candidate to main), D4 (contrast token first after reopening).
Effect: the landing freeze on neu-preview LIFTS for landings. It does not make CI green (1,296 failing cells, 1,080 unlisted in the e2e verdict, jest 33 suites) and it is not a release-candidate pass for main.
Guards (Opus, 12/22): compare every full run against run 51201121967 as well as the baseline (any cell that passed there and fails now, or any changed error, stops landings); the 90 IDs are frozen (remove only; adding needs the owner); no other hero or Next-step landings until the shared test helper lands; batch landings so each full run finishes.

## Waiver sheet: CI run 51201121967 at 6f59b21e3 (12/22/2026)
Revised after the Opus audit. Audit blocked the first draft; this version fixes its three blockers and wording.

## What the bar says
No cell that passes on the CI baseline (f3b445d2a) fails now unless waived by ID. Baseline-red cells must fail with the same errors. New specs pass or are waived. 36 of 36 blobs.

## Measured
- Blobs 36 of 36. Totals 23,100 passed, 1,296 failed, 3 flaky.
- New specs: 0 failures (theHeroPlateIsCenteredAndNeverOverprints 0 of 420).
- Fixed since the previous full run: 148 cells.
- Passed on the previous full run and fails now: 1 cell (theDinnerInsideTheTrip, desktop), a probable spec race. Say "0 proven regressions from tonight's 7 commits", not 0.
- IMPORTANT: 65 of the 66 baseline-pass cells that fail now ALREADY failed at 155cbf32a, before tonight's 7 commits. They passed on the 12/19 baseline, so work from 12/20 to 12/22 broke them or outdated their specs. Signing accepts them; it does not fix them. CI stays red: 1,296 failing cells, 1,080 unlisted.

## Rules
R1 (same error): a baseline-red cell whose recorded errors now are all contained in its baseline set. 74 cells (theHeroHeadlineIsShort 70, theMonthListsThePickedDay 4; the month cells show the same 6 px offset on a different weekday). nothingIsUnreadableInLight (4) is NOT in R1: 3 unreadable rows became 4 ("Name the venue" added).
R2 (waived by ID): 90 IDs = 66 baseline-pass cells now failing + 24 baseline-red cells whose errors differ. Each waiver is tied to its CURRENT error; a different error voids it. Expiry 1/15/2027; an unfixed waived cell then counts as a failure.
R3 (flake): a cell that fails once and passes on a re-run of the same commit is cleared. The one-shard re-check (run 51218474364, same head, same config, 2 workers, 108 heavy tests) did NOT clear theSplashPeriodDrops (9 desktop cells failed, ck2run 4, baseline 0 to 1: values sit just over the 3800 ms limit, the pattern of load) or theDinnerInsideTheTrip line 137 (passed in two earlier runs, flaky and red in others). So those 5 are NOT cleared: they stay in the 90 waived IDs as load-sensitive timing cells, and R3 clears nothing tonight. Dinner lines 230, 270 and 283 (24 cells) fail on all 8 projects in the baseline, the previous run and this one with the same error (`[data-space-days]` / `[data-space-dates]` not found): baseline-red, same error, not in the waiver list.

## The 90 IDs by cause (per-ID list: candidates.tsv; add the 4 contrast cells)
| Family | Cells | Cause | Class | Fix after reopening |
|---|---|---|---|---|
| zzHeroHonestyA, 49 new + 7 different, MINUS 7 couples-allDone (below) | 49 | Next step leads with 3 unlit kind-of-place keys on trips/groups with no venue kind; H1 expects one lit key | Spec stale + design question D1 | One shared predicate (lit key OR kind-key group) in zzHeroHonestyKit, or seed venueKind |
| theHeroHeadlineIsShort (R1, 70) | 70 | 42 cells: keys stack in two rows; 28 wedding cells: zero lit keys. A second row does NOT fix the 28 | Unmasked red (X1 cured the centering error that hid it) | Predicate for kind-key asks; wedding cells need their own look |
| everyCtaLandsOnItsFieldWithTheHalo | 4 | First ask retitled "Your stay"; spec expects "Sort" | Spec stale | Read the title from heroAsk's title map |
| planListsMatch | 4 | Seed has no venue kind; spec expects 'Add your address.' | Spec stale | Seed venueKind |
| heroTellsTheTruth | 6 | Same cause; 3 cells had covered/below-fold keys at baseline and are now unmeasured | Spec stale | Seed venueKind; re-measure |
| eachPartHasItsPage | 2 | [data-question] not set on the kind-key ask | Spec stale | Accept the kind-key marker |
| lightLipIsClear | 4 | Dark keys reached differ (inferred) | Spec stale (inferred) | Pin the seed |
| theNextStepKeepsItsWordBudget | 1 | 68 words vs 67 in all three runs; NOT clock-dependent | Baseline red | Fix the copy or the budget |
| neuFoodPriceChain | 1 | Text matches both the toast and the live region | Stale spec (not CI-only) | Scope the locator |
| everyTapIsFortyFourSquare | 1 | d820a0c20 removed Wanda's conflicts, so no .conflictbar; tap checks from there on are NOT running | Stale seed, hides checks | Re-seed; confirm the tap checks run |
| theSplashPeriodDrops | 4 | Passes locally; settle window 3800 ms from navigation | CI timing | Measure from entrance start; R3 |
| theDinnerInsideTheTrip | 1 | Spec race at :154 (count() then innerText() vs closing sheet) | Probable flake | toContainText, short timeout; R3 |
| nothingIsUnreadableInLight (dark only) | 4 | "Then"-row ink 3.01:1 on dark (needs 4.5:1); 3 rows became 4 | REAL design debt | Raise the Then-row ink token (dark cells here; light cells not in this list) |

## Possible product defects: NOT stale specs. List separately; owner decides
P1. zzHeroHonestyA, 7 "couples allDone" cells: the list shows "3 of 6" vs "5 of 8" now; baseline was 3 of 5 and 5 of 7. A count that doesn't match is a number on screen, not a stale selector. A shared predicate does not fix it.
P2. theDesktopNextStep, 2 cells: the screen shows "6 late" where the spec expects "1 late". Unattributed; possibly a wrong number on screen.
Recommendation: waive these 9 by ID with a tracked fix owner, and make them first in line after reopening and a blocker for any release candidate (main).

## Decisions for the owner
D1. Is a choice-first ask with ZERO lit keys the intended Next step on trips and groups (and on parties, "Where is it?")? From the code, desktop Enter does nothing without a lit key. If yes, the 56 zzHeroHonestyA cells' stale-spec fix applies. If no, they are a product defect and we stay frozen.
D2. Approve R1 (74), R2 (90 IDs, tied to current errors, expiry 1/15/2027), R3.
D3. P1 and P2: waive with tracked fix, or fix before reopening.
D4. Contrast token first after reopening.

## Not in the bar (tracked)
jest 33 suites (same set as the previous run, none new; CI jest has no known-red allowance); e2e verdict 1,080 unlisted failures; the old-baseline raise. After reopening.
