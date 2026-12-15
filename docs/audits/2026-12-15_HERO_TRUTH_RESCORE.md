# Hero truth: independent re-score, December 15, 2026

Scorer is not the builder. Build under test: `origin/neu-preview` at `c13c30c49` (hero-truth merged with hero-size and bar-accent), built with `AUTH_BYPASS=false npm run e2e:build` in a fresh worktree, Playwright only through `pwslot.sh` (PWSLOTS=4, PWWORKERS=2, load under 6). Product code and the builder's branch untouched. First score was 7.0 (`2026-12-15_HERO_TRUTH_SCORE.md`). Bar 8.0.

## Score: 8.5 of 10. Clears the 8.0 bar.

All five builder claims reproduced on my own matrix, not credited from the doc. What keeps it below 9: asks I could not trigger stay unmeasured (the builder's doc says so honestly), nothing was run on a real phone, a typed long budget clips inside the dial's field, and three light-theme rail-contrast specs are newly red on this build (probably bar-accent, not hero; attribution unverified).

## Claims, tested

| # | Claim | Result | Evidence |
|---|---|---|---|
| 1 | One definition of late on rail, tile, checklist | **Holds.** 0 of 116 applicable cells show a tile count that differs from another "N late" on the same screen (was 49 of 127). Tile equals the seed-derived count: couples 31 (was 11 vs 31), wedding 10, birthday 7, elopement 14, controlled states 1 and 2. Group says 18 on every surface against my seed's 19; every surface agrees, so the one-definition claim holds, and the 1 difference is my own seed arithmetic, not checked further. The Calendar sheet now reads "31 late" three times (was 11 and 31). | `harness-rescore/rescoreA.mjs`, `cellsA-rescore.jsonl` |
| R2 | "nothing due today" over a late row | 0 of 116 (live was 107 of 119). Done and snoozed late steps still say "nothing due today" (correct); "due today", "N late", "due today · N late" all match the seed. Same text in LA, Tokyo and UTC at 23:30, 23:59, 00:01, 00:30. | same |
| 2 | Late lead drops the wait line | **Holds.** Every aside with any late row (23 cells, lead or not) hides the line; screen reader snapshot never contains it (0 of 23). Aside with no late row keeps it (11 of 11). Done and snoozed late cases return it. | same |
| 3 | R3 for every ask kind | **Holds for the 8 asks I can trigger**, at 844x390, 740x360, 667x375: budget (option plans and the dial), over-budget, guest count, address, day, start time, food allergy, food calls. Where an ask has a primary key it is inside the fold (bottom 302 to 332 px at 844x390 and 740x360, 317 to 330 at 667x375; over-budget "Open the list" was 715 below on the earlier build). Asks with no `.cta` (guests, address, day, start time, food calls) have their field and first choices inside the fold; a third chip, "Open the menu" link and "Or change the budget" sit below inside the answer's own scroll. Hero-size is merged: the 20 px headline fits and nothing overlaps in the screens I opened. | `cellsB-rescore.jsonl` |
| 3b | Keyboard at 667x375 | Typed answer with the viewport at 60 percent of its height (225 px): input 47 to 93, Save 63 to 121, Cancel visible, value and focus kept; also fine at 234 and 216 px; rotation portrait, sideways, portrait keeps value and focus. It is a simulation (viewport resize), not a real keyboard. | `cellsC-rescore.jsonl` |
| 4 | Dial target at least 44 px, number at least 28 px | Target 49 px high (`.neu-bd-mid`). Ring 144 px, displayed number 28 px. **Caveat found:** when the host types, the number is an input at 24 px in a 76 px box, and a long budget clips to its last digits (1250000 shows "0000"; screenshot opened). Under the 28 px floor and truncated for 5 or more digits. | `cellsD-rescore.jsonl`, `dial-1250000-PL.png` |
| 5 | `1 late` assertion exact | Regex `^Today’s session\s*0\s*1 late\s*$` accepts "Today’s session01 late" and "…0 1 late", rejects "…011 late", "…0 11 late", "…031 late", "…0 21 late" and the "due today · 1 late" text (run in node). Tests pass on the build. | node check |

## Specs run by me

- `heroTellsTheTruth.spec.mjs`: 99 passed (desktop), 0 failed.
- `aShortLandscapeFitsEveryAsk.spec.mjs`: 48 passed. (This is the 11/24 spec; it exercises vendor-style asks at tablet sizes, not at phone-landscape sizes, so it does not cover the vendor asks sideways on a phone.)
- `theDesktopNextStep.spec.mjs`: 15 passed, 1 failed, the known 1440 sidebar gap.
- Regression: 78 files plus `aShortLandscapeFitsEveryAsk`, desktop and mobile, `--retries=0`: 892 passed, 59 failed (39 unique names), 181 skipped.
  - Newly failing against my earlier live run (`27d6499cb`): `railSelectedIsClear` "selected rail row and plan tile are clear", light, at 1440x900 and 1180x820, and "turning the iPad keeps the selection", light. Re-ran the file alone: same three red (not flake). Failure text: selected-row mark contrast 2.16 against a 3 floor in light. That is the rail bar's color, so I suspect the `neu-bar-accent` merge (one `--neu-c-bar` token), not hero code. I did not build a pre-bar-accent baseline, so this is a suspicion, not a finding. It needs an owner.
  - Fixed relative to the earlier live run: `neuOpensAndAnswer` GA10 (flaky).
  - Every other failing name matches the known-red list or the names I recorded red on live last time (aFinishedSectionGoesToTheNext x5, everyPartSaysWhy x2, groupMoneyA RK4, moneyHasOneOwner, neuHouseholdTrays, neuLockedCount, neuMessages, neuNudgedToday, neuOneGuest, noSmallCapitalsOnTheBoard, nothingIsLostToTheAccountRefresh, nothingIsUnreadableInLight, theDepthLookIsAccessible, theHostChoosesTheInvite, theNavigationPackage, theNewShellKeepsEveryFeature, theStoreHeaderAndTheCart, theSweepHoldsTheShell, typeParity, theDesktopNextStep 1440).

## Which asks remain untestable, and does the doc say so

Not triggerable with my seeds, and the builder's record names exactly these as not claimed: vendor confirm, book, call, chase, pay, reconfirm; RSVP nudge; conflict; catering count; COI; decisions; the remaining `ASK_KINDS`. My vendor, RSVP, two-vendor and catering seeds again drew the calm "See what's below" hero instead. The builder's doc states the same set, calls the recipe's reach to them "a hypothesis, not a result", and corrects its earlier "6 ask types" claim. That is honest. The one gap the doc does not call out: the older short-landscape spec covers vendor-style asks only at tablet sizes.

## Minor observations

- "Save it" wraps to two lines at 844x390 (screenshot opened). Cosmetic.
- Portrait 390x844 is unchanged and was never in R3 scope: over-budget "Open the list" is 337 px and the option plans' "Plan with $X" 45 px below the fold in portrait.
- Safe-area insets still not measurable here.

## Ranked fix list

1. (a) Typed budget in the dial: show at least 28 px and the full value, or the leading digits. Check: type 1250000 at 844x390 and 667x375, assert the input's scrollWidth fits its box and font-size at least 28. Red-proof: current build is red.
2. (a/b) `railSelectedIsClear` light, three cells: find whether `neu-bar-accent` caused 2.16:1 and decide the bar color for light. The spec is the check; it is red now.
3. (a) Add a sideways-phone case for the asks nobody can seed yet once a seed exists (vendor, RSVP, conflict, catering count, COI); until then the claim stays "recipe applies in principle".
4. (a) Keep the exact-tile assertion; add the same exactness for "due today · N late".
5. (c) A real phone sideways with a real soft keyboard, VoiceOver and TalkBack on the calm entry, WebKit, signed-in host.

## Screenshots

Opened: `rescore-cookout-844x390`, `rescore-couples-844x390`, `rescore-overBudget-844x390`, `rescore-typed-kbd-PL3`, `rescore-noGuests-844x390`, `dial-1250000-PL`, all under `hostv2/review-artifacts/hero-truth-score/shots-rescore/`. Not opened: the other sizes of the typed-answer shots.

## Not verified

Real device, real keyboard, VoiceOver or TalkBack (accessibility tree only), WebKit, signed-in state, safe-area insets, vendor and other untriggered asks, couples freshness after a budget answer (the typed answer path never enabled Save in my harness, so only cookout freshness was checked: the ask advances to "Who is running the grill?" and the tile stays "1 late"), the pre-bar-accent baseline for the light rail contrast failures, plan types beyond the 12 in the matrix.
