## 2026-12-15 neu-rail-scroll: a press on a rail tile no longer scrolls the rail; "Ask" key

Branch `neu-rail-scroll` off `origin/neu-preview`. Builder record: `docs/audits/2026-12-15_RAIL_SCROLL.md`. Not pushed (see below).

**What moved.** (1) `HostShellV2.jsx`, the sheet focus effect's cleanup: `opener.focus({ preventScroll: true })`. The cleanup of the open sheet ran when
another tile was pressed and scrolled the rail panel to the OLD opener tile (to the top, in the measured cases). (2) `neuMode.js` `KEY_WORDS`:
`[ASK_LABEL]: 'Ask'`, so the "Ask No Guesswork" key is one word, like board YP1-D. New: `e2e/aRailPressKeepsItsPlace.spec.mjs`,
`test/anAskKeyFitsItsTile.test.mjs`, `review-artifacts/rail-scroll/`.

**QA.** Red first: chained presses (the previous sheet still open) sent decisions, meaning, cohosts, ask, help and settings to scrollTop 0 at 1440,
Couples Trip (clean presses, with Escape between, did not reproduce). After the fix the same run holds every tile except Stuck?, 346 -> 325, which
is the panel's content getting shorter (the spec was then changed to compare against min(before, new end)).

**Traps.** The sheet effect reads `document.activeElement` as the next opener AFTER the cleanup moved focus to the old opener, so a sheet opened by
pressing a tile while another is open remembers the old tile as its opener (Escape returns focus to the wrong tile). Not changed; separate bug.
`test/yourPlanIsABoardOfKeys.test.mjs` fails on source-string checks, not touched by this branch.
The Playwright slots were all taken by other agents for long stretches; the run that confirms the relaxed chained check and the label tests may be missing, see the audit.

**Round 2, 12/16.** One `focusKeepScroll` helper plus a census test (`noBareFocusInTheShell`, baseline 38), the sheet opener read from the last pressed
button (fixes Esc returning to the wrong tile and the Ask tile), the rail and plan-page tile labels never break inside a word, and a selected rail tile
keeps its weight (the cause of "Message / s"). Two new specs (every tile open/close; every label whole at 8 widths), red then green, red-proofed.
See the Round 2 section of the audit for the failing-name comparison.
