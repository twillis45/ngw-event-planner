# Text-field parity: status log (12/13/2026)

Branch `neu-field-on-preview` (head after this log), one build commit `a974944a1` on `neu-preview` `7f21e490d`.
On `neu-preview` since `ee81f9340` (owner: ship now, test later). **No independent check has completed** (the checker was stopped before it wrote anything).

## Owner decisions
- **Halo (superseded 12/13 01:09):** was `--neu-c-focus`; the owner now wants the accent blue (`--neu-c-accent`, #4DA3FF) in BOTH themes ("for light theme I don't like the darker halo ring"). Consequence, known and accepted: the light-theme halo is 2.16:1 on the field, below the 3:1 non-text floor; `everyTextFieldIsOneField` (light, 390 and 1440) and `theDepthLookIsAccessible` (focus ring 3:1) go RED on purpose until the owner relaxes the gate or picks a darker accent. Earlier text: one color for every text field, `--neu-c-focus`, a 2px outline inside the edge. (Owner, 12/13: "focus".)
  The old base field used `--neu-now` (#4DA3FF), 2.16:1 on the light field, so the halo nearly vanished in light;
  `--neu-c-focus` is #1762B7 light (4.97:1) and #4DA3FF dark (6.21:1). Dark theme showed no difference.
- **Native selects:** stay 15px, the keypad radius (owner, 12/13: "15"). This keeps the 12/12 01:33 ruling in `neu-select.css`
  (one recipe for the 14) and supersedes a brief "12px" approval earlier on 12/13 that was given without that ruling in view.
  Selects are the one intended difference from text fields; nothing to build.

## What the build claims (builder's report, not independently verified)
- New `hostv2/src/neu-fields.css`, one `@import` in `neu.css`, no JSX changed. Every input/textarea: radius 12px
  (`--neu-r-field`), inset carve on `--neu-c-well`, no border, min height 46px, placeholder `--neu-c-hint`.
- Outliers the builder measured before: "$ paid" 18px with a halo outside the edge; base `.field` 12px; guests count and
  After count 20px; calendar step date 10px; search palette 8px with no halo; payment amount no halo; Ask bar 0px in a
  24px wrapper. Placeholders were 3.5:1; now 5.27:1 or better.
- Guard: `e2e/everyTextFieldIsOneField.spec.mjs` (+ `fieldKit.mjs`, `fieldWalk.mjs`, survey tool `_fieldCrawl.spec.mjs`).
  Builder reports it flagged 23 fields at 390 dark before the fix and 46 entries with the fault put back.
- Existing specs: 143 passed, 14 skipped, 4 failed; the builder says all 4 fail the same on the baseline.

## Known gaps (builder's own list, still open)
- Not measured: venue capture, invite design fields, Create page, lodging fields, receipt sheet, After recap note and lesson.
- The 46px floor was not run against the wider geometry specs (a11yFix2*, theDepthLookFitsSmallScreens, thePhoneFixes, etc.).
- Three wrapper-is-the-field cases are allowlisted (Ask bar, search palette, payment amount readout): unreviewed.

## To finish
1. Independent check: own measurement on the unmeasured screens, fault-test the guard (4px radius, old halo, removed
   `@import`, 40px floor), geometry suites vs baseline `7f21e490d`, zoomed "$ paid" next to "$ a price", dark and light.
2. (Owner, 12/13) Pushed to `neu-preview` at `ee81f9340` before the check, "test later"; the check above still stands.
