# Dark panel edges: is the rim fan the cause? And the lip spec that compared strings

Builder record, branch `neu-raise-corner-2` (from origin/neu-preview 72d4981f8). Two follow-ups to the corner fix.

## 1. The rim fan did NOT soften dark edges (I did not cause this)

Owner 12/15 15:26: "some edges of dark theme panels dont feel crispy like the light theme. particularly the light edge, top right." My fan (72d4981f8) was the suspect: fractional offsets (0.866, 0.5) on a 0-blur inset shadow are anti-aliased. Measured, not assumed: `e2e/edgeKit.mjs` samples painted luminance along a line perpendicular to each edge in DEVICE pixels; rise = 10 to 90 percent distance, contrast = hairline step against the surface, fwhm = full width at half height. Base bafab878a (pre-fan) vs current preview (post-fan), 1440x900, DPR 1, 2, 4. Cells are contrast / rise / fwhm, device px; "a -> b" is before -> after, a single value means unchanged.

| DPR | target | theme | top | left | top-right corner | right | bottom |
|---|---|---|---|---|---|---|---|
| x1 | plate | dark | 30/0.8/1 -> 29/0.8/1 | 30/0.8/1 | none -> 15/1.43/1 | 16/0.8/5 | 16/0.8/5 |
| x1 | plate | light | 22/0.8/1 | 22/0.8/1 | 11/1.29/4 -> 61/1.43/1 | 107/0.8/1 | 107/0.8/1 -> 108/0.8/1 |
| x1 | planTile | dark | 77/0.8/1 -> 76/0.8/1 | 77/0.79/1 | 34/1.57/1 -> 37/1.6/1 | 14/1.5/3 | 15/3.43/8 |
| x1 | planTile | light | 22/0.8/6 | 22/0.8/1 | 8/0.58/2 -> 44/0.84/1 | 82/0.77/1 | 107/0.8/1 -> 108/0.8/1 |
| x2 | plate | dark | 30/0.8/2 -> 30/0.83/2 | 30/0.8/2 | none -> 25/1.57/2 | 16/0.8/9 | 16/0.8/10 |
| x2 | plate | light | 22/0.8/2 | 22/0.8/2 | 12/0.8/7 -> 92/1.59/2 | 107/0.8/2 | 107/0.8/2 -> 108/0.8/2 |
| x2 | planTile | dark | 77/0.8/2 | 77/0.79/2 | 59/1.56/2 -> 65/1.61/2 | 14/2.66/6 | 16/7.56/15 |
| x2 | planTile | light | 22/0.8/11 | 22/0.8/2 | 14/0.63/2 -> 81/1.47/2 | 82/0.77/2 | 107/0.8/2 -> 108/0.8/2 |
| x4 | plate | dark | 30/0.8/4 | 30/0.8/4 | none -> 29/1.4/3 | 16/0.8/17 | 16/0.8/18 |
| x4 | plate | light | 22/0.8/4 | 22/0.8/4 | 16/0.8/3 -> 107/1.45/3 | 107/0.8/4 | 107/0.8/4 |
| x4 | planTile | dark | 77/0.8/4 -> 77/0.81/4 | 77/0.78/4 | 79/1.58/3 -> 81/1.65/3 | 14/5.08/13 | 15/13.5/30 |
| x4 | planTile | light | 22/0.8/4 | 22/0.8/4 | 18/0.75/1 -> 96/1.39/3 | 83/0.77/4 | 107/0.8/4 |

Findings:
- Straight top and left hairlines are identical before and after (rise 0.8, fwhm = DPR). The fan's axis vectors (1,0) and (0,1) land on whole pixels; only the diagonal-ish vectors are fractional, and they only matter on the corner arc.
- The top-right corner arc gained a lit hairline (dark plate: none -> 15 to 29; light: 11 -> 61 to 92) at rise about 1.4 to 1.6 (an arc is never 0.8 on a pixel grid, same as light). Fan made it more present, not softer.
- The board YP1-D (rendered, `e2e/darkEdgesBoard.spec.mjs`): dark top and left 76.7 / 0.8, equal to the build's raised tiles; dark right 6.6 and bottom 8: no hairline there either. The build matches the board.
- What IS different from light, in the build and in the board alike: light draws a crisp 1px shade line on the right and bottom (contrast 82 to 108, rise 0.8). Dark draws none (the dark shade rim is `inset 0 0 0 0 transparent` by token, "Dark keeps its one lit edge"); its right and bottom edge is the soft 16px shadow (contrast 14 to 16, rise 2.7 at x2, 5 at x4, fwhm up to 30). That is the plausible source of "not crispy like light". It is a theme design difference, present before the fan and on the board. Section 3 closes it at the owner's request.
- Side by side (board | before | after), opened and read: `review-artifacts/dark-edges/sidebyside-board-before-after-<dark|light>-1440-x<2|4>-planTile-topright.png`. Before and after show the same hairline weight and stair-stepping on the arc; the board's hairline fades out around 45 degrees while the build's continues down the right edge in both before and after.

Spec `e2e/darkEdgesAreCrisp.spec.mjs` (first version green on the fan; see section 3 for the assertion added after the scorer's finding): per size and DPR, dark top and left rise <= light + 0.5 device px, fwhm <= light + 1, hairline contrast >= 20 (light 22; board 76.7; build dark plate 30), and where light has a top-right hairline (>= 6) dark does too. Red-proofed: `rim.dark.raise` offset set to 0 -> "plate top: dark hairline contrast 6.9 < 20" at x1, x2, x4 (also fails lightLipIsClear's rim check, below).

Not verified: a real retina display, WebKit (Chromium only), 390 plate edges (the plate's top is off screen there; the 390 run measures option rows and plan tiles).

## 2. lightLipIsClear: string compare -> measured

The dark half compared computed box-shadow STRINGS to `lightLipBaseline.json`; the fan respelled `inset 1px 1px 0 c` as four fan layers of the same color, so four names went red with no pixel change. Now the baseline holds what the key PAINTS (recorded at DPR 4 from the bafab878a build, `LIGHTS_RECORD=1`): the lip rows 0.5 to 2.5 css px above the bottom edge, the lit rim 0.5 and 1.5 px inside the top and left edges, and the lip's composite contrast. Asserted within 6/255 per channel and 0.15 contrast.

PROVE: on the post-fan build, 4/4 names pass against the baseline recorded from the pre-fan build (`LLDIFF` lines carry the max deltas per key). Red-proof: `lit.lip` alpha set to 0 in neuTokens.json -> 4/4 fail on "dark X: the painted lip rows ...", "dark X: the lip contrast ..." and the light >= 1.8 composite; rim set to offset 0 -> 4/4 fail on "the painted lit rim". Tokens restored and rebuilt afterward.

## 3. The fix: a lit right / top-right rim in dark (this DEPARTS FROM THE BOARD)

An independent scorer (docs/audits/2026-12-15_RESCORE_PLAN.md) measured the same thing from the other side: rise width is about 0.8 device px in both themes (agrees with section 1: not blur, not fractional offsets), but dark hairline CONTRAST per side differs: right edge 1.11:1 dark vs 3.36:1 light, fading around the top-right arc. My table agrees (dark right 12 to 16 luminance steps against light 82 to 107; arc fading to nothing at the right).

**Design call for the owner:** the board YP1-D draws NO right-edge highlight in dark (right 6.6, arc fades near 45 degrees). This fix adds one, so the build now departs from the board on purpose, because the owner reported the dark edges as not crisp like light. Revert = set `rim.dark.right` offset to 0 (or delete it) in neuTokens.json.

Change (tokens only, no new hex): `rim.dark.right` = [[1, "edge"]] in `src/neuTokens.json`; `src/theme.js` draws it as the rim fan mirrored in x (vectors (-1,0), (-0.866,0.5), (-0.5,0.866): the right edge and the top-right arc, not the bottom, so a lit key's lip and the 12/14 "dark did not move" rows are untouched) and appends it to the lit-edge variables `--neu-c-rim-raise`, `--neu-c-rim-hi`, `--neu-c-rim-hi-soft` (at 70%), `--neu-c-rim-edge`, which is where every raised recipe spells its lit edge. TOKENS.md rim row updated. I first put it only in the lower-right slot (`--neu-c-rim-lo-line`); that moved the plate but not tiles, because tile recipes spell their lit edge via rim-edge and also draw their own dark `edge-lo` shade on the right. Measured, not assumed: the computed box-shadows of the seven targets showed it.

Spec (added to darkEdgesAreCrisp): dark RIGHT hairline contrast >= light / 1.5; dark TOP-RIGHT arc >= light / 1.5, but never asked to beat the dark plate's own top hairline (the plate's lit edge is the dim `edgeHi`, 30, by design; its arc reads 40 to 64 against a floor of 30). RED on the build before the fix (plate right 15.9 < 71.5 at x1/x2/x4, 390 plate 8.7 < 61.5; 6/6 red); GREEN after (6/6). Red-proof: `rim.dark.right` offset set to 0, rebuilt -> 6/6 red again, restored.

Numbers after, dark vs light, contrast (luminance steps), DPR 1 / 2 / 4, 1440 wide: right 76.7 in dark for plate, rail, tile, key, option row, detail plate (light 82 to 107, ratio 0.71 to 0.93), rise 0.78 to 0.8 (unchanged crispness). Top-right arc: tile 69 / 72 / 81 (light 44 / 81 / 96), key 60 / 76 / 76 (light 57 / 103 / 107), plate 44 / 40 / 64 (light 61 / 92 / 107; the plate floor is its own top, 30).

Neighbors on the fixed build: aRaisedTileHasASmoothCorner green (top-left corner excess unchanged), lightLipIsClear 4/4 green (lip rows and top-left rim unchanged within 6/255), vitest ratchet 16/16. Failures are only the known-red names (everyTapIsFortyFourSquare:272 x2, doneLooksDone x4, railSelectedIsClear x6, theDepthLookIsAccessible:21), identical to the run before this change. Dot dome: not touched (no dot/bead CSS), not separately run.

BOARD | before | after, opened and read (`review-artifacts/dark-edges/sidebyside-board-before-after-<dark|light>-1440-x<2|4>-planTile-topright.png`): dark x2: the board's lit hairline runs along the top and fades out around 45 degrees, nothing on the right; before, the same arc fades to a dim dotted line that ends before the right edge; after, a continuous 1 px line of the top edge's brightness wraps the corner and runs down the right edge. The after crop also shows the dot dome from the neighbor builder's work on the preview base.

Not verified: a real retina display, WebKit, carved wells (the rim token's `carve` untouched), the bottom edge in dark (still no hairline; the owner named top-right).
