## Score fixes for the plan tiles (neu-score-fixes-plan, December 15, 2026)

Four (a) failures from the independent score of the plan tiles, one commit each, each spec red first. Full record: `docs/audits/2026-12-15_SCORE_FIXES_PLAN.md`.

- F1 legend: `STATUS.done.note` removed; every derived line says "green = done". `scoreFixesPlan.spec.mjs` checks the phrase against a real tile (done raised, selected carved, dot green).
- F2 tile grid: `neu-a2.css` `auto-fit` to `auto-fill`; equal tiles, More one tile at the end.
- F3 calendar: "+N" on its own line under the marks (`.cal-mrow`), the week grows. Dot styles and event-day outline untouched. One selector in `neu.css` went from `>` to a descendant combinator.
- F4: `src/plural.js` `countOf`; Calendar header only (other inline "N days" strings listed in the audit doc).
- F5: late ring is 12px (11px phone); corrected in `2026-12-15_CALENDAR_LEGEND.md`.

Known-red unchanged: doneLooksDone x4, theDesktopNextStep sidebar x2. Composites in `hostv2/review-artifacts/score-fixes-plan/` (`node capture.mjs before|after|compose`). Not verified: real devices, WebKit, VoiceOver, 1024 to 1179 widths. Needs an independent score; the builder did not score it.
