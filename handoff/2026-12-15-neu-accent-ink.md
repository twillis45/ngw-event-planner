## 12/15/2026 — Selected tile ink toward the bar's blue (branch `neu-accent-ink`)

Owner 19:24: lighten the selected tile's icon and label toward the bar, do not change the bar. Shipped the 4.2:1 ink `#1D68BE` (light only) via ONE new token, `color.{light,dark}.selectedInk` in `hostv2/src/neuTokens.json` (`--neu-c-selected-ink`, read by the five selected-tile rules in neu-vp-shell.css and neu-dp.css). Bar (`#4DA3FF`) and `accentInk` (`#1762B7`, every other consumer) unchanged; dark unchanged (ink = bar, dE 0).

**The owner should know:** imperceptible (dE <= 2) needs an ink near 2.1:1, i.e. unreadable. The edge (4.5) is dE 23.3 from the bar, the shipped 4.2 is 21.2, 4.0 is 19.9: the two blues still read as two. The only real lever is the bar's color (ruled out). OWNER-ACCEPTED sub-4.5 exception, ruling 12/15 19:24. Undo: set `color.light.selectedInk` to `#1762B7`. Owner pick (b): `#1863B9` (edge) or `#206BC2` (4.0), same line.

Files: `hostv2/src/neuTokens.json`, `theme.js`, `neu-vp-shell.css`, `neu-dp.css`; `test/theSelectedTileIsOneBlue.test.mjs`, `e2e/theSelectedTileIsOneBlue.spec.mjs`, `e2e/_accentInkCrops.spec.mjs`, `scripts/accentInkSideBySide.mjs`, `review-artifacts/accent-ink/`. Audit: `docs/audits/2026-12-15_ACCENT_INK.md`.

Traps: merge with `neu-amber-ink` touches `neuTokens.json` (one added line per theme here). Pre-existing red, not mine: `theDepthLookWearsTheCanvasTokens` (light accent literal), `everyBarReadsTheBarToken` (space-sheet.css `.nsp-segkey`). Playwright slot 0 shares port 5233, which another agent's preview was holding.
