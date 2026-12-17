## 12/15/2026 — Selected tile ink toward the bar's blue (branch `neu-accent-ink`)

Owner 19:24: lighten the selected tile's icon and label toward the bar, do not change the bar. Shipped the 4.2:1 ink `#1D68BE` (light only) via ONE new token, `color.{light,dark}.selectedInk` in `hostv2/src/neuTokens.json` (`--neu-c-selected-ink`, read by the five selected-tile rules in neu-vp-shell.css and neu-dp.css). Bar (`#4DA3FF`) and `accentInk` (`#1762B7`, every other consumer) unchanged; dark unchanged (ink = bar, dE 0).

**The owner should know:** imperceptible (dE <= 2) needs an ink near 2.1:1, i.e. unreadable. The edge (4.5) is dE 23.3 from the bar, the shipped 4.2 is 21.2, 4.0 is 19.9: the two blues still read as two. The only real lever is the bar's color (ruled out). OWNER-ACCEPTED sub-4.5 exception, ruling 12/15 19:24. Undo: set `color.light.selectedInk` to `#1762B7`. Owner pick (b): `#1863B9` (edge) or `#206BC2` (4.0), same line.

Files: `hostv2/src/neuTokens.json`, `theme.js`, `neu-vp-shell.css`, `neu-dp.css`; `test/theSelectedTileIsOneBlue.test.mjs`, `e2e/theSelectedTileIsOneBlue.spec.mjs`, `e2e/_accentInkCrops.spec.mjs`, `scripts/accentInkSideBySide.mjs`, `review-artifacts/accent-ink/`. Audit: `docs/audits/2026-12-15_ACCENT_INK.md`.

Traps: merge with `neu-amber-ink` touches `neuTokens.json` (one added line per theme here). Pre-existing red, not mine: `theDepthLookWearsTheCanvasTokens` (light accent literal), `everyBarReadsTheBarToken` (space-sheet.css `.nsp-segkey`). Playwright slot 0 shares port 5233, which another agent's preview was holding.

### 12/16/2026 finish pass (builder; not scored)

- Merged `origin/neu-preview` (07f3c7adc) into `neu-accent-ink`: CLEAN, no conflicts (merge 49e67dd18). `selectedInk` is still one line per theme (`#4DA3FF` dark, `#1D68BE` light); `neuTokens.json` parses; the only duplicate keys (`$contrast`, `$light`) are already on `origin/neu-preview`, not mine. Amber ink values and `neu-dot.css` untouched.
- GREEN (vitest, after the merge): `theSelectedTileIsOneBlue` 6/6, `singleSourceRatchets`, `theStatusWordsHaveOneSource`, 19/19 together. `singleSourceBaseline.json` unchanged vs preview. `AUTH_BYPASS=false npm run e2e:build` built.
- NOT RUN: the Playwright green run (theSelectedTileIsOneBlue, railSelectedIsClear, anAmberTileWearsOneAmber, everyStatusDotIsADome, theDepthLookIsAccessible at 1440/390 light/dark). It sat 30+ min in the shared `pwslot` queue (17 live tickets ahead, PWSLOTS=1), then I canceled it to stop holding the queue. No per-surface contrast or dE was re-measured this pass; the numbers above (4.21:1, dE 21.2) are from the earlier measurement and the unit guard.
- Re-run: `cd hostv2 && PWSLOTS=1 ./scripts/pwslot.sh npx playwright test e2e/theSelectedTileIsOneBlue.spec.mjs e2e/railSelectedIsClear.spec.mjs e2e/anAmberTileWearsOneAmber.spec.mjs e2e/everyStatusDotIsADome.spec.mjs e2e/theDepthLookIsAccessible.spec.mjs --retries=0` (expect railSelectedIsClear and theDepthLookIsAccessible:21 red, known).
