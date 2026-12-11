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
The picker's Stock group is grouped Linen, Leather, Paper (fourteen entries and Plain paper).
