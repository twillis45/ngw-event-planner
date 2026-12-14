# Flights: the top of Compare and Drafts (F30-F35)

Builder's record, branch `neu-flights-top` (from `origin/neu-preview` at 71ae62833). No score is claimed here; a board scores the code.

Source: `2026-12-14_FLIGHTS_BUILD_SCORE_2.md` and `2026-12-14_FLIGHTS_BOARDS_VS_BUILT.md`. Source files touched: `hostv2/src/FlightsCockpit.jsx` and `hostv2/src/neu-flights.css` only. No `src/lib` file changed, so jest was not run.

## What changed

Owner ruling for F30/F31: fold only on flights. Every cut below is scoped with `:has()` to a Bookings page whose cockpit is at the Compare, expired, or Drafts stage, and sits inside `@media (min-width:720px)`. The phone, Your checklist, Where you're going, and the Bookings find stage keep the shell's own header.

1. Empty band under Back removed (the shell's Back row, title row, and step row become one row).
2. The counter folds to one line (label and figure on one row, 24px tall at 1440). Words unchanged ("Booked so far 0 of 2"), layout only.
3. The step pill, dots, and "N of 5" move into the Back row, between Back and the menu.
4. The source line moves below the list at 720px and up (stays above on the phone). On Drafts the "Read N options" and "Kayak listed these for N travelers" notes move with it; "These are drafts" stays above the tabs.
5. F32: `pasted` joins `compare` and `expired` in the break-out width rule.
6. F34: at 1024px and up the retype field moves from the expired row into the side panel, with a focus handoff so a turn from 1180 to 820 and back keeps focus in the typed total. Under 1024px it stays in the row.
7. F35: "What choosing changes" rows become a two-line grid with the tile beside them.

## Measures (rendered, same harness, before = unfixed dist, after = this branch)

| Size | First fare, Compare | First fare, Drafts | Counter height | Drafts column width | Expired row |
|---|---|---|---|---|---|
| 1440x900 | 429 to 223 | 544 to 306 | 75 to 24 | 780 to 1040 (Compare 1040) | 249 to 90 |
| 1180x820 | 429 to 223 | 544 to 325 | 75 to 24 | 780 to 780 (Compare 780) | 268 to 109 |
| 820x1180 | 442 to 245 | 557 to 347 | 66 to 24 | 712 to 712 | 249 to 249 (field stays in the row under 1024px) |
| 390x844 | unchanged | unchanged | 66, two lines | unchanged | not measured |

"What choosing changes" at 1440: four rows each 52px tall ending at 734, 796, 858, 920 (last row off a 900px screen) to 35px tall ending at 552, 593, 634, 675.

Header row at 1440: Back y6, steps row y221 to y6 (same row as Back and the menu).

At 1180x820 the Drafts column was already 780 wide next to Compare's 780 (the side panel narrows both); F32 only bites at 1440.

## Checks and red-proofs

New spec: `hostv2/e2e/flightsTopOfScreen.spec.mjs`, desktop project, 50 browser cases (1440x900, 1180x820, 820x1180 with touch, 390x844). Each fault below was put back into the source, built, and the guarding check watched failing, then restored and rebuilt (`faults.py` and `redproof.sh` run in one lock hold).

| Fault reintroduced | Guarding check | Result |
|---|---|---|
| Empty band back under Back | one row, no band under it | red (6 of 6 sizes/screens) |
| Counter back to two lines | counter is one line | red (6 of 6) |
| Step row back in the page | step row lifted into the Back row | red (6 of 6) |
| Source line back above the tabs | source line below the last fare | red (all 3 wide sizes; the phone case, where the line stays above, passes by design) |
| `pasted` out of the break-out rule | F32: Drafts as wide as Compare | red ("Drafts 780px against Compare 1040px") |
| Retype field back in the row | F34: row at most 120px, no field, field in panel; row tap moves panel | red (4 cases) |
| Old "What choosing changes" rows | F35: each row a short block, all four inside 900px | red (row 1 height 52; the 920px bottom is also past 900 on the old layout, but the height assertion fails first, so the bottom assertion alone was not red-proofed) |
| Focus handoff removed | iPad turn keeps focus in the typed total | red (focus lost at 820) |
| Fold applied on the phone | phone keeps the shell header | red (2 cases) |
| Fold applied to every section | non-flights sections unchanged | red (6 cases) |

Clean source then ran green: 50 passed, 0 failed (after one test fix: the Drafts traveler assertion followed the sort order, so it now reads the first row's "for 2 travelers").

Other measured checks in the spec: no sideways scroll at any size, no element past the right edge (excluding the phone's by-design scrolling chip row), every target at least 44px, first fare at most 330px at 1440x900 and 1180x820 (at most 31 percent of height at 820x1180), the non-flights baselines (hero height and figure size for Your checklist, hero and figure for Where you're going, `.ltrow` static, header in a column) measured on the unfixed build first.

## Regression

- Existing specs changed: `flightsCompareRows.spec.mjs` only. The expired-row test looked for the retype input inside the row; at 1024px and up it now looks in the side panel (the row-height bound and every other assertion are kept).
- First regression pass found `pasteResults.spec.mjs` failing: the Drafts "basis" note rendered at the no-fares stage (`ps.count` zero) after I moved it. Fixed in `FlightsCockpit.jsx` (the note needs `ps.count > 0`); no spec was edited for it.
- Playwright, desktop plus mobile, with the new spec and flightsCompareRows, flightsDraftsKeep, flightsMeasures, flightsShortAndSplit, pasteResults, compareSort, flightsStages, airlineMarksEverywhere, flightsRotation, flightsPhoneUnchanged, tripBookings, lodgingCockpit, lodgingWearsTheAppFrame, lodgingSpendGuard, airlineLogoSlot, readThisLink, theHiringPageCountsConflicts, deskAfterMoneyAndPlan, moneyGraph, theIpadPartsFollowTheirBoards: 361 desktop and 178 mobile passed, 0 failed (the rest skipped by the specs' own project guards).
- Vitest from `hostv2`: 1396 total, 43 failing, on this branch and on plain `origin/neu-preview` (`71ae62833`); the failing names are identical (diffed). All are pre-existing ratchet and style-gate tests, none about flights.
- The known pre-existing browser failures (noSmallCapitalsOnTheBoard, typeParity, theNavigationPackage, and the rest of the list) were not re-run and are not compared; none are in the spec set above.

## Screenshots read

Rendered, read in full, in `hostv2/review-artifacts/flights-top-2/`: Compare and Drafts at 1440x900, 1180x820, 820x1180, and 390x844, before and after (16 images), plus the expired fare at 1440x900 after. The before-expired shot was taken but not read; its height (249px) comes from the measure run. The after shots show the header on one row at the three wide sizes and the shell's own header at 390.

## Not verified

- Real Safari, WebKit, and Firefox. Everything ran in Chromium.
- A real iPad, real touch, and real device rotation. The turn is two viewport resizes with touch emulation in Chromium; the focus handoff on remount is only proven that way.
- Screen readers (VoiceOver). The moved field keeps its label; reading order after the source-line move was not heard.
- No pixel diff between before and after screenshots was run; the geometry numbers above come from the measure run.

## Left, noticed, not built

- F36 (Keep bar covers rows; the screenshot shows it over Drafts row 6), F33 (iPad side rail), F37 (route-line row) were not touched.
- The Choose view (FD7) keeps its shell counter; the fold applies only to Compare, expired, and Drafts.
- At 820x1180 the expired row is still 249px tall (the panel is a sheet under 1024px, so the field stays in the row). The brief asked for the 1440 and 1180 sizes only.
- At 820x1180 the "What choosing changes" block still sits below the list, so its place on the first screen is unchanged.

## Round 2: two items from the independent score (8.7), same branch

1. **Tab order matched the CSS, not the page.** The step row sat after the menu in the page and was only moved on screen, so Tab went Back, menu, pill. From 720px on the fare stages the cockpit now puts the step row in the shell's Back row itself (the menu's row, ahead of the menu, through a portal into a slot it inserts and removes), so Tab goes Back, "Find a fare", More. A pill that had focus keeps it when the stage changes and the row moves between the slot and the page (the same handoff pattern as the retype field). Check: `keyboard order` in `flightsTopOfScreen.spec.mjs`, 3 wide sizes x Compare and Drafts, Tab through the page and read the header stops (Back, Find a fare, More) in order and left to right. The step-row check in the one-row test now asks whether the row is inside the menu's row instead of whether it is absolutely positioned.
2. **An expired fare that was not the focused one said nothing about where to type.** From 1024px up every expired row now reads "Type a total in the panel" beside the airline and source (13px, one line), so the row stays at or under 120px at 1180x820 (a version of the cue on its own line made the row 127 to 128px, caught by the F34 height check). Under 1024px the field is in the row, so the row has no cue (checked at 820x1180). Check: `expired fare cue`, 1440x900 and 1180x820, with the expired fare second: the row says it, holds no field, is at most 130px, and a tap on the row puts the field in the panel.

Red-proofs: both checks were run on the previous commit's build (`a839caf4c`): `keyboard order` 6 of 6 red (3 sizes x Compare and Drafts; the first Drafts attempt read an empty header only because Tab started after the paste, fixed by starting from the page top with 45 Tab presses), `expired fare cue` 2 of 2 red. After the fix each was reintroduced (portal removed; cue span removed) and watched failing: `keyboard order` 6 of 6 red, `expired fare cue` 2 of 2 red; then restored and rebuilt. The reviewer's own scripts (`own 3`, `own 5`) were not re-run; own 5 on the old build (`71ae62833`) was not re-run either, so "green on old" rests on the reviewer's report.

Regression after round 2: the same 21 Playwright specs plus the new one, desktop and mobile, 370 desktop and 178 mobile passed, 0 failed. Vitest: 1396 total, 43 failing, names identical to plain preview (diffed). The spec now has 59 browser cases.

Not verified, in addition to the list above: a real keyboard on a real iPad (Tab was driven by Playwright in Chromium); VoiceOver reading order of the step row now that it lives in the menu's row.
