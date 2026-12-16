# Selected tile ink toward the bar's blue (2026-12-15)

Builder record, branch `neu-accent-ink` (off `neu-preview`). Owner request 12/15 19:24: "lets tick the accent a tad lighter. get closer to edge or maybe just under. we want the vertical color and copy icon color to be imperceptible. don't change the vertical color." A builder never scores its own work.

## The finding the owner should read first

**Imperceptible is not reachable at a readable contrast.** In light the bar is the accent `#4DA3FF`, which is 1.99:1 on the pressed face (221,224,230). An ink within CIEDE2000 dE 2 of that bar is itself about 2.1:1 on the face: unreadable text. Every ink that is readable sits far from the bar:

| ink contrast on the face | lightest ink (same OKLab line, today's ink toward the bar) | dE2000 to the bar |
|---|---|---|
| 4.58 today | `#1762B7` | 23.8 |
| 4.5 (the edge) | `#1863B9` | 23.3 |
| 4.2 | `#1D68BE` | 21.2 |
| 4.0 | `#206BC2` | 19.9 |
| 3.0 | about `#3382DB` | 10.9 |
| 2.5 | about `#3F91EB` | 5.7 |
| 2.3 | about `#4498F2` | 3.4 |
| 2.1 | about `#4A9FFB` | 1.2 |

(`review-artifacts/accent-ink/curve.mjs`, `candidates.mjs`; math in `colorMath.mjs`.) Going from the edge to 4.0 moves the ink only 3.4 dE closer. The two blues will keep reading as two blues. The only levers that make them read as one: (a) darken the BAR (owner said no), or (b) accept ink near 2.5:1 or below, which fails WCAG text by a wide margin. Not shipped.

## Shipped

**4.2:1 candidate `#1D68BE`** (light only), as the owner-accepted sub-4.5 exception (ruling 12/15 19:24, "maybe just under"): the edge candidate is still dE 23.3 (> 2, clearly visible), so per the brief the 4.2 one ships. Measured 4.21:1 on the painted tile face, 4.28 on the well token, 4.57 on the page. dE to the bar 21.2 (was 23.8). **Dark is unchanged**: its ink is the bar's own `#4DA3FF`, dE 0 (6.0 to 6.3:1 on the face).

**One-line undo:** `color.light.selectedInk` in `hostv2/src/neuTokens.json` back to `#1762B7` (today's accentInk; contrast 4.58). **(b) Owner pick:** edge `#1863B9` (4.51:1, dE 23.3) or 4.0 `#206BC2` (4.03:1, dE 19.9) are one-token swaps in the same line; crops below.

## One new token, no per-tile CSS

`color.{light,dark}.selectedInk` in `neuTokens.json` (both themes must carry every key), published by `theme.js` as `--neu-c-selected-ink`, read by the five rules that paint a selected tile's icon and label: rail place `.srail-place.on` (The Day, After, Your plan, Next step), rail tile `.srail-row.on` and its `.neu-yp-key`, plan tile `.yp-row[data-yp-sel]` and its `.neu-yp-key` (neu-vp-shell.css, neu-dp.css). The bar still reads `--neu-c-bar` (accent), unchanged and pinned.

### Every consumer of `--neu-c-accent-ink` (grep), and what moved

Moved (selected state only): the five rules above. **Unchanged** (still `#1762B7`, 4.6:1, they are text and must stay): `.npf-src a` (neu-shop.css), `.neu-off-lead` (neu-vp-day.css), `.tb-link` (neu-travelers.css), flights remove/check/pill/segbtn/link (neu-flights.css), `--steel` and `--steel-soft` (neu.css, so every `var(--steel...)` in ask, sections, styles, money, guestsKit, shoppingList, PeopleSurface, LodgingCockpit), the legend's Next dot and ring (statusLegend.js `next`). The parallel `neu-amber-ink` builder's `status.*.ink` is untouched.

## Spec first (red), then green

- `test/theSelectedTileIsOneBlue.test.mjs` (tokens, rules, bar and accentInk pinned): RED before (3 of 6 failed: dE 23.8 over 21.5, theme.js token missing, rules still read accent-ink), GREEN after (6 of 6).
- `e2e/theSelectedTileIsOneBlue.spec.mjs`: 8 cells (Brunch and Couples Trip, 1440 and 390, light and dark), each measuring the rail tile (Money open), rail place (The Day) and plan tile: computed label, icon stroke, bar, painted face (screenshot pixels), contrast, dE2000. RED on the unchanged build (8 of 8 failed; light on dE 23.82, ink-vs-face and the missing token; dark on the missing token). Numbers in `review-artifacts/accent-ink/before-*.json` and `after-*.json`.
- Red-proof: see below.

## Measured today (before), painted

Light, face 221,224,230: ink 4.58:1, bar 1.99:1, dE ink to bar 23.82, icon and label identical (dE 0). The Day place measured face 4.08 at its carve edge (see not verified). Dark: ink = bar, dE 0, 5.99 to 6.29:1.

## Not verified

- Slot contention (12 builders on 3 slots, port 5233 busy): see the run results in the handoff.
- The painted face is sampled at three clear points, not under the glyphs: a pixel inside the label box was tried and rejected (sub-pixel fringe reads bluish). The place row's carve edge is darker (about 208,212,220), so the place label measures lower than the tile there.
- The owner's own perception: 21 dE is a visible difference by any measure; this change makes the ink a hair lighter, not one blue with the bar.
- Boards: dark only (YP1-D, "Your plan" row; the board's selected row is white ink with no bar). Light has no board. 390 has no board (YP1-D is a desktop frame).
