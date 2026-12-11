# Invite stocks: textured grounds

Owner-approved texture study, 12/8 to 12/10/2026. Branch `invite-stocks`.

A stock is an invite paper (`lib/inviteTone` `INVITE_STOCKS`) whose ground is a pre-rendered
JPEG tile. It is stored in the same field as every other look, `event.inviteStyle`, as
`<key>` (foil on, the default), `<key>:flat` (foil off), `:silver`, `:rose` and `:debossed`,
read by the one parser (`parseInviteStyle`). Nothing saved before changes: every earlier value
parses to what it did (golden table in `src/lib/__tests__/theInviteStocks.test.js`).

## The six stocks

| key | name | ground (flat) | foil ink (flat) | body ink | quiet ink | tile |
|---|---|---|---|---|---|---|
| `linen-brown` | Brown linen | `#402B22` | `#C0912E` | `#F2DBBB` | `#D9C4A8` | 640 px, 86 KB |
| `linen-navy` | Navy linen | `#1E2C52` | `#BD8E2C` | `#F2DBBB` | `#D9C4A8` | 640 px, 95 KB |
| `linen-cream` | Cream linen | `#D1CABA` | `#6F4E19` | `#2A1D14` | `#5E4B3C` | 640 px, 173 KB |
| `pebble-oxblood` | Oxblood leather | `#401C1D` | `#B98A2A` | `#F2DBBB` | `#D9C4A8` | 1400 px, 278 KB |
| `pebble-navy` | Navy leather | `#1E2C52` | `#BD8E2C` | `#F2DBBB` | `#D9C4A8` | 1400 px, 303 KB |
| `heavy-ivory` | Heavy ivory paper | `#F0E5CF` | `#855F1F` | `#2A1D14` | `#5E4B3C` | 1024 x 600 px, 56 KB |

Flat colors are the study's measured values (finish12 and finish16 `flat.json`, finish14
`contrast_table.md`, `finish.flat_ink` on the Gold ramp at 4.6:1). Each ground is the mean color of
the textured ground, so it is the tile's own mean and the fallback color under it. Two differences from
the brief's lock colors, both the study's own measured means: cream linen is `#D1CABA` (209,202,186), not the
lock (226,213,188), and heavy ivory is `#F0E5CF`, not (240,230,208). Tile means measured on the JPEGs:
brown (63.6, 42.6, 33.6), navy (29.7, 43.7, 81.8), cream (207.6, 200.8, 184.7), oxblood (63.8, 27.8, 28.8),
pebble navy (29.8, 43.8, 81.9), ivory (240.0, 230.0, 208.0).

## Sources and licenses

All three scans are CC0 (no attribution required; terms checked by the owner 12/10/2026).

- Rough Linen: Poly Haven `rough_linen`, 2K diffuse, normal (GL), roughness and displacement maps.
  https://polyhaven.com/a/rough_linen (CC0).
- Pebble leather: ambientCG `Leather037`, 2K-JPG, NormalGL, Roughness, Displacement. The scan's Color map is
  flat, so all the pebble is lit normals plus displacement. https://ambientcg.com/a/Leather037 (CC0).
- Heavy ivory paper: ambientCG `Paper001` (the study's `paper-medium-1024.jpg` tile of the 12/8 polish pass,
  1024 x 600, seamless, used as a luminance ratio on the ivory ground). Paper006 was rejected in the study
  (kraft, flat normal map). https://ambientcg.com/a/Paper001 (CC0).

## How the tiles were generated

Study toolchain `finish16/tools` (`grounds.py`, unchanged math), run on the WHOLE seamless scan as one
period (no crop, wrap-resampled), so the tile repeats without a seam (wrap-edge difference over
neighbor-pixel difference: linen 1.07 to 1.19, pebble 1.05 to 1.08, ivory 0.93 to 1.13; 1.0 is no seam).
The parameters are in each file name under `hostv2/src/assets/stocks/`.

| stock | params |
|---|---|
| linen brown, cream | `sc 0.4`, `ks 0.35`, `kc 0.15`, `kd 0.10`, `kspec 0.05` (the locked Rough Linen "tight") |
| linen navy | `sc 0.4`, `ks 0.5`, `kc 0.3`, `kd 0.15`, `kspec 0.08` |
| pebble oxblood, navy | `PEBBLE_G`: `mag 1.5`, `ks 0.22`, `kd 0.06`, `blur 2.5`, soft clip `1.0`, `kc 0`, `kspec 0.05` (the soft pebble, owner 12/10) |
| heavy ivory | tile `paper-medium-1024.jpg`, gain 1.0, on (240, 230, 208) |

Linen and pebble were rendered at the study's pixel scale, then Lanczos-resampled to the tile size.
JPEG quality 78 to 82, progressive, 4:2:0. The page shows linen at 312 CSS px, pebble at 1170 CSS px and
ivory at 390 CSS px, which is the study's scale (1024 study px = 390 CSS px). Total of all six: 990 KB; a guest
loads only the one tile their invite wears. JPEGs are not in the offline shell's precache list.

## How the page draws a stock

- One `::before` layer under the copy, as the papers' grain: the tile as `background-image`, repeating, over the
  stock's flat color (`--stock-paper`). No blend mode (branch `invite-grain-no-blend`: a blend inside the sheet
  makes the copy lose its smoothing). Guarded by `hostv2/test/theStockTilesAreWebSized.test.mjs`.
- Foil on a stock is the existing foil mechanism: Gold (Antique gold on the light stocks), Silver (Pewter on the
  light stocks), Rose gold, or Off. The rules' gradient is the study's Gold ramp stops, every stop at 3:1 or
  better on its ground (display floor); the title and labels are the one flat foil ink. The page does NOT draw
  the study's mirror shading: that was a per-pixel render of lit metal, and the page's foil is a gradient on the
  rules and one flat ink on the letters.
- Finish: embossed has no relief on the letters (owner, 12/10/2026), so there is no second finish for plain
  ink. The menu is Embossed (foil letters, no relief) and Debossed with foil on, Flat and Debossed with foil off.
- Debossed (dark stocks): title letters with a shaded top-left wall, a lit bottom-right lip and a soft dark moat,
  drawn with `drop-shadow` in CSS. It is an approximation of the study's stamped zone (no flattened weave, no
  sloped wall, no inner shadow).
- Small copy on the dark stocks keeps a thin stamped impression (a hair of moat and a lit lip, `text-shadow`).
  None on cream or ivory (the study: a gray smudge there).

## The flat version

The email's picture (`inviteCardImage.js`, through `inviteCardModel`), print and forced colors draw the ground
color, the ink, and ONE flat foil ink: no texture, no gradient (not even the papers' gradient on the rules).
Every pair is measured at 4.5:1 or better in `theInviteStocks.test.js`, one gate per stock (ink, quiet ink, foil
ink, the Yes button's words on its fill), and 3:1 for the foil's display stops and the field edge.

## Left out, and why

- Mirror shading (copper mirror, gold mirror, leaf, matte as separate renders): per-pixel lit metal. The page draws
  its own foil. Copper is not offered; the existing metals are.
- The per-letter impression on cream and ivory, and any "thick stock" strength: the finish17 round read as a
  heavy halo or a smudge (coordinator, 12/10).
- Raised emboss: ruled out by the owner.
- Debossed on cream linen and heavy ivory: not offered (the per-stock `deboss` flag is false). The pressed-title
  shadows are tuned for dark grounds; the light grounds were not shown to read cleanly at 390 px, and the
  coordinator's rule was to leave it out unless they do.
- The study's blind-emboss fallback ("title in body ink") is not used: the flat version prints the title in the
  one flat foil ink, which clears 4.5:1 on every ground.

## Stock colors: four palettes on linen and leather (owner, 12/11/2026)

Owner ruling 12/11/2026: build four of the approved palettes on the two textures, eight new stocks; the other 33
palettes are parked (no tiles, not shipped). One table, `STOCK_COLORS` in `src/lib/inviteTone.js`; each row makes a
linen and a leather stock, key `<texture>-<palette key>`, name "<palette> linen" / "<palette> leather". The palette
supplies the ground (the tile's color), its cream words (`#F8F1E4`; quiet words that cream eased 20% toward the
ground) and its foil ink; the stock supplies the texture, the foil menu (Gold, Silver, Rose gold, Off) and the
thin small-copy impression on dark grounds. Debossed is not offered on these (never shown on these grounds). The
palettes' values are copied from `origin/invite-deep-palettes` (INVITE_DEEP, INVITE_WINES), which is not merged.
To add a parked palette: one row in `STOCK_COLORS`, its two tiles (the same method, below) and their two lines in
`styles.css`; `theStockColors.test.js` fails until all three exist.

Tiles: the same method, scale and JPEG settings as the six (linen 640 px, pebble 1400 px, quality 80,
progressive, 4:2:0; linen params `sc 0.4, ks 0.35, kc 0.15, kd 0.10, kspec 0.05`, pebble `PEBBLE_G`), only the
ground color differs. Wrap-edge difference over neighbor-pixel difference: linen 1.12 and 1.18, pebble 1.06 to
1.11. Tile means are the ground to within 0.6 of a level in every channel.

| key | ground | foil (flat) | tile | ink p5 | foil p5 | quiet p5 | status |
|---|---|---|---|---|---|---|---|
| `linen-deep-forest-marigold` | `#172619` | `#E09E25` | 640 px, 62,842 B | 14.24 | 5.55 | 7.65 | Shipped |
| `linen-deep-plum-marigold` | `#490839` | `#E09E25` | 640 px, 66,734 B | 13.74 | 5.09 | 6.86 | Shipped |
| `linen-deep-navy-marigold` | `#1B2C3B` | `#E09E25` | 640 px, 76,023 B | 12.90 | 4.66 | 6.55 | Shipped |
| `linen-wine-merlot-cashmere` | `#51121A` | `#A4B9CE` | 640 px, 74,024 B | 13.06 | 5.39 | 6.43 | Shipped |
| `pebble-deep-forest-marigold` | `#172619` | `#E09E25` | 1400 px, 238,923 B | 13.40 | 5.77 | 8.16 | Shipped |
| `pebble-deep-plum-marigold` | `#490839` | `#E09E25` | 1400 px, 280,576 B | 12.77 | 5.35 | 7.48 | Shipped |
| `pebble-deep-navy-marigold` | `#1B2C3B` | `#E09E25` | 1400 px, 280,321 B | 11.88 | 4.87 | 7.15 | Shipped |
| `pebble-wine-merlot-cashmere` | `#51121A` | `#A4B9CE` | 1400 px, 288,265 B | 12.02 | 5.66 | 7.03 | Shipped |

Adjusted: none. Omitted: none. Total of the eight tiles: 1,367,708 B; a guest loads one. `p5` is the worst 5% of
the textured ground within 2 px of the copy (after the impression), WCAG ratio of the flat ink against each pixel
(the study's measure, `scratchpad/stock-colors`, rendered at the card's 1024 x 1536, not on the exported tiles).
The bars are ink 4.5 and foil 3.0. Flat ratios (the email's picture, print): words 12.7 to 14.1, foil 6.2 to 7.2.
Two grounds sit close to an approved one, by CIEDE2000: Merlot & Cashmere is 7.3 from Oxblood leather, and Navy &
Marigold is 9.7 from Navy linen and Navy leather (the study's own bar for "distinct" was 6.7).
The Looks deck is unchanged (the six stocks only); a palette stock she already wears rides as her own first card.
The picker's Stock group is grouped Linen, Leather, Paper (twenty-two entries and Plain paper after the 12/11 additions below).

## Stock colors, second round: Graphite & Neon Pink, Cherry & Blush, Champagne & Mocha (owner, 12/11/2026)

Owner approved three more palettes from the study (`stock-colors`, 12/11/2026): five new entries. The one table,
`STOCK_COLORS`, now lets a row name which textures it is offered on (`{ textures: ['paper'] }`; the default is linen and
leather). A paper entry is key `heavy-<palette key>`, named "<palette> paper", family `heavy`, so the picker puts it under the
existing Paper heading beside Heavy ivory. A row may also name its own ink (default the palettes' cream `#F8F1E4`); Champagne
takes the dark brown `#2A1D14` and its quiet words are that ink eased 20% toward the ground, as for the other rows. Palette values
are copied as literals from `origin/invite-deep-palettes` (`deepPaper('deep-graphite-pink', ...)`, `winePaper('wine-cherry-blush', ...)`,
`winePaper('wine-champagne-mocha', ..., DEEP_BROWN_INK)`), which is not merged. The 8 earlier palette stocks, the six approved
stocks and every saved key are unchanged (`theStockColors.test.js` pins the eight; the golden parse test in `theInviteStocks.test.js`
passes).

Light grounds follow the cream and ivory rules: no small-copy impression (the impression CSS is gated on the dark sheet), no
Debossed, ink and foil from the palette. Champagne's palette foil `#5A4A3E` clears 4.91:1 flat on its ground (3:1 needed), so it is
**not adjusted**; no solver was run.

| key | ground | foil (flat) | tile | tile mean on the JPEG | ink p5 | foil p5 | quiet p5 | grain | flat ink / foil / quiet | status |
|---|---|---|---|---|---|---|---|---|---|---|
| `linen-deep-graphite-pink` | `#303030` | `#F860A3` | 640 px, 86,043 B | (47.6, 47.6, 47.6) | 11.94 | 3.28 | 5.79 | 2.84 | 11.75 / 4.52 / 8.10 | Shipped |
| `pebble-deep-graphite-pink` | `#303030` | `#F860A3` | 1400 px, 282,411 B | (47.8, 47.8, 47.8) | 10.84 | 3.44 | 6.46 | 5.12 | 11.75 / 4.52 / 8.10 | Shipped |
| `linen-wine-cherry-blush` | `#670626` | `#E8B7C2` | 640 px, 77,252 B | (102.6, 6.8, 38.3) | 11.67 | 5.05 | 5.18 | 3.20 | 11.46 / 7.35 / 7.65 | Shipped |
| `pebble-wine-cherry-blush` | `#670626` | `#E8B7C2` | 1400 px, 300,053 B | (102.9, 6.1, 38.5) | 10.46 | 5.41 | 5.86 | 5.75 | 11.46 / 7.35 / 7.65 | Shipped |
| `heavy-wine-champagne-mocha` | `#D8C2A8` | `#5A4A3E` | 1024 x 600 px, 49,408 B | (215.3, 194.3, 167.4) | 8.83 | 4.57 | 5.57 | 0.46 | 9.50 / 4.91 / 5.95 | Shipped (see below) |

Adjusted: none. Omitted: none. Total of the five tiles: 795,167 B (all thirteen palette tiles 2,162,875 B; a guest loads one).
Tile means are the ground to within 0.8 of a level in every channel. `p5` is the study's measure (worst 5% of the textured ground
within 2 px of the copy, rendered at 1024 x 1536, not on the exported tiles); the flat column is the email's picture and print,
measured per entry in `theStockColors.test.js`. Graphite's foil is the tightest: flat 4.52 (bar 4.5) and p5 3.28 on linen (bar 3.0).

**Champagne & Mocha is dE 6.6 from Cream linen**, just under our own 6.7 bar for "distinct" (the closest pair already approved:
Cream linen and Heavy ivory). The owner approved it knowing that; it is shipped on paper only, where contrast and grain pass
(grain 0.46 in the paper band 0.35 to 0.65). On linen it fails (ink p5 2.97, foil p5 1.51) and on leather it is far too noisy
(grain 14.88), so the table row offers it on paper alone. Graphite is 9.5 from Brown linen; Cherry & Blush 11.4 from Oxblood leather.

Tiles: the same method. Linen and leather as before (`gen8.py` logic, linen `sc 0.4, ks 0.35, kc 0.15, kd 0.10, kspec 0.05`,
`PEBBLE_G`, quality 80). The paper tile is the Heavy ivory tile method (Paper001 `paper-medium-1024.jpg`, used as a luminance ratio
on the ground color, quality 82), same code, ground `(216, 194, 168)`, shown at 390 CSS px. Wrap-edge ratio: linen 1.13/1.18 and
1.12/1.18, pebble 1.05/1.09 and 1.06/1.10, paper 1.13/0.94. The Looks deck is unchanged (the six approved stocks only); a palette
stock she already wears rides as her own first card.

## Stock colors, third round: Noir & Caramel and Clay & Blush (owner, 12/11/2026)

Owner approved the study's option-sheet recommendations: Noir & Caramel on linen and leather (two entries) and Clay & Blush on
heavy paper only (one entry), through the same `STOCK_COLORS` rule (a row may now also name its own quiet words, `sub`). Dusty rose,
the black lifts L* 9 and L* 15, and Clay on linen or leather are parked, not built. Keys: `linen-wine-noir-caramel`,
`pebble-wine-noir-caramel`, `heavy-clay-blush`. The black is named "Noir & Caramel" ("Eclipse" dropped; the key keeps the
palette's own `wine-noir-caramel`).

**The black's ground is a lifted value, not the palette's.** The palette's `#151311` (L* 6.0) is too dark for the weave to show
(grain 1.07 on linen, 1.92 on leather, both under the band). The ground is `#231F1B` (L* 12.07), found by the study's options sheet
(`stock-colors/options`, `black_L12`) with a hue-preserving search of 8-bit sRGB (Lab hue 73 degrees held, L* within 0.12 of 12;
chroma rises from 1.5 to 3.6 as it lifts). Ink `#F8F1E4`, quiet `#CBC5BA` and foil `#A9855F` are the palette's own literals.

**Clay & Blush foil is ADJUSTED.** The palette's hue `#B8674A` is 3.44:1 on `#F7E7E1`, under the 4.5 flat bar. Before `#B8674A`
(3.44:1), after `#9B573E` (4.57:1), by easing it toward black in 2% steps (the app's `clearing`). Ink `#1F1C1B` and quiet `#5E5352`
are the base palette's literals (14.09:1 and 6.16:1).

| key | ground | foil (flat) | tile | tile mean on the JPEG | ink p5 | foil p5 | quiet p5 | grain | flat ink / foil / quiet | dE2000 | status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `linen-wine-noir-caramel` | `#231F1B` | `#A9855F` | 640 px, 62,315 B | (35.2, 30.6, 26.4) | 14.71 | 4.02 | 7.92 | 2.00 | 14.57 / 4.84 / 9.53 | 6.2 from Graphite & Neon Pink leather | Shipped (two flags below) |
| `pebble-wine-noir-caramel` | `#231F1B` | `#A9855F` | 1400 px, 232,928 B | (35.4, 30.9, 26.6) | 13.95 | 4.14 | 8.39 | 3.53 | 14.57 / 4.84 / 9.53 | 6.2 from Graphite & Neon Pink leather | Shipped (one flag below) |
| `heavy-clay-blush` | `#F7E7E1` | `#9B573E` (ADJUSTED from `#B8674A`) | 1024 x 600 px, 58,339 B | (245.8, 230.8, 223.8) | 13.06 | 4.23 | 5.78 | 0.51 | 14.09 / 4.57 / 6.16 | 8.5 from Heavy ivory paper | Adjusted |

Omitted: none. Total of the three tiles: 353,582 B (all sixteen palette tiles 2,516,457 B; a guest loads one). p5 and grain are
the study's measures (rendered at 1024 x 1536, not on the exported tiles).

Honest flags, both on the black:
- **Distinctness:** dE2000 6.2 from Graphite & Neon Pink, under our 6.7 bar (the closest pair already approved is 6.7). Shipped
  as approved.
- **Linen grain is at the floor:** 2.00 against a band floor of 1.99, so linen is borderline; leather (3.53 in a 3.04 to 6.43 band) is a clear pass.
- Clay's tile mean is 1.2 levels under its ground in red and blue (245.8 vs 247, 223.8 vs 225): on a ground this pale the JPEG's
  YCbCr round trip clips the highlights (q95 4:4:4 still reads 246.0), so it is a hair over the one-level target, not a method change.

Tiles: the same method as the second round (linen and `PEBBLE_G` with the approved parameters; paper is the Heavy ivory code on the
ground `(247, 231, 225)`, q82). Wrap-edge ratio: linen 1.12/1.18, pebble 1.08/1.11, paper 1.13/0.93.

## The title's foil: a metal gradient on the title only (PROTOTYPE, owner approved scoping, 12/11/2026: "Yes title")

The owner's 12/1 to 12/2/2026 ruling "Don't want copy to have gradient on top" is relaxed for ONE element: the invite's TITLE
(`.inv2-name`), on a stock with foil on. Every other line of copy stays one solid ink on an even paper
(`theInviteCopyIsSolidInk.spec.mjs` carries the dated amendment and asserts no other element is gradient-clipped). Not in whatsNew
(prototype; the owner decides after seeing it).

- **What is drawn.** Foil on, on a stock, not Debossed: the title is `background-clip:text` over the chosen metal's gradient, with the
  solid `color` (the one flat foil ink) as the fallback. No blend mode, no filter, no animation; forced colors and print draw the flat
  ink. Foil Off is solid ink as before. Debossed keeps its `drop-shadow` filter, so a Debossed title stays solid ink. A paper that is
  not a stock (suede, ivory paper, a palette) is unchanged.
- **Dark stocks: a mirror.** Two bright highlight bands over darker bands (`MIRROR` in `lib/inviteTone`, 115 degrees, like the rules).
  Tones are the metal's own: the highlight is the lightest stop of the metal's gradient (Gold ramp's `#EEC862`; Silver's `#FCFCFD`;
  Rose gold's `#F5E5DF`), the body is the flat foil ink, the shadow is the darkest of the metal's stops and the ink eased 35% toward
  the ground. A palette whose gold is not a saturated gold hue (Graphite & Neon Pink, Cherry & Blush, Merlot & Cashmere, and the tan of
  Noir & Caramel) lightens its own ink to the gold ramp's luminance steps instead of borrowing the literal gold highlight (first
  pass drew Noir & Caramel with the literal gold on a tan ink and it read as a muddy tan-to-yellow smudge).
- **Light stocks: a restrained leaf.** The same tones at half the swing (`TITLE_LIGHT_SWING` 0.5) in a softer shape (`LEAF`).
- **The gate, measured.** `TITLE_GROUND` (`src/lib/inviteTitleGround.js`, generated by `hostv2/scripts/measureTitleGround.py`) is, per
  stock, the ground's relative luminance at the 5th and 95th percentile under the title (the tile drawn as the page draws it, at 390
  and 2x device pixels, the title's region x 20..330, y 55..158 on a two-line name). A stop's worst ratio is the study's p5 (the worst
  5% of the ground). Every stop must hold 3:1 (`TITLE_BAR`), and the gradient's mean must hold the flat foil ink's ratio on the flat
  ground. A stop that misses is eased toward the flat ink (ADJUSTED); if the flat ink itself is under 3:1 at p5, or the metal would
  read flat (highlight against shadow under `TITLE_MIN_SWING` 1.25), the title stays solid (SOLID FALLBACK). The test re-hashes each
  tile, so a changed tile fails until the script is run again.
- **The flat version is untouched.** The email's picture, print and the flat card still draw ONE flat foil ink
  (`theInviteTitleFoil.test.js`, every stock by metal: the card model names the flat ink and carries no gradient).
- **What existing invites see.** An invite that already wears a stock with foil on now shows its title in the metal's gradient (and
  nothing else changes). Foil Off, Debossed and Cream linen look as they did.

88 combinations (22 stocks by gold, silver, rose gold, copper, after merging the metals work): 10 PASS, 74 ADJUSTED, 1 SOLID FALLBACK computed (Cream linen gold), plus 3 not offered (Cream linen's menu omits silver, rose gold and copper; a saved value reads its Antique gold, which is that SOLID FALLBACK). Copper is gated by the same rule as the other metals: 21 rows, 3 PASS and 18 ADJUSTED. ADJUSTED rows were eased by `gate` (a
stop under 3:1: Brown, Navy and Oxblood golds, Graphite & Neon Pink, Noir & Caramel) and/or `mean` (the shadow band nudged toward the
flat ink so the mean holds the flat ratio). Cream linen is SOLID FALLBACK for all three metals: its flat foil ink is already 2.3 at
p5 under the title (the study's own calibration read 1.54), so no gradient of it can clear 3:1.

| stock | metal | result | worst stop at p5 (bar 3.0) | flat ink at p5 | mean / flat ratio | swing | eased |
|---|---|---|---|---|---|---|---|
| `linen-brown` | gold | ADJUSTED | 3.01 | 3.56 | 5.16 / 4.62 | 2.11 | gate |
| `linen-brown` | silver | ADJUSTED | 4.83 | 6.93 | 8.99 / 8.98 | 2.06 | mean |
| `linen-brown` | rose gold | ADJUSTED | 5.80 | 6.91 | 8.96 / 8.96 | 1.44 | mean |
| `linen-brown` | copper | ADJUSTED | 3.76 | 5.01 | 6.53 / 6.49 | 1.84 | gate, mean |
| `linen-navy` | gold | ADJUSTED | 3.01 | 3.48 | 5.24 / 4.60 | 2.14 | gate |
| `linen-navy` | silver | ADJUSTED | 4.85 | 7.00 | 9.27 / 9.27 | 2.08 | mean |
| `linen-navy` | rose gold | ADJUSTED | 6.03 | 6.99 | 9.33 / 9.25 | 1.40 | mean |
| `linen-navy` | copper | ADJUSTED | 3.74 | 5.07 | 6.73 / 6.70 | 1.87 | gate, mean |
| `linen-cream` | gold | SOLID FALLBACK | n/a | 2.30 | n/a | n/a | n/a |
| `linen-cream` | silver | not offered (menu omits it; a saved value reads Antique gold, SOLID FALLBACK) | n/a | n/a | n/a | n/a | n/a |
| `linen-cream` | rose gold | not offered (menu omits it; a saved value reads Antique gold, SOLID FALLBACK) | n/a | n/a | n/a | n/a | n/a |
| `linen-cream` | copper | not offered (menu omits it; a saved value reads Antique gold, SOLID FALLBACK) | n/a | n/a | n/a | n/a | n/a |
| `pebble-oxblood` | gold | ADJUSTED | 3.01 | 3.91 | 5.37 / 4.80 | 2.52 | gate |
| `pebble-oxblood` | silver | ADJUSTED | 6.01 | 8.27 | 10.30 / 10.16 | 1.98 | mean |
| `pebble-oxblood` | rose gold | ADJUSTED | 7.09 | 8.25 | 10.18 / 10.14 | 1.40 | mean |
| `pebble-oxblood` | copper | ADJUSTED | 4.49 | 5.98 | 7.36 / 7.35 | 1.84 | mean |
| `pebble-navy` | gold | ADJUSTED | 3.04 | 3.57 | 5.23 / 4.60 | 2.17 | gate |
| `pebble-navy` | silver | ADJUSTED | 4.97 | 7.18 | 9.27 / 9.27 | 2.08 | mean |
| `pebble-navy` | rose gold | ADJUSTED | 6.18 | 7.17 | 9.33 / 9.25 | 1.40 | mean |
| `pebble-navy` | copper | ADJUSTED | 3.82 | 5.20 | 6.71 / 6.70 | 1.87 | gate, mean |
| `heavy-ivory` | gold | PASS | 3.21 | 4.39 | 4.72 / 4.60 | 1.81 | no |
| `heavy-ivory` | silver | ADJUSTED | 3.87 | 5.58 | 5.86 / 5.84 | 1.82 | mean |
| `heavy-ivory` | rose gold | PASS | 3.85 | 5.58 | 5.88 / 5.84 | 1.83 | no |
| `heavy-ivory` | copper | PASS | 3.79 | 5.39 | 5.72 / 5.65 | 1.81 | no |
| `linen-deep-forest-marigold` | gold | ADJUSTED | 4.32 | 5.97 | 6.88 / 6.84 | 1.99 | mean |
| `linen-deep-forest-marigold` | silver | ADJUSTED | 6.79 | 9.36 | 10.83 / 10.73 | 1.98 | mean |
| `linen-deep-forest-marigold` | rose gold | ADJUSTED | 7.95 | 9.34 | 10.72 / 10.71 | 1.42 | mean |
| `linen-deep-forest-marigold` | copper | ADJUSTED | 5.03 | 6.77 | 7.78 / 7.76 | 1.85 | mean |
| `linen-deep-plum-marigold` | gold | ADJUSTED | 4.14 | 5.80 | 6.60 / 6.60 | 2.01 | mean |
| `linen-deep-plum-marigold` | silver | ADJUSTED | 6.46 | 9.09 | 10.38 / 10.34 | 2.02 | mean |
| `linen-deep-plum-marigold` | rose gold | ADJUSTED | 7.73 | 9.08 | 10.37 / 10.33 | 1.42 | mean |
| `linen-deep-plum-marigold` | copper | ADJUSTED | 4.98 | 6.58 | 7.53 / 7.48 | 1.82 | mean |
| `linen-deep-navy-marigold` | gold | ADJUSTED | 3.56 | 5.05 | 6.20 / 6.18 | 2.04 | gate, mean |
| `linen-deep-navy-marigold` | silver | ADJUSTED | 5.63 | 7.92 | 9.77 / 9.69 | 2.02 | mean |
| `linen-deep-navy-marigold` | rose gold | ADJUSTED | 6.81 | 7.91 | 9.75 / 9.67 | 1.40 | mean |
| `linen-deep-navy-marigold` | copper | ADJUSTED | 4.31 | 5.73 | 7.04 / 7.01 | 1.83 | mean |
| `linen-wine-merlot-cashmere` | gold | ADJUSTED | 4.19 | 6.08 | 7.19 / 7.17 | 2.15 | mean |
| `linen-wine-merlot-cashmere` | silver | ADJUSTED | 5.99 | 8.32 | 9.90 / 9.81 | 2.00 | mean |
| `linen-wine-merlot-cashmere` | rose gold | ADJUSTED | 7.12 | 8.31 | 9.83 / 9.80 | 1.41 | mean |
| `linen-wine-merlot-cashmere` | copper | ADJUSTED | 4.49 | 6.02 | 7.14 / 7.10 | 1.85 | mean |
| `linen-deep-graphite-pink` | gold | ADJUSTED | 3.02 | 3.50 | 4.97 / 4.52 | 2.03 | gate |
| `linen-deep-graphite-pink` | silver | ADJUSTED | 4.96 | 6.92 | 9.04 / 8.95 | 2.01 | mean |
| `linen-deep-graphite-pink` | rose gold | ADJUSTED | 5.98 | 6.91 | 9.03 / 8.94 | 1.40 | mean |
| `linen-deep-graphite-pink` | copper | ADJUSTED | 3.76 | 5.01 | 6.50 / 6.48 | 1.84 | gate, mean |
| `linen-wine-cherry-blush` | gold | ADJUSTED | 4.83 | 6.19 | 7.42 / 7.35 | 1.74 | mean |
| `linen-wine-cherry-blush` | silver | ADJUSTED | 5.28 | 7.36 | 8.78 / 8.73 | 2.01 | mean |
| `linen-wine-cherry-blush` | rose gold | ADJUSTED | 6.28 | 7.35 | 8.77 / 8.72 | 1.41 | mean |
| `linen-wine-cherry-blush` | copper | ADJUSTED | 3.93 | 5.33 | 6.32 / 6.32 | 1.87 | gate, mean |
| `linen-wine-noir-caramel` | gold | ADJUSTED | 3.02 | 4.22 | 5.39 / 4.84 | 2.81 | gate |
| `linen-wine-noir-caramel` | silver | ADJUSTED | 6.95 | 9.69 | 11.21 / 11.10 | 2.00 | mean |
| `linen-wine-noir-caramel` | rose gold | ADJUSTED | 8.27 | 9.67 | 11.09 / 11.08 | 1.41 | mean |
| `linen-wine-noir-caramel` | copper | ADJUSTED | 5.31 | 7.01 | 8.08 / 8.03 | 1.82 | mean |
| `pebble-deep-forest-marigold` | gold | ADJUSTED | 4.20 | 5.80 | 6.88 / 6.84 | 1.99 | mean |
| `pebble-deep-forest-marigold` | silver | ADJUSTED | 6.60 | 9.10 | 10.83 / 10.73 | 1.98 | mean |
| `pebble-deep-forest-marigold` | rose gold | ADJUSTED | 7.73 | 9.08 | 10.72 / 10.71 | 1.42 | mean |
| `pebble-deep-forest-marigold` | copper | ADJUSTED | 4.89 | 6.58 | 7.78 / 7.76 | 1.85 | mean |
| `pebble-deep-plum-marigold` | gold | ADJUSTED | 4.01 | 5.50 | 6.65 / 6.60 | 1.97 | gate, mean |
| `pebble-deep-plum-marigold` | silver | ADJUSTED | 6.13 | 8.62 | 10.38 / 10.34 | 2.02 | mean |
| `pebble-deep-plum-marigold` | rose gold | ADJUSTED | 7.33 | 8.61 | 10.37 / 10.33 | 1.42 | mean |
| `pebble-deep-plum-marigold` | copper | ADJUSTED | 4.73 | 6.24 | 7.53 / 7.48 | 1.82 | mean |
| `pebble-deep-navy-marigold` | gold | ADJUSTED | 3.53 | 4.91 | 6.22 / 6.18 | 2.00 | gate, mean |
| `pebble-deep-navy-marigold` | silver | ADJUSTED | 5.47 | 7.69 | 9.77 / 9.69 | 2.02 | mean |
| `pebble-deep-navy-marigold` | rose gold | ADJUSTED | 6.61 | 7.68 | 9.75 / 9.67 | 1.40 | mean |
| `pebble-deep-navy-marigold` | copper | ADJUSTED | 4.18 | 5.56 | 7.04 / 7.01 | 1.83 | mean |
| `pebble-wine-merlot-cashmere` | gold | ADJUSTED | 3.99 | 5.79 | 7.19 / 7.17 | 2.15 | mean |
| `pebble-wine-merlot-cashmere` | silver | ADJUSTED | 5.70 | 7.92 | 9.90 / 9.81 | 2.00 | mean |
| `pebble-wine-merlot-cashmere` | rose gold | ADJUSTED | 6.78 | 7.91 | 9.83 / 9.80 | 1.41 | mean |
| `pebble-wine-merlot-cashmere` | copper | ADJUSTED | 4.28 | 5.73 | 7.14 / 7.10 | 1.85 | mean |
| `pebble-deep-graphite-pink` | gold | ADJUSTED | 3.01 | 3.39 | 5.02 / 4.52 | 1.97 | gate |
| `pebble-deep-graphite-pink` | silver | ADJUSTED | 4.80 | 6.71 | 9.04 / 8.95 | 2.01 | mean |
| `pebble-deep-graphite-pink` | rose gold | ADJUSTED | 5.79 | 6.70 | 9.03 / 8.94 | 1.40 | mean |
| `pebble-deep-graphite-pink` | copper | ADJUSTED | 3.60 | 4.85 | 6.50 / 6.48 | 1.86 | gate, mean |
| `pebble-wine-cherry-blush` | gold | ADJUSTED | 4.33 | 5.61 | 7.39 / 7.35 | 1.76 | gate, mean |
| `pebble-wine-cherry-blush` | silver | ADJUSTED | 4.78 | 6.67 | 8.78 / 8.73 | 2.01 | mean |
| `pebble-wine-cherry-blush` | rose gold | ADJUSTED | 5.69 | 6.66 | 8.77 / 8.72 | 1.41 | mean |
| `pebble-wine-cherry-blush` | copper | ADJUSTED | 3.56 | 4.82 | 6.32 / 6.32 | 1.87 | gate, mean |
| `pebble-wine-noir-caramel` | gold | ADJUSTED | 3.00 | 4.14 | 5.39 / 4.84 | 2.77 | gate |
| `pebble-wine-noir-caramel` | silver | ADJUSTED | 6.81 | 9.49 | 11.21 / 11.10 | 2.00 | mean |
| `pebble-wine-noir-caramel` | rose gold | ADJUSTED | 8.10 | 9.48 | 11.09 / 11.08 | 1.41 | mean |
| `pebble-wine-noir-caramel` | copper | ADJUSTED | 5.20 | 6.87 | 8.08 / 8.03 | 1.82 | mean |
| `heavy-wine-champagne-mocha` | gold | PASS | 3.39 | 4.70 | 4.93 / 4.91 | 1.72 | no |
| `heavy-wine-champagne-mocha` | silver | PASS | 3.20 | 4.39 | 4.66 / 4.59 | 1.71 | no |
| `heavy-wine-champagne-mocha` | rose gold | PASS | 3.25 | 4.39 | 4.69 / 4.60 | 1.70 | no |
| `heavy-wine-champagne-mocha` | copper | PASS | 3.26 | 4.40 | 4.66 / 4.60 | 1.69 | no |
| `heavy-clay-blush` | gold | PASS | 3.20 | 4.35 | 4.70 / 4.57 | 1.80 | no |
| `heavy-clay-blush` | silver | ADJUSTED | 4.06 | 5.78 | 6.16 / 6.07 | 1.80 | mean |
| `heavy-clay-blush` | rose gold | PASS | 3.97 | 5.78 | 6.10 / 6.07 | 1.84 | no |
| `heavy-clay-blush` | copper | PASS | 3.91 | 5.59 | 5.94 / 5.87 | 1.82 | no |

## Foils and metals: audit of every stock's Foil menu (owner, 12/11/2026)

Owner: "Make sure metallic and foil options are correct and added." Every stock (6 approved, 8 + 5 + 3 palette stocks = 22) was audited for every foil it can offer: its own foil, Silver (Pewter on a light stock), Rose gold and the new Copper, plus Off.

**Two measures per cell.** *Flat*: the label ink (the title, the labels, the links) against the flat ground, 4.5:1 or better (text), and the Yes button's words, the outline, the field edge and every stop of the rules' gradient 3:1 or better (`theStockMetals.test.js`, one test per stock and metal). *Textured*: the study tools (`stock-colors/tools/metals_audit.py`, the study's regions and measure unchanged) render each stock's textured ground at the card size and take the worst 5% (p5) of the WCAG ratio of the label ink against the ground within 2 px of the copy; the bar is 3.0 (the approved stocks measured by the same code reproduce the study's 3.33, 3.19, 1.54, 3.88, 3.53 and 4.30). Easing, where needed, is toward white (dark ground) or black (light ground) in 2% steps and is capped at 45% from the metal's own ink, because past that it is no longer that metal; a metal that cannot pass within the cap is left out of that stock's menu.

**Result.** 88 cells (22 stocks x gold, silver, rose, copper). Flat gates: all 88 pass. Textured p5 >= 3.0: 84 pass; 4 fail, all on Cream linen. ADJUSTED: none (nothing else needed easing). OMITTED: Silver, Rose gold and Copper on Cream linen (each needs 54 to 55% easing, to near-black `#24272C`, `#3A201A` and `#3F200F`, to reach p5 3.0). Cream linen keeps its own Antique gold, which is the approved stock and measures p5 **1.54 on the same bar (a known study calibration, not changed here)**, and Off.

| Metal | pass (flat and textured) | adjusted | omitted | fails and kept |
|---|---|---|---|---|
| own foil (gold slot) | 21 | 0 | 0 | 1 (Cream linen, 1.54, approved) |
| Silver / Pewter | 21 | 0 | 1 (Cream linen) | 0 |
| Rose gold | 21 | 0 | 1 (Cream linen) | 0 |
| Copper | 21 | 0 | 1 (Cream linen) | 0 |

Per cell: flat label ratio / textured p5 of the label ink. A stock's own foil is the palette's flat foil (the approved stocks' and palettes' values, unchanged).

| stock | own foil | Silver or Pewter | Rose gold | Copper |
|---|---|---|---|---|
| `linen-brown` | #C0912E 4.62 / 3.33 | #D0D5DD 8.98 / 6.48 | #ECCEC7 8.96 / 6.47 | #E8A878 6.49 / 4.69 |
| `linen-navy` | #BD8E2C 4.60 / 3.19 | #D0D5DD 9.27 / 6.43 | #ECCEC7 9.25 / 6.42 | #E8A878 6.70 / 4.65 |
| `linen-cream` | #6F4E19 4.63 / 1.54 FAIL | #4E555F 4.61 / 1.54 OMITTED | #7D4638 4.59 / 1.53 OMITTED | #84431F 4.59 / 1.53 OMITTED |
| `pebble-oxblood` | #B98A2A 4.80 / 3.88 | #D0D5DD 10.16 / 8.21 | #ECCEC7 10.14 / 8.19 | #E8A878 7.35 / 5.94 |
| `pebble-navy` | #BD8E2C 4.60 / 3.53 | #D0D5DD 9.27 / 7.12 | #ECCEC7 9.25 / 7.11 | #E8A878 6.70 / 5.15 |
| `heavy-ivory` | #855F1F 4.60 / 4.30 | #505761 5.84 / 5.46 | #804739 5.84 / 5.46 | #8A4620 5.65 / 5.28 |
| `linen-deep-forest-marigold` | #E09E25 6.84 / 5.55 | #D0D5DD 10.73 / 8.70 | #ECCEC7 10.71 / 8.69 | #E8A878 7.76 / 6.30 |
| `linen-deep-plum-marigold` | #E09E25 6.60 / 5.09 | #D0D5DD 10.34 / 7.98 | #ECCEC7 10.33 / 7.96 | #E8A878 7.48 / 5.77 |
| `linen-deep-navy-marigold` | #E09E25 6.18 / 4.66 | #D0D5DD 9.69 / 7.30 | #ECCEC7 9.67 / 7.29 | #E8A878 7.01 / 5.28 |
| `linen-wine-merlot-cashmere` | #A4B9CE 7.17 / 5.39 | #D0D5DD 9.81 / 7.37 | #ECCEC7 9.80 / 7.36 | #E8A878 7.10 / 5.33 |
| `linen-deep-graphite-pink` | #F860A3 4.52 / 3.28 | #D0D5DD 8.95 / 6.50 | #ECCEC7 8.94 / 6.49 | #E8A878 6.48 / 4.70 |
| `linen-wine-cherry-blush` | #E8B7C2 7.35 / 5.05 | #D0D5DD 8.73 / 6.00 | #ECCEC7 8.72 / 5.99 | #E8A878 6.32 / 4.34 |
| `linen-wine-noir-caramel` | #A9855F 4.84 / 4.02 | #D0D5DD 11.10 / 9.22 | #ECCEC7 11.08 / 9.20 | #E8A878 8.03 / 6.67 |
| `pebble-deep-forest-marigold` | #E09E25 6.84 / 5.77 | #D0D5DD 10.73 / 9.04 | #ECCEC7 10.71 / 9.02 | #E8A878 7.76 / 6.54 |
| `pebble-deep-plum-marigold` | #E09E25 6.60 / 5.35 | #D0D5DD 10.34 / 8.38 | #ECCEC7 10.33 / 8.37 | #E8A878 7.48 / 6.06 |
| `pebble-deep-navy-marigold` | #E09E25 6.18 / 4.87 | #D0D5DD 9.69 / 7.64 | #ECCEC7 9.67 / 7.62 | #E8A878 7.01 / 5.52 |
| `pebble-wine-merlot-cashmere` | #A4B9CE 7.17 / 5.66 | #D0D5DD 9.81 / 7.74 | #ECCEC7 9.80 / 7.73 | #E8A878 7.10 / 5.60 |
| `pebble-deep-graphite-pink` | #F860A3 4.52 / 3.44 | #D0D5DD 8.95 / 6.82 | #ECCEC7 8.94 / 6.81 | #E8A878 6.48 / 4.93 |
| `pebble-wine-cherry-blush` | #E8B7C2 7.35 / 5.41 | #D0D5DD 8.73 / 6.43 | #ECCEC7 8.72 / 6.41 | #E8A878 6.32 / 4.65 |
| `pebble-wine-noir-caramel` | #A9855F 4.84 / 4.14 | #D0D5DD 11.10 / 9.51 | #ECCEC7 11.08 / 9.49 | #E8A878 8.03 / 6.88 |
| `heavy-wine-champagne-mocha` | #5A4A3E 4.91 / 4.57 | #4B525B 4.59 / 4.27 | #784336 4.60 / 4.27 | #7F401D 4.60 / 4.27 |
| `heavy-clay-blush` | #9B573E 4.57 / 4.23 | #505761 6.07 / 5.63 | #804739 6.07 / 5.63 | #8A4620 5.87 / 5.44 |

**Names.** The first foil of a stock is named for what it is. The six approved stocks keep Gold (brown, navy, oxblood) and Antique gold (cream, ivory): their inks are golds. A palette stock names its foil by the palette's own color word: Marigold (Deep Forest, Plum and Navy & Marigold), Cashmere (Merlot & Cashmere), Neon pink (Graphite & Neon Pink), Blush (Cherry & Blush), Caramel (Noir & Caramel), Mocha (Champagne & Mocha) and Clay (Clay & Blush). None is labeled Gold or Antique gold now, and a pink foil is never Gold. The others keep their names: Silver (Pewter on a light stock), Rose gold, Copper, Off. Every name is 12 characters or fewer (`Antique gold` is the longest) and is held to one line by the picker's chips and menu rows.

**Copper** is new (the study's finish12 metal, as a flat ink: the page cannot draw its mirror). Saved as `<key>:copper`, parsed like `:silver` and `:rose`. Dark stocks wear a lit copper `#E8A878`, light stocks a deep copper (`#8A4620`, `#7F401D` on Champagne's ground); the Yes button, outlines, field edge and rules gradient come from the same generic fit as the other metals. Copper clears every gate on 21 of the 22 stocks (textured p5 4.34 to 6.88 on dark grounds, 4.27 to 5.44 on light; the lowest, 4.34, is Cherry & Blush linen). It is not offered on Cream linen. It is not offered on the three papers (Plum suede, Taupe suede, Ivory paper), whose menus are unchanged, and `plum-suede:copper` still reads as the unknown value it was.

**A saved value that a stock no longer offers never breaks.** `linen-cream:silver`, `:rose` and `:copper` parse to Cream linen with its own Antique gold (foil still on) and render, label and email-picture exactly as `linen-cream` does; `formatPaper` never writes a metal a stock does not offer, so switching stocks in the picker carries a metal only where the new stock has it. The golden parse table is unchanged and passes.

**Email and print.** Each offered metal draws one flat foil ink in the email's picture and in print (no gradient), the same ink the title wears on the page, at 4.5:1 or better on the ground. A test per stock and metal holds this (`theStockMetals.test.js`).

**Not built, and why: the study's finishes.** finish12 to finish17 rendered the foil as lit metal in four ways: mirror (a per-pixel specular ramp, gold and copper), matte, leaf (cream stocks) and a raised or stamped zone around the letters. None is in the app. The page's foil is one flat ink on the title and labels and a CSS gradient on the thin rules; the page does not draw per-pixel lit metal (see "Left out" above). Owner rulings stand: mirror gold dark stocks only, leaf gold cream stocks only, Embossed means no relief on the letters. Adding a mirror or leaf finish would take, per metal: a pre-rendered foil texture per ground (or a canvas or SVG layer the size of the title), clipped to the letters with `background-clip:text` (which the owner's 12/1 rule forbids on copy) or drawn as an image of the title, a Finish menu entry per stock, a flat fallback for the email and print, and a per-stock contrast measure on the lit highlights and shadows. That is a design and engineering round of its own, so it is not part of this audit.
