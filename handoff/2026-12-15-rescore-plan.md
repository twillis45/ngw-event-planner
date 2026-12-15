## Re-score of the plan tiles, plates, calendar, legend, dots and rim (rescore-plan, December 15, 2026)

Independent scorer, not the builder; scoring only, no product source changed. Build `6322a30bf`. Full record: `docs/audits/2026-12-15_RESCORE_PLAN.md`.

- Scores (previous to now): plan list 6.5 to 7.4, plates 5.5 to 7.2, calendar 7.2 to 8.2 (passes 8.0), status legend 4.0 to 6.8, dot dome 7.5, rim fan 7.4.
- Closed: F1 (legend says "green = done"), F2 (More tile 78.5px at 390, equal widths), F3 (no clipped "+N" at 360, 390, 481), F4 ("1 day"), F5 (late ring 12px). Still open: subtitle 3 to 5 lines vs the board's one.
- New: grey open dot is 1.04 to 1.27:1 (invisible in dark); dark right and top-right hairline is 1.11:1 where light is 3.36:1 (same width, so not blur).
- Specs: 149 tests, 135 passed, 13 failed, 1 skipped; every failure is on the known-red list (`doneLooksDone` x4, `railSelectedIsClear` x6, `lightLipIsClear` x3).
- Composites and scripts in `hostv2/review-artifacts/rescore-plan/` (`capture.mjs`, `dots.mjs`, `edges.mjs`, `composite.mjs`). Not verified: real devices, WebKit, VoiceOver, 1024 to 1179 widths, the rest of the known-red list.
