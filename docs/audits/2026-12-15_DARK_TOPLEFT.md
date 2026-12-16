# Dark panels: the upper-left lit edge, and the bottom lip

Builder record, branch `neu-dark-topleft` (from origin/neu-preview 4bdb8015f, after the revert of the right-rim commit). Owner 12/15 18:51 and 18:53: the earlier change went to the upper RIGHT when the concern was the upper LEFT; then "bottom lip of tiles is faded out".

## 1. Upper left: dark is NOT weaker than light

Painted pixels, 1440x900, DPR 1/2/4 (`e2e/topLeftEdge.spec.mjs`, `e2e/edgeKit.mjs`). Cells are "dark ; light": hairline step above the face in luminance (0..255) / 10-90 rise in device px, and the outer glow = peak luminance 1 to 10 css px outside the edge above the ground 26 px out.

| DPR | target | top step / rise | left step / rise | top-left arc (45 deg) | glow above top edge | glow above left edge |
|---|---|---|---|---|---|---|
| x1 | plate | +29 / 0.8 ; +22 / 0.8 | +30 / 0.8 ; +22 / 0.8 | +27 / 1.5 ; +22 / 1.5 | +7 ; +10 | +1 ; +5 |
| x1 | railPlate | +76 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +64 / 1.59 ; +19 / 1.59 | +4 ; +13 | +3 ; +13 |
| x1 | planTile | +76 / 0.8 ; +22 / 0.8 | +77 / 0.79 ; +22 / 0.8 | +67 / 1.55 ; +20 / 1.55 | +7 ; +13 | +1 ; +5 |
| x1 | railTile | +76 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +67 / 1.55 ; +20 / 1.55 | +4 ; +11 | +1 ; +9 |
| x1 | key | +76 / 0.8 ; +22 / 0.8 | +77 / 0.79 ; +22 / 0.8 | +59 / 1.6 ; +18 / 3.38 | +7 ; +13 | +6 ; +18 |
| x1 | optionRow | +76 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +59 / 1.6 ; +18 / 1.6 | +5 ; +13 | +4 ; +13 |
| x2 | plate | +30 / 0.83 ; +22 / 0.8 | +30 / 0.8 ; +22 / 0.8 | +28 / 1.66 ; +22 / 1.86 | +7 ; +11 | +1 ; +4 |
| x2 | railPlate | +77 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +73 / 1.44 ; +22 / 1.5 | +5 ; +13 | +4 ; +13 |
| x2 | planTile | +77 / 0.8 ; +22 / 0.8 | +77 / 0.79 ; +22 / 0.8 | +70 / 0.85 ; +21 / 0.87 | +6 ; +13 | +1 ; +4 |
| x2 | railTile | +77 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +70 / 0.85 ; +21 / 0.87 | +3 ; +11 | +2 ; +9 |
| x2 | key | +77 / 0.8 ; +22 / 0.8 | +77 / 0.79 ; +22 / 0.8 | +76 / 1.41 ; +22 / 1.39 | +6 ; +13 | +5 ; +18 |
| x2 | optionRow | +77 / 0.8 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +73 / 1.57 ; +21 / 1.54 | +5 ; +13 | +4 ; +12 |
| x4 | plate | +30 / 0.8 ; +22 / 0.8 | +30 / 0.8 ; +22 / 0.8 | +30 / 1.65 ; +22 / 1.48 | +8 ; +11 | +1 ; +4 |
| x4 | railPlate | +77 / 0.81 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +77 / 1.64 ; +22 / 1.56 | +4 ; +13 | +4 ; +13 |
| x4 | planTile | +77 / 0.81 ; +22 / 0.8 | +77 / 0.78 ; +22 / 0.8 | +77 / 1.59 ; +22 / 1.59 | +3 ; +16 | +1 ; +4 |
| x4 | railTile | +77 / 0.81 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +77 / 1.64 ; +22 / 1.54 | +5 ; +11 | +4 ; +9 |
| x4 | key | +77 / 0.81 ; +22 / 0.8 | +77 / 0.78 ; +22 / 0.8 | +77 / 1.69 ; +22 / 1.62 | +6 ; +13 | +6 ; +18 |
| x4 | optionRow | +77 / 0.81 ; +22 / 0.8 | +77 / 0.8 ; +22 / 0.8 | +76 / 1.6 ; +22 / 1.59 | +5 ; +13 | +5 ; +13 |

Plainly: the dark lit hairline is stronger than light's, not weaker: tiles, rails, keys and option rows +76 to +77 against light +22 (3.5x, matching the earlier 2.6x to 3.5x); the big plate +29 to +30 against +22 (1.4x). Rise is 0.8 device px in both (equally crisp). Around the arc dark holds +59 to +77 (light +18 to +22). The board YP1-D agrees: dark top and left +77 / 0.8, arc +61 to +77; board light +22.
What IS smaller in dark is the soft OUTER GLOW: the white halo that gives light its pop is +10 to +18 luminance steps in light and +1 to +10 in dark (about half, and about a quarter on the left edge). That is a property of the dark `sh-light` token (a faint #2C2F35 on a #1E2024 ground, at most about +14 even if fully opaque), not of the rim. I did not change it: no code change for the upper left. Dark is already equal or better; if the owner wants more pop, the lever is `sh-light` itself, a design call.

Crops, opened and read (`review-artifacts/dark-topleft/sidebyside-planTile-topleft-x4.png` and `...-plate-topleft-x4.png`; BOARD dark | DARK built before | DARK built after | LIGHT built | BOARD light): the dark built hairline is a clean 1 device-pixel-wide gray-white arc as bright against black as light's white against near-white, and the same as the board's; the visible difference to light is the wide pale halo around the light tile, which dark shows as only a faint lift.

## 2. The bottom lip: weak in dark since always, not a fan regression

Bottom edge, step against the face / rise, dark pre-fan base bafab878a, dark now (4bdb8015f), light, board:

| DPR | target | dark pre-fan | dark now | light |
|---|---|---|---|---|
| x1 | plate / tile / key | 16 / 0.8, 15 / 3.4, 15 / 3.4 | -16 / 0.8, -15 / 3.4, -15 / 3.4 | -108 / 0.8 |
| x2 | plate / tile / key | 16 / 0.8, 16 / 7.6, 16 / 7.6 | identical | -108 / 0.8 |
| x4 | plate / tile / key | 16 / 0.8, 15 / 13.5, 15 / 13.8 | identical | -107 / 0.8 |

(Rail tile and option row: dark 13 to 15, rise 3.5 / 6.5 / 15; light -57 to -64, rise 0.73.) Pre-fan equals now, to the digit: I did not cause it. The tile's bottom edge in dark is only the 13 px soft outer shadow plus an inset shade (rise 3 to 15 px, a gradient), where light draws a 1 px line. The board YP1-D draws -8 / 0.7 in dark (also weak, but a line) and -19 in light; the BUILT light (-108) is already far stronger than the board's.

lightLipIsClear does not cover this edge. It samples the accent lip rows of the five LIT keys and the lit rim at the top and left edge, in painted pixels; the plain tile bottom is not in its baseline, and it stays green because those lit-key rows did not change.

## 3. The fix (a design call to show the owner)

Spec first: `e2e/darkBottomLipIsClear.spec.mjs`: for plate, rail tile, plan tile, key and option row at DPR 1/2/4, the dark bottom hairline stands at least 25 luminance steps off the face (light/5 is 12 to 22, pre-fan dark 13 to 16, board 8) and its 10-90 rise is within 1 device px of light's. RED on the build before the change (3 of 3: "plate: dark bottom lip step -15.9 (< 25 off the face)", tiles fail on rise).

Change, existing token only, no new hex: `rim.dark.bottom` = [[1, "edgeHi"]] (a straight 1 px inset line at the bottom edge in the same #3A3E45 as the lit top-left line), drawn by `src/theme.js` into `--neu-c-rim-edge` and the dark `--neu-c-rim-lo-line` (the lit-edge variables of plain raised tiles) and a new variable `--neu-c-rim-bottom` appended to `--neu-raise-hero` (the plate, neu-dn.css). It is NOT in `--neu-c-rim-raise`, so a lit key's accent lip rows do not move. TOKENS.md rim row updated. Result: tiles, rails, keys, option rows bottom +28 to +30 / rise 0.57 to 0.6 (a line, crisper than light's 0.74 to 0.8); plate bottom +30 / 0.8 (green with the hero variable; with only the tile variables it stayed at -16).
Departure: a LIGHTER line at the bottom of a dark tile is a rim-light, not a shade line like light's; it is the smallest token change that makes the lip a line without a new color. Revert = offset 0.

Crops, opened and read (`sidebyside-planTile-bottom-x4.png`, `sidebyside-plate-bottom-x4.png`): before, the lit arc simply fades out at the bottom-left corner and the bottom edge is a dark band with nothing crisp; after, a continuous line runs round the corner and along the bottom at the same weight as the sides; light draws a gray shade line there.

Red-proof: the pre-change build is the fault (token absent): 3 of 3 red; with it, green. Neighbors on the fixed build: aRaisedTileHasASmoothCorner and lightLipIsClear green (4 of 4); darkBottomLipIsClear green 3 of 3.

Not verified: real retina, WebKit, carved wells, the dot dome (no dot CSS touched; not separately run), the full neighbor list (only the three specs above plus the new ones were rerun on the fixed build).
