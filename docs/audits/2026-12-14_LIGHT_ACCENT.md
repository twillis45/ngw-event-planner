# Light theme: what the 12/11 "one blue" change did to the lights, and where the amber sits (measured)

Date: 12/14/2026. Independent measurement, read-only on product code (`hostv2/src`, `src` untouched). Base: `origin/neu-preview` at `0f7849681`.
Branch: `neu-light-accent-measure`. Everything below was computed from computed styles and painted pixels in a real Chromium, light and dark, at 1440x900 and 390x844 (4x device scale for the crops).

Owner's report, corrected 12/14: in LIGHT, the light along the bottom of panel buttons (the lit lip) and the light on the nav bar selection look "a little desaturated from where they started", and "the first I'm noticing is the amber." This is not about the focus halo (S2 is a separate open item; one line on it is at the end).

## Short answers

1. **The lit lip is measurably paler and lower in contrast than with the original accent, but most of its pallor is the 40% alpha, not the token.** Today's lip over a light key face paints `#A8CCF3` (OKLCH L 0.832, C 0.067), 1.36:1 against the face. With `#2F86E8` at the same 40% it would paint `#9CC0EA` (L 0.797, C 0.071), 1.52:1. The token change costs the lip 0.035 of lightness, +0.004 of chroma (the chroma barely moves), and 0.16 of contrast ratio (1.13x). Chroma stays about 0.07 either way, against 0.159 for the solid accent, because a 40% wash over a near-white face is a pastel whichever blue it is. In dark the same lip paints `#31547C` (L 0.439, C 0.077) at 2.10:1, so light's lip is 1.5x lower in contrast than dark's, and that gap is the larger one.
2. **Solid lights (the LED dots, the light strip on the Next step CTA, the flights row ring) are the elements the token change moved most.** `#4DA3FF` vs `#2F86E8` on the light page: L 0.705 vs 0.619 (0.086 lighter), C 0.159 vs 0.169, contrast against the page 2.16 vs 3.03 (1.40x). That is a visible loss of depth, not of chroma: chroma is within 0.01. "Desaturated" is the word the owner used; the numbers say lighter and lower contrast, with chroma nearly unchanged.
3. **The nav (rail) selection does NOT consume the changed token.** Its 3px bar is `--neu-c-focus` (`neu-vp-shell.css`, `.srail-place.on::before` and the tile's `.srail-row.on::before`), which is `#1762B7` in light (L 0.501, C 0.152, 4.97:1 on the rail). I overrode the whole accent family and the bar did not change. It changes only when `--neu-c-focus` is set (that is the origF column). The 12/11 commit did not touch `focus` (it changed only `accent` and `accentRgb` in the light block). The bar was added on 12/14 (`a77f6c5ad`) already on `--neu-c-focus`, and `7130a4a0c` (same day) removed the first version's tint (`--neu-c-accent-30`, which did use the accent) and its tile ring. So the one accent-token consumer on the rail was the tint, and it is gone. The rail's selected row now has a deep blue bar on a neutral carved well. If it reads as desaturated, the 12/11 token change is not the cause; the removed tint and the neutral fill are the candidates. I did not test that perception.
4. **The amber is not measurably the most salient light on any screen by area-weighted score, but I cannot rule out that it is what the eye lands on first.** The metric below does not capture warm-on-cool hue contrast. What the numbers do show: light's amber dot is built differently from dark's. Light is a saturated `#F0A12E` (L 0.769, C 0.152) with a 1px `#B06400` ring (3.69:1 on the page) and a lens highlight, which reads as a lit bead. Dark is a flat `#E3A54A` (L 0.764, C 0.129) with a soft halo and no ring. See the crops I read.
5. **Doctrine check.** Amber is used only as a status signal in every place I found (no decoration), and there is no amber text in light. Dark has amber words on Next step ("other steps wait on this", "0 of 3 confirmed guests", `#E3A54A`), which is the case the "amber is never words" rule is about; I report it, I did not judge it.

## Method, and what the override is

`e2e/zzLightAccent.spec.mjs` (copy in `scripts/`). Seeded a made-up couples trip (BWI to Cancún, flights kept, 6 guests, a small budget, pass required). For each screen it froze animations, recorded every visible element's computed `background-color`, border colors, `outline-color`, `box-shadow`, `color`, `fill`, `stroke`, plus `::before` and `::after`, then applied three states on the document element:

- **NOW**: today's tokens.
- **ORIG**: the accent family at the pre-12/11 value: `--neu-c-accent` `#2F86E8`, `--neu-c-accent-40/-80/-30/-70` as `rgba(47,134,232,a)`, and `--neu-status-now` `#2F86E8` (theme.js sets the status "now" color from the accent, and the key lip `--neu-lip-now` reads it; without this one the status lips would not move).
- **ORIG+F**: ORIG plus `--neu-c-focus` and `--neu-c-focus-ring` `#2F86E8`.

The theme sets its tokens as inline styles on the document element; the first spec version removed them to "reset" and measured a broken NOW (rail bar transparent). That was caught (transparent bar), the spec now restores the remembered inline values. All numbers here are from the corrected run.

## Consumers of the accent, light (what changed under ORIG)

| Component | What draws with the accent | Layer and alpha | Where seen |
|---|---|---|---|
| Panel button "Open" in the Your plan detail panel (`.neu-af-cta.neu-dp-key`), the decision cards (`.decopt.pick`), "Back to your next step" (`.neu-handoff-go`) | the lit lip and the glow under it | inset 0 -2px at 40%; outer glow 22px blur, -12 spread, y 11, at 30% | Your plan, Money, Bookings at 1440; Money at 390 |
| Next step primary CTA (`.cta.decopt-go`) | lip, glow, a 7px dot (`::before`), and a 317x5 solid light strip (`::after`) | lip inset 2px at 80%; glow 16px blur at 70%; dot and strip solid | Next step at 1440 and 390 |
| LED dots | `i.neu-light.is-now` (9px), `i.neu-led` (7px), `span.neu-fl-dot.is-on` (8px) | solid | Next step, Your plan, Money, Bookings |
| Your plan keys (`.yp-row`) | the status "now" lip (via `--neu-status-now`) | inset lip, `--neu-lip-mix` 90% | Your plan at 390 painted `#5CAAFE` now, `#4190E9` original |
| Flights row (`.neu-fl-card.neu-fl-row`) | a 1px solid ring | solid | Bookings |
| Focus rings and every `:focus-within` / `:focus-visible` outline | `outline-color` (12/11 commit: `--neu-c-focus-ring` is `--neu-c-accent`) | solid, only when focused | everywhere (appears as `outlineColor` diffs on ancestors) |
| **Rail selected row and tile** | **nothing** (bar is `--neu-c-focus`) | n/a | changed only in ORIG+F: `::before` background `#1762B7` to `#2F86E8` |
| Chips and links | nothing changed under ORIG; link text uses `--neu-c-accent-ink` (`#1762B7`) | n/a | Bookings ("Remove", "Type another total") |

Not reached: the Ask sheet, the Pass sheet's non-purchase buttons, and the invite sheet. Their Your plan rows are folded away on this trip and the taps timed out (see "Not verified"). The panel-button measurements above come from the Your plan detail panel, the decision cards and the Money hand-off key, which use the same `--neu-lit` lip as the sheet keys (`--neu-lit` and `--neu-lit-hi` in `neu.css` lines 222 to 226 and 1076).

## Before and after, light (same alpha, same ground, computed; ground is the key face or page `#E6E9ED`)

| Light | alpha | now (composited) | now L / C | now contrast | original (composited) | orig L / C | orig contrast | dL | dC |
|---|---|---|---|---|---|---|---|---|---|
| Panel button lip (`.neu-dp-key`, `.decopt.pick`, `.neu-handoff-go`) | .40 | `#A9CDF4` | 0.835 / 0.067 | 1.36 | `#9DC1EB` | 0.800 / 0.071 | 1.53 | -0.035 | +0.004 |
| Panel button glow under the key | .30 | `#B8D4F2` | 0.859 / 0.052 | 1.25 | `#AFCBEB` | 0.833 / 0.055 | 1.37 | -0.026 | +0.003 |
| Next step CTA lip | .80 | `#6CB1FB` | 0.745 / 0.129 | 1.85 | `#549AE9` | 0.675 / 0.138 | 2.41 | -0.070 | +0.009 |
| Next step CTA glow | .70 | `#7BB8FA` | 0.767 / 0.114 | 1.71 | `#66A4EA` | 0.705 / 0.121 | 2.15 | -0.062 | +0.007 |
| LED dot, CTA dot and strip, flights ring (solid) | 1.0 | `#4DA3FF` | 0.705 / 0.159 | 2.16 | `#2F86E8` | 0.619 / 0.169 | 3.03 | -0.086 | +0.010 |

Painted-pixel confirmation (4x screenshot, sampled at the lip row): decision card lip `#A6CAF2` (L 0.827) now vs `#9ABFE9` (L 0.793) original, 1.36 vs 1.52 against the face; Next step CTA at 390 `#68AFFC` (L 0.740, C 0.133) vs `#4F97E9` (L 0.667, C 0.142), 1.87 vs 2.46; a Your plan key at 390 `#5CAAFE` (L 0.725, C 0.145) vs `#4190E9` (L 0.647, C 0.154), 2.00 vs 2.70; the Next step LED against its own halo 1.80 vs 2.38. Painted values match the arithmetic to within a step, so the composite, not the nominal token, is what the owner sees.

Filled-button label question: none of the accent consumers is a filled accent button in the screens reached. The accent is the lip and the lights, and the labels are ink (`#16181C`) on the key face. The one filled accent pill, `neu-pop.css` line 61 (`background: var(--neu-c-accent); color: var(--neu-c-on-accent)`), was not on any screen I reached, and light has no `onAccent` token (the light block has none; `--neu-c-on-accent` would be unset in light, so that pill needs checking before anyone relies on it). Not verified on screen.

Dark: no accent change was applied or needed. The 12/11 diff touches only the light block of `neuTokens.json` (`accent` `#2F86E8` to `#4DA3FF`, `accentRgb` `47,134,232` to `77,163,255`) plus 7 lines of `neu.css`. Dark was recorded NOW only; its lip is `#31547C` (L 0.439, C 0.077, 2.10:1 on the dark face) and its LED `#4DA3FF` at 6.21:1 on the dark page, which is the look the owner chose to match. Applying the light override to a dark page would change it (the dark consumers read the same variable names), so the override must stay light-only; the spec never applies it to dark.

## Amber, light vs dark

Every amber layer found, with what it is. All are STATUS (a needs-you or late signal); I found no decorative amber and no amber text in light.

| Element | What it is | Size | Glow (blur / spread) | Light fill / ring | Contrast on page, fill / ring | Dark fill | Dark contrast on page |
|---|---|---|---|---|---|---|---|
| `span.pill-note::before` (every screen, with the "late" pill) | status dot (the crop shows a ring and highlight; those layers are low-chroma and fell under my amber hue filter, so only the fill is in the numbers) | 7x7 | not captured | `#F0A12E` L 0.769 C 0.152 | 1.75 | `#E3A54A` L 0.764 C 0.129 | 7.57 |
| `span.of::before` (Next step) | status dot | 7x7 | 6 / 1 at 55% `#F8D076`; 0 / 1 ring `#B06400` | fill `#F0A12E`; ring `#B06400` L 0.577 C 0.133 | 1.75 / 3.69 | `#E3A54A` (ring same color, invisible) | 7.57 |
| `button.ef-row::before` ("Then, in order" row, Next step 1440) | status dot | 7x7 | 7 / 1 at 75% `#F8D076` | same, glow composites to `#F2D592` | 1.64; glow 1.10 | glow `#BCA576` | 7.07 |
| `button.pill.p-warn` | 30% amber wash behind ink words | 279x44 | none | wash `#EBE2C9` L 0.913 C 0.034 | 1.06 | `#5E5645` | 2.23 |

Amber elements per screen (light, elements / painted layers): Next step 5 / 9 at 1440 and 3 / 5 at 390; Your plan 2 / 2; Money 2 / 2; Bookings 2 / 2 (1440). On Your plan, Money and Bookings the two are the wash pill and one dot. Dark: Next step 1440 has 14 amber layers (the same set plus two amber text runs).

### Amber vs the blue lights, same numbers, per screen (light)

Score = OKLCH chroma x WCAG contrast against the ground x painted area in px squared (a glow's area is its ring, a lip's is its width x thickness). The 279x44 amber wash is 98% of the amber area and has 1.06:1 contrast, so I list scores with and without it.

| Screen | Amber layers, sum (incl. wash) | Amber, dots and rings only | Blue sum | Strongest blue light | Strongest amber light |
|---|---|---|---|---|---|
| Next step (1440) | 565 | 121 | 921 (643 without the translucent washes) | CTA strip `::after` 317x5, `#4DA3FF`, 2.16:1, score 542 | ringed dot, ring dE 0.382 vs ground |
| Your plan (1440) | 458 | 13 | 144 (122) | rail bar `#1762B7` 3x30, 4.97:1, score 68 | same dot |
| Money (1440) | 458 | 13 | 118 (96) | rail bar, score 68 | same dot |
| Bookings (1440) | 458 | 13 | 499 (476) | flights row ring `#4DA3FF` 516x105, 2.16:1 | same dot |

Reading: with the wash included amber outscores blue on Your plan and Money at 1440, but that is area on a barely visible fill (dE 0.045 from the ground). Dots and rings only (13 to 121), amber is 4x to 10x smaller than blue (96 to 643) on every screen at 1440; at 390 the same holds (Next step 55 vs 489, Money 13 vs 509, Your plan 13 vs 38). Per light, the highest dE against its ground is the rail bar (0.456), then the amber ring (0.382), then the solid blue LED (0.274), then the amber fill (0.228). The metric ignores that amber is the only warm hue on a cool gray page, and that the dot is a lit bead (ring, highlight, glow), so it can read hotter than the numbers say. I cannot show from computed values that it is the first thing the eye lands on. The crops are the evidence that it looks different from dark's.

## Candidate treatments, light, constant hue. Not chosen.

Hue held at the accent's OKLCH hue 252.4 (blue) and the amber's 70.8. Contrast of the painted light against page `#E6E9ED`, well `#DFE2E7`, key face `#E5E7EB`, rail `#E6E9ED`.

Lip (the 2px bottom light):

| Candidate | Composited on face | L / C | page | well | face | rail |
|---|---|---|---|---|---|---|
| now: `#4DA3FF` at .4 | `#A8CCF3` | 0.832 / 0.067 | 1.36 | 1.33 | 1.35 | 1.36 |
| original `#2F86E8` at .4 | `#9CC0EA` | 0.797 / 0.071 | 1.53 | 1.50 | 1.52 | 1.53 |
| L1: today's accent at .8 (the existing `--neu-c-accent-80` step) | `#6BB1FB` | 0.744 / 0.129 | 1.85 | 1.76 | 1.83 | 1.85 |
| L2: constant hue, L 0.62, C 0.169, at .6 (original lightness) | `#72AEE9` | 0.733 / 0.107 | 1.92 | 1.85 | 1.90 | 1.92 |
| L3: constant hue, L 0.55, C 0.15, solid | `#1E73C6` | 0.550 / 0.150 | 4.00 | 3.75 | 3.94 | 4.00 |

Amber dot (7px):

| Candidate | Painted | L / C | page | well | face | rail |
|---|---|---|---|---|---|---|
| now: fill `#F0A12E` | `#F0A12E` | 0.769 / 0.152 | 1.75 | 1.64 | 1.72 | 1.75 |
| now: ring `#B06400` | `#B06400` | 0.577 / 0.133 | 3.69 | 3.46 | 3.63 | 3.69 |
| A1: ring only, no fill, no glow | `#B06400` | 0.577 / 0.133 | 3.69 | 3.46 | 3.63 | 3.69 |
| A2: lower chroma, L 0.769, C 0.10 | `#DCA96B` | 0.769 / 0.100 | 1.73 | 1.63 | 1.71 | 1.73 |
| A3: lower chroma and deeper, L 0.70, C 0.12 | `#CD9041` | 0.700 / 0.120 | 2.24 | 2.10 | 2.20 | 2.24 |

What each option costs, in numbers only: restoring `#2F86E8` recovers 0.035 of lip lightness and 0.16 of lip contrast but also makes light's blue differ from dark's (the 12/11 ruling, "light theme blue same as dark", is the owner's own and this doc does not call it wrong). L1 and L2 move the lip contrast to about 1.85 to 1.92 without leaving the accent family; L3 is a different kind of light (a solid dark line, 4.00:1) rather than a glow. Any amber change must keep the ring if the 3:1 non-text floor is wanted: the fill alone is 1.75:1 (the existing ring is what carries the 3:1).

## Screenshots (in `hostv2/review-artifacts/light-accent/compare/`; left | right)

`ab_light_*`: left = NOW (`#4DA3FF`), right = ORIG (`#2F86E8`), light. `theme_*`: left = dark NOW, right = light NOW. Crops are 4x. **I opened and looked at these nine:** `ab_light_1440_next_blue2` (decision card lip), `ab_light_1440_next_railRow` (rail selected row: the bar is the same deep blue in both, confirming it does not consume the accent), `ab_light_1440_next_led` (the LED, visibly lighter now), `ab_light_1440_plan_planKey` (a Date tile with no lip), `ab_light_1440_plan_blue1` (the Open panel button: pale pastel lip vs the original, and the LED), `theme_1440_plan_blue1` (the same Open key, dark vs light: dark's lip is a mid-blue line, light's a faint pastel line), `theme_1440_next_amber1` (the "late" amber bead, dark flat dot vs light ringed lit bead), `theme_1440_next_amber2` (an amber dot and the dark-only amber words), `theme_1440_money_amber0` (the crop landed on the date pills, not an amber light; discarded). **Not opened (measured, not seen):** every other file in `compare/` and `crops/`.

## Not verified

- A real display. Everything is Chromium's rendering of computed styles.
- The Ask sheet, the Pass sheet's non-purchase buttons and the invite sheet: not reached in the run this doc is built from (their Your plan rows were folded or absent for this trip and the taps timed out at 10 seconds). A retry with a DOM-click fallback was queued behind the shared Playwright lock and had not run when this was written; those three sheets remain unmeasured. The panel-button lip is shared (`--neu-lit`), so the lip numbers should carry, but I have not measured those sheets.
- Bookings at 390 was not reached in this run (Money, Next step and Your plan at 390 were).
- The pre-12/11 build itself. The override reproduces the old accent on today's code, not the whole old build (other 12/11 to 12/14 changes, such as the rim and key face, remain).
- The perception in item 3 (what changed on the rail on 12/14). I measured tokens, not eyes.
- Other themes; the amber's "first thing the eye lands on" (the salience metric has no hue term); any pill using `--neu-c-on-accent` in light.
- Amber and blue layers that are low-chroma (the dot's dark ring and lens highlight, the dark lips) fall below the hue filter (OKLCH chroma 0.08 / 0.09), so the inventory undercounts them.
- The score weights are mine (chroma x contrast x area); another weighting could reorder them.

## Related, one line

The 12/11 commit also moved every focus ring to the accent (`--neu-c-focus-ring: var(--neu-c-accent)`), which is the open S2 finding (light-theme halo below 3:1); it is a separate item and is not analyzed here.

## Files

`hostv2/review-artifacts/light-accent/scripts/`: `zzLightAccent.spec.mjs` (reference copy; runs from `hostv2/e2e/`), `laColor.mjs`, `laAnalyze.mjs` (tables), `laCompose.mjs` (side-by-sides), `laCandidates.mjs`. `data/` holds the per-screen JSON. `compare/` holds the composites.
