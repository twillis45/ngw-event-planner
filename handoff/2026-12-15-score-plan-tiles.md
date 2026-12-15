## 12/15 score-plan-tiles: independent score of plan tiles, door plates, calendar legend, status legend

Record: `docs/audits/2026-12-15_SCORE_PLAN_TILES.md`. Scored `bafab878a`, BEFORE `92a16f5e5`. Scoring only; no product code touched.

- Scores BEFORE to AFTER: tiles 6.0 to 6.5, door plates 4.5 to 5.5, calendar legend 5.0 to 7.2, plan legend 6.5 to 4.0. Bless at 8.0: FAIL.
- False claim: the plan subtitle and `STATUS.done.note` say "green = done, pressed in". Done tiles are raised; only the selected tile is pressed (measured).
- Defect: on a 390 phone the More tile is 350x350 and blank (grid `350px 0 0 0`).
- Boards draw done pressed in and the lit key raised; the build inverted both. Owner ruling needed.
- Specs on AFTER (planListsMatch, everyDoorHasAPlate, theCalendarHasALegend, doneLooksDone): 65 passed, 4 failed; the 4 are the known-red doneLooksDone. Green specs do not assert the legend truth or the phone More tile.
