# Amber tile label to the tile ink; amber icon candidates (12/16/2026)

Builder record, branch `neu-amber-icon` (from `origin/neu-preview`, merged again at `1c2141beb`). A builder does not score its own work. Nothing here is merged.

## 1. Shipped on the branch: the light amber label is the normal tile ink (owner ruling 12/16 02:41)
Owner, on the light Money tile: the amber label with the 0.5px hairline "reads as a dirty double-outlined smear"; "copy in bold black should be ok". This closes the earlier hairline-versus-none-versus-darker-amber question (docs/audits/2026-12-15_AMBER_INK.md, owner-accepted exception: superseded for the label).
- One source, one gate: `theme.js` lists a state in `html[data-status-ink-text]` only where its ink clears `neuTokens.status.inkTextMin` (4.5:1) on the plate. Dark amber `#E3A54A` is 7.57:1, so dark copy stays amber and is not touched. Light amber `#B06400` is 3.69:1, so the light copy is not listed and is the normal tile ink. The hairline machinery (`inkEdge`, `inkEdgeWidth`, `[data-status-ink-edge]`, the four `-webkit-text-stroke` rules) is removed; icons candidate B draws its own override and needs none of it.
- Dot `#F0A12E`, lip and ring `#B06400` are unchanged. The icon is untouched in this change (still `#B06400` in light, the open question below).
- Measured on the light tile face: label `#16181C`, **14.59:1** (>= 7:1), the same color as the open neighbor tile's label, text-stroke 0, text-shadow none. Weight and size are the tile's own (not changed). A done tile's copy is `#2E3238` by its own older rule, left alone.
- Spec: `e2e/anAmberTileWearsOneAmber.spec.mjs` (label row rewritten: dark = the ink; light = the open neighbor's label color, no stroke, no shadow, >= 7:1, the "Before the day" note a neutral ink). Red first, on the old build: 2 failed, 1 passed (light 1440 and 390 fail: amber label `176,100,0` against the neighbor's `46,50,56`, hairline present; dark passes). `theStatusWordsHaveOneSource` and `singleSourceRatchets` (vitest): 14 passed; `singleSourceBaseline.json` unchanged (the new dot census fact `dotColorDeclarations`, baseline 7, is not touched by this change).
- Before and after, Your plan tile (Guests: the fixture's amber tiles are Guests, Food and Tasks; the Money tile is not amber in the seeded plan, so this is not the Money tile itself). BEFORE is the old label reproduced by override on the new build (amber ink + 0.5px stroke); AFTER is the build as it ships: `hostv2/review-artifacts/amber-icon/before-plan1440-4x.png`, `after-plan1440-4x.png`, `before-plan390-4x.png`, `after-plan390-4x.png` (and 1x). Read at 4x: before, the label is outlined and smeared; after, it is the same clean ink as every other tile's label, with the amber icon, dot and lip carrying the status.

## 2. Open for the owner: the amber icon reads brown on light (candidates only, nothing shipped)
On the light face `#E6E9ED`, `#B06400` is 3.69:1. The lightest pure amber that still clears 3:1 is about `#BD7100`; `#F0A12E` is 1.75:1. A stroke icon cannot be both clearly amber and 3:1 on that face: brown is the contrast floor. Candidates, light, plan tile (rail tile: the seeded plan has no amber rail tile at 1440, so it was not rendered; The Day has no amber tile with an icon, so it was not rendered either), label as shipped above. Script `review-artifacts/amber-icon/amberIconCandidates.mjs`; one-screen `comparison.png`; `measurements.json`.

| | Icon | Glyph vs its ground | HSL (h, s, l) | OKLCH L / C (dot: 0.769 / 0.152) | Icon box |
|---|---|---|---|---|---|
| A | `#C27000` | 3.07:1 vs face (clears 3:1) | 35, 1.00, 0.38 | 0.623 / 0.143 | 22px |
| B | `#F0A12E` + 0.5px dark hairline outline | 1.75:1 vs face (the hairline edge is 14.59:1) | 36, 0.87, 0.56 | 0.769 / 0.152 (the dot's own) | 22px |
| C | dark ink on an amber dome (dot recipe) | 8.33:1 vs the chip (a page-tone glyph would be 1.75:1 and fails) | glyph 220, 0.12, 0.10 | glyph 0.209 / 0.009; chip is the dot | 32px (+10px) |
| D | `#B06400` (current) | 3.69:1 vs face | 34, 1.00, 0.35 | 0.577 / 0.133 | 22px |
| E | neutral steel (before the amber ink) | 14.59:1 | 220, 0.12, 0.10 | 0.209 / 0.009 | 22px |
| F | the normal tile ink | 14.59:1 | 220, 0.12, 0.10 | 0.209 / 0.009 | 22px |

"Looks brown" proxy: OKLCH lightness against the dot's 0.769. D is 0.577 (0.19 darker), A is 0.623 (0.15 darker): both sit well inside the brown band at the same hue; A is only 0.046 lighter than D. Stroke width is 1.5px in every candidate; the tile is 113 x 74 at 1440 (44px target kept, C grows only the icon). Dark is unchanged: the dark amber tile still measures icon and copy `#E3A54A`, 7.57:1, and no candidate touches dark.

What I saw (4x and 1x crops, opened and read):
- A: barely different from D; still a brown-orange.
- B: reads amber but the dark outline gives it the same double-outlined, drop-shadowed look the owner just rejected on the label. Not recommended.
- C: reads unmistakably amber and lit (a bead like the dot), the glyph is crisp and dark; but it is a second, larger amber bead beside the dot, it grows the icon by 10px, and it adds a recipe (a chip on a tile) that the system does not have yet.
- D: brown, as reported.
- E and F: neutral; only the dot and the lip carry amber.

**Recommendation: F.** It follows the owner's own label ruling (the copy is bold black; only the dot and the lip carry amber), it has the best contrast (14.59:1), it removes the "brown" reading entirely, it needs no new token and no new recipe (drop the icon rule: `inkOn.needs` icon path), and it keeps one amber mark per tile (the dot). Runner-up C, if the owner wants amber on the icon itself; it would need one new token (`status.amber.iconInk` is not enough, it is a chip recipe) and a layout check for the +10px icon.

## Not verified
- The rail tile and The Day tile (no amber icon tile in the seeded plan at 1440).
- 1x and 4x were judged on a screen, not on a device; the brown proxy is OKLCH numbers, not a viewer study.
- The Money tile (the owner's screenshot) is not amber in the seeded plan, so the label crop is Guests.

## Run (merged tree, one rebuild)
`anAmberTileWearsOneAmber` (18 amber cases + 2 selected) plus `everyDotIsTheOneDot`: 48 passed (9.8 min). The first run on the new build failed 9 light cases on my own spec (it compared the amber label with a done tile, whose copy is `#2E3238` by its older rule); the neighbor is now an open tile. `theStatusWordsHaveOneSource` and `singleSourceRatchets` (vitest): 14 passed, baseline unchanged. Not re-run this round: the 11 neighbor specs of the amber-ink audit (railSelectedIsClear and doneLooksDone are known-red).
