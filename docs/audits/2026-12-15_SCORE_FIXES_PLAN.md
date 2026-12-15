# Fixes from the plan-tiles score (December 15, 2026)

Builder record, branch `neu-score-fixes-plan` (from `origin/neu-preview` at `e6a1d577f`). Source: `docs/audits/2026-12-15_SCORE_PLAN_TILES.md` on `score-plan-tiles` (scored `bafab878a`), its (a)-tagged items. Owner bar this go-round: 8.0 ships to preview. This doc is a builder record, not a score; a board scores the code again.

## What was wrong, what changed, how it was watched

| # | Finding | Fix (one source) | Spec (`hostv2/e2e/scoreFixesPlan.spec.mjs`, `hostv2/test/oneWordForCount.test.mjs`) | RED on the old build | GREEN |
|---|---|---|---|---|---|
| F1 | Legend said "green = done, pressed in"; a done tile is raised with a green dot, only the selected tile is carved (owner 10:27) | `STATUS.done.note` removed in `statusLegend.js`; `PLAN_STATES`, the subtitle and the rail legend derive from it, so all say "green = done". Comments in `statusLegend.js` and `planDoors.js` corrected. `planListsMatch.spec.mjs` literals updated to the new words. | Each legend phrase is checked against a real tile: pressed claims need an inset first shadow layer, the done tile must be raised, its dot green and within 40/255 of the status token, the selected tile carved, no other tile green. Brunch and Couples Trip, 1440 and 390, dark and light. | Brunch 1440 and 390: "the legend says done is "done, pressed in" but the datetime done tile is RAISED". | green |
| F2 | Phone More tile 350x350, grid `350px 0 0 0`; tiles 109px in the first group, 79px later | One selector in `neu-a2.css` (the phone tile-grid recipe): `repeat(auto-fit, ...)` to `repeat(auto-fill, ...)`. auto-fit collapses the empty tracks of a group with fewer than four tiles; auto-fill keeps them, so every tile is one column wide. | Equal widths (+-1px) across groups, no collapsed column, panels do not overflow, nothing outside the screen, More <= 1.2x a tile high and last, Fewer last when open; no More tile at 1180. 390, 360, 820, 1180, Brunch and Couples Trip, dark and light. | 390: "risks is 108.66px wide, the first tile is 78.5px"; 360: 98.66 vs 71. (820 and 1180 were already right; they stay as guards.) | green |
| F3 | "+N" cut to "+" at 390 | A day's marks row is 53px for three rings and "+99"; a phone day holds 32 to 37px, so no single row fits. The rings stay one row (`.cal-mrow`, shrinking to 8px as before) and "+N" sits under them; a day with "+N" is one line taller and its week grows with it (`styles.css`, `neu.css`, `neu-vp-day.css`). Dot styles untouched; the event-day outline untouched. | Every `.cal-dots` has scrollWidth <= clientWidth, "+N" inside the row, the row inside the day, no sideways scroll; widest case "+99". 360, 390, 481, 820, dark and light. | "marks row is not wider than itself (53 in 32)" at 360, "(53 in 37)" at 390, "(53 in 50)" at 481. | green |
| F4 | "Today . Tue, Dec 15 . 1 days" | New `src/plural.js` `countOf(n, one, many)`; the Calendar header uses it. | `oneWordForCount.test.mjs` (0, 1, 2, an irregular, and a scan that the Calendar does not glue `' days'`); `F4` in the spec reads the real header at 1 and 2 days out. | vitest: scan failed; Playwright: "Today . Tue, Dec 15 . 1 days". | green |
| F5 | Late ring "14px" | The measured code token is 12px (11px on a phone: `neu.css`). `2026-12-15_CALENDAR_LEGEND.md` line 40 said 14px; corrected there. | measured only | n/a | n/a |

Other inline "N days" strings (not changed, each is guarded or cannot be 1): `CalendarSheet.jsx:155` (toGo === 1 branch), `HostShellV2.jsx:6960, 7104, 7169, 14894, 15097, 19481, 19552, 19559`, `InviteV2.jsx:911`, `shellLists.js:13`, `DatePartPage.jsx:30`. Local duplicate `plural` helpers with other signatures: `NudgeTheList.jsx`, `SeatingPartPage.jsx`, `NeuSeats.jsx`, `NeuBxB.jsx`, `InviteToTheList.jsx`. Mentioned, not merged (surgical).

## Not changed (as instructed)

Done-vs-selected look, the subtitle length (still four lines at 390), tool-door plates, priority order, dot shape (branch `neu-dot-dome`), the event-day outline. One selector in `neu.css` changed from `.cal-dots > .cal-mlate` to `.cal-dots .cal-mlate` because the rings now sit one level down; expect a trivial merge note with `neu-dot-dome` if it touched that line.

## Side by side (BEFORE | AFTER, same seed and crop; `hostv2/review-artifacts/score-fixes-plan/`, made by `capture.mjs`)

`sbs-more-390.png`, `sbs-legend-1440.png`, `sbs-legend-390.png`, `sbs-cal-390.png`. All four were opened. The More crop is the same page scrolled to the same element, so the two columns differ in scroll because the old tile was 350px tall.

Where the built grid still departs from canvas YP1-D / YP1 (the 10+ target): the board draws done tiles pressed in and the lit key raised (owner ruled the inverse at 10:27, kept); the phone subtitle is four lines where the board's is one; "Keep it on track" and More wrap to rows of three and one with empty cells on the right, where the board's phone grid is four across in every group; the done cue is a 7px dot, no word.

## Results

After merging `origin/neu-preview` (`72d4981f8`) and a fresh `e2e:build`: `scoreFixesPlan.spec.mjs` all pass (F1 8, F2 10 incl. the 820 and 1180 guards, F3 8, F4 2); neighbors `planListsMatch`, `everyDoorHasAPlate`, `theCalendarHasALegend`, `theEventDayFitsItsMarks`, `everyTapIsFortyFourSquare`, `theMonthShowsItsDots` pass. 9 files, desktop project, retries 0: 133 passed, 10 skipped, 6 failed. The 6 are all on the known-red list: `doneLooksDone` D1 and D3 at 390 and 1194 (x4), `theDesktopNextStep` sidebar 1440 and 1180 (x2). Vitest: `theStatusWordsHaveOneSource`, `singleSourceRatchets`, `oneWordForCount` 16 of 16. `yourPlanIsABoardOfKeys` has 3 failures that are identical on the base commit (not mine).
Red-proofs: F2 and F3 and F4 were watched red on the unmodified base build (the real bug is the fault). F1 was red on the base build and red again with `REDPROOF_F1=1` (puts the old phrase back into the page): 4 of 4 Brunch cases failed.

## Not verified

Real devices, WebKit, VoiceOver, iPad rotation, the 1024 to 1179 widths, the other events' calendars, a week with an event day AND "+N" at 360 beyond what `theEventDayFitsItsMarks` already covers, light-theme More tile image (spec measured it, image not opened).
