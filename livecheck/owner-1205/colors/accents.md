# Accent colors, light vs dark: live hostv2 at 1194x834

- URL: https://events.noguessworksystems.com/hostv2/ (`?noanalytics=1&elegant=1`), signed out, seeded local plan `E2E_TEST_ Mom's 80th` (colors/plan-colors.json)
- Live build (`meta[name="ngw-build"]`): **813ee83659be112b550bfabf0e9b275486499095 2026-12-05T20:37:59Z** (the same build in both runs)
- Viewport 1194x834. Theme set with localStorage `ngw-theme` plus colorScheme. `:root[data-theme]` = light / dark
- Screens probed: Next step (home), Guests, Vendors, Budget, Tasks, Food, Venue. The swatch PNGs stack the Next step, Guests and Vendors screens.
- Method: every value comes from `getComputedStyle` on a live element, and token values come from `:root`. **Ground** = the element's own and its ancestors' background-colors, alpha-composited up to the first opaque one. The faint radial "canvas glow" (background-image on `div.app`) is not composited in. Spot pixel samples from the screenshots matched the flat grounds. Contrast = WCAG 2.x. HSL is for the resolved (composited) color. OKLCH (L, C, h) is in accents.json as a perceptual cross-check.
- Safety: 0 sends. The only non-GET requests were Sentry POSTs, and they were aborted. Nothing was signed in, shared or copied.

## Per-element table

| role | where (selector · example text) | LIGHT hex | ground | contrast | HSL | DARK hex | ground | contrast | HSL | Δhue | Δsat (L−D) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ok / success text | `span.yp-st.is-done (Your plan list)` · "Done" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| ok text in ok-tint chip | `button.vc-pill.good (vendor card)` · "Locked in" | #24603D | #EDF1EC | 6.55 | 145°, 45%, 26% | #77C198 | #212928 | 6.98 | 147°, 37%, 61% | 2 | +8 |
| ok-tint chip fill | `button.vc-pill.good background` · "Locked in" | #EDF1EC (#24603D @ α0.08) | #FFFEFB | 1.13 | 102°, 17%, 94% | #212928 (#4FAE7A @ α0.07) | #1E1F22 | 1.11 | 173°, 10%, 15% | 71 | +7 |
| ok fill (RSVP yes bar / dot) | `.hbar[data-headcount] > i.yes` · "" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| ok fill (money spent bar) | `.hbar.partbar > i.spent` · "" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| progress bar: done segment (--seg-done) | `span.eprog-seg.is-done` · "" | #1F8A4C | #F1EEE8 | 3.78 | 145°, 63%, 33% | #4FD08A | #141518 | 9.32 | 147°, 58%, 56% | 2 | +5 |
| progress bar: open segment (--seg-open) | `span.eprog-seg` · "" | #C0BCB5 (#4C463E @ α0.30) | #F1EEE8 | 1.64 | 38°, 8%, 73% | #4F5054 (#BDBFC2 @ α0.35) | #141518 | 2.28 | 221°, 3%, 32% | 177 | +5 |
| warn text in warn chip | `span.vc-chip.warn (vendor card)` · "Final inventory list overdue" | #482B05 | #F2D894 | 9.26 | 34°, 87%, 15% | #ECA13F | #332C25 | 6.38 | 34°, 82%, 59% | 0 | +5 |
| warn chip fill (--warn-tint) | `span.vc-chip.warn background` · "Final inventory list overdue" | #F2D894 | #FFFEFB | 1.39 | 43°, 78%, 76% | #332C25 (#ECA13F @ α0.10) | #1E1F22 | 1.20 | 31°, 16%, 17% | 12 | +62 |
| warn late tag (Next step) | `.card-top > span.of` · "9 days late" | #482B05 | #F2D894 | 9.26 | 34°, 87%, 15% | #ECA13F | #141518 | 8.46 | 34°, 82%, 59% | 0 | +5 |
| warn fill (RSVP no bar) | `.hbar[data-headcount] > i.no` · "" | #482B05 | #FFFEFB | 12.83 | 34°, 87%, 15% | #ECA13F | #1E1F22 | 7.64 | 34°, 82%, 59% | 0 | +5 |
| steel-soft text (badge "our pick") | `span.decopt-badge` · "our pick" | #2F4251 | #FFFEFB | 10.31 | 206°, 27%, 25% | #B1C2CB | #1E1F22 | 8.98 | 201°, 20%, 75% | 5 | +7 |
| link (a, steel-soft) | `aside.gk-gdetail .seg.reach > a` · "Email" | #2F4251 | #FFFEFB | 10.31 | 206°, 27%, 25% | #B1C2CB | #1E1F22 | 8.98 | 201°, 20%, 75% | 5 | +7 |
| back link (steel-soft) | `.navbar > button.backbtn` · "Your plan" | #2F4251 | #F1EEE8 | 8.98 | 206°, 27%, 25% | #B1C2CB | #141518 | 9.95 | 201°, 20%, 75% | 5 | +7 |
| steel-soft text on steel-tint chip | `button.vc-pill (status picker, selected)` · "Locked in" | #2F4251 | #EDEFEE | 8.99 | 206°, 27%, 25% | #B1C2CB | #252A2F | 7.85 | 201°, 20%, 75% | 5 | +7 |
| steel-tint selected row fill | `button.srail-row.on (side rail)` · "Guests & invite Open" | #EDEFEE (#4C6675 @ α0.10) | #FFFEFB | 1.15 | 138°, 5%, 93% | #252A2F (#4C6675 @ α0.16) | #1E1F22 | 1.14 | 210°, 12%, 17% | 72 | -7 |
| steel border (picked option) ¹ | `button.decopt.pick border` · "Casual / no theme our pick N" | #4C6675 | #F1EEE8 | 5.23 | 202°, 21%, 38% | #4C6675 | #141518 | 3.01 | 202°, 21%, 38% | 0 | +0 |
| neutral chip text (vendor "who") | `.vd-group[data-vgroup=who] > button.chip` · "not a paid vendor — friend o" | #2F4251 | #F1EEE8 | 8.98 | 206°, 27%, 25% | #BBCCDD | #1E1F22 | 10.04 | 210°, 33%, 80% | 4 | -6 |
| CTA label on gradient | `button.cta.decopt-go` · "Go with casual" | #EEF0F4 | gradient #57707E→#4E6877→#44606F | 4.57 | 220°, 21%, 95% | #EEF0F4 | gradient #57707E→#4E6877→#44606F | 4.57 | 220°, 21%, 95% | 0 | +0 |
| CTA fill vs page | `button.cta.decopt-go background` · "Go with casual" | #4E6877 (mid stop) | #F1EEE8 | 4.51 | 202°, 21%, 39% | #4E6877 (mid stop) | #141518 | 2.74 | 202°, 21%, 39% | 0 | +0 |

¹ This is `border-top-color` only. The double ring you see around the picked option is drawn by outline/box-shadow, which was not measured.
Δhue = circular |light − dark| in HSL degrees. Δsat = light S − dark S (HSL percentage points).

## Root tokens (`:root` computed values; "on --bg" = contrast against that theme's --bg: light #F1EEE8, dark #141518)

| token (:root) | light | HSL | on --bg | dark | HSL | on --bg | Δhue | Δsat (L−D) |
|---|---|---|---|---|---|---|---|---|
| `--ok` | #24603D | 145°, 45%, 26% | 6.44 | #77c198 | 147°, 37%, 61% | 8.58 | 2 | +8 |
| `--seg-done` | #1F8A4C | 145°, 63%, 33% | 3.78 | #4FD08A | 147°, 58%, 56% | 9.32 | 2 | +5 |
| `--warn` | #482B05 | 34°, 87%, 15% | 11.17 | #ECA13F | 34°, 82%, 59% | 8.46 | 0 | +5 |
| `--warn-tint` | #F2D894 | | | rgba(236,161,63,0.1) | | | | |
| `--honey` | #F2D894 | 43°, 78%, 76% | 1.21 | #F2D894 | 43°, 78%, 76% | 13.06 | 0 | +0 |
| `--danger` | #9B2A22 | 4°, 64%, 37% | 6.60 | #f59891 | 4°, 83%, 76% | 8.51 | 0 | -19 |
| `--steel` | #4c6675 | 202°, 21%, 38% | 5.23 | #4c6675 | 202°, 21%, 38% | 3.01 | 0 | +0 |
| `--steel-soft` | #2F4251 | 206°, 27%, 25% | 8.98 | #b1c2cb | 201°, 20%, 75% | 9.95 | 5 | +7 |
| `--progress` | #5E4E78 | 263°, 21%, 39% | 6.39 | #c0b1d5 | 265°, 30%, 76% | 9.12 | 2 | -9 |
| `--on-steel` | #eef0f4 | 220°, 21%, 95% | 1.01 | #eef0f4 | 220°, 21%, 95% | 16.00 | 0 | +0 |


OKLCH (L, C, h), light then dark:
- `--ok`: [44.0, 0.085, 155] vs [75.1, 0.096, 159]
- `--seg-done`: [56.0, 0.134, 153] vs [76.9, 0.152, 156]
- `--warn`: [31.8, 0.065, 68] vs [76.6, 0.141, 70]
- `--honey`: [88.8, 0.091, 89] vs [88.8, 0.091, 89]
- `--danger`: [46.2, 0.15, 28] vs [77.3, 0.113, 25]
- `--steel`: [49.5, 0.039, 234] vs [49.5, 0.039, 234]
- `--steel-soft`: [36.9, 0.035, 243] vs [80.4, 0.023, 231]
- `--progress`: [45.7, 0.069, 301] vs [78.5, 0.053, 304]
- `--on-steel`: [95.5, 0.006, 265] vs [95.5, 0.006, 265]

## Not found on screen (not measured)
- **"now" segment** (current step in the segmented progress bar). At 1194x834 the bar (`.eprog-seg`) has only done and open segments. The source's now-segment classes (`.pp-seg.is-now` uses `--ink`; `.tt-part.is-now > i` uses `--steel-soft`) render only on phone and tall/portrait iPad. A supplementary run at 834x1194 (light) showed the ribbon with only done/open parts for this plan, so there was no now segment (shot-light-834x1194-nowseg.png). The closest landscape analog is the "this one first" label, which is plain muted text.
- **`--progress`** (the lavender in-progress tier): no element on the probed screens was painted with it. Token values are in the table above.
- **`--danger` / `--danger-text`**: none painted on the probed screens. Token values are in the table above.
- Warn pills in the "What's counted" panel (`button.pill.p-warn`) exist in the DOM but sit in a collapsed panel (not painted), so they are left out of the table.

## Observations (factual; judgments are labeled)
1. **Green hue and saturation match. Lightness and chroma differ.** `--ok` is #24603D (HSL 145°, 45%, 26%) in light and #77C198 (147°, 37%, 61%) in dark: Δhue 2°, and light is 8 points *more* HSL-saturated. The large gap is lightness (26% vs 61%). Perceptual chroma (OKLCH C) is 0.085 light vs 0.096 dark. *Judgment:* the numbers don't support a hue mismatch. The light text green is a much darker shade of the same hue.
2. **Each theme shows two different greens.** The progress-bar green `--seg-done` is a separate token from `--ok`. Light: #1F8A4C (145°, 63%, 33%; OKLCH C 0.134) next to `--ok` #24603D (C 0.085). Dark: #4FD08A (147°, 58%, 56%; C 0.152) next to #77C198 (C 0.096). On the same Next-step screen, the light "Done" text green and the light progress-bar green differ by 18 HSL saturation points and 12 OKLCH L.
3. **Translucent tints turn hue on the warm light ground.** The light ok-tint chip (`#24603D @ α0.08` over #FFFEFB) composites to #EDF1EC, hue **102°** (yellow-green) at S 17%. Dark composites to hue 173°: Δhue 71°. The light steel-tint selected row (`#4C6675 @ α0.10`) composites to #EDEFEE at **S 5%**, hue 138°, so it is effectively a neutral grey. Dark gives #252A2F (210°, 12%): Δhue 72°. The light open progress segment composites to warm grey #C0BCB5 (38°, 8%) and the dark one to cool grey #4F5054 (221°, 3%). *Judgment:* this hue shift of the tints is a measurable candidate for "washed out / dirty". The solid accents themselves don't shift (Δhue 0–5°).
4. **Warn is a different treatment per theme, not just a different shade.** Light: dark-brown text `--warn` #482B05 (34°, 87%, 15%) on a solid honey chip #F2D894 (43°, 78%, 76%), contrast 9.26. Dark: amber text #ECA13F (34°, 82%, 59%) on a 10% amber tint (#332C25), contrast 6.38. The "9 days late" tag is a honey chip in light but bare amber text on the page in dark. The text hue is identical (Δ0°). The colored area you see in light is the honey fill at 43°, 9° off dark's amber.
5. **Steel and CTA are low-saturation in both themes, and the CTA is identical in both.** `--steel-soft` is #2F4251 (206°, 27%, 25%) light vs #B1C2CB (201°, 20%, 75%) dark. The CTA gradient (#57707E→#4E6877→#44606F, S≈21%) and label #EEF0F4 are the same in both themes: label contrast is 4.57 at the lightest stop. The CTA fill against the page is 4.51 on light #F1EEE8 vs 2.74 on dark #141518. `--steel` as a border is 5.23 on light vs 3.01 on dark. All text accents measured are ≥ 6.38:1 in both themes.

## Files
- accents.json: raw numbers (per-row light/dark hex, ground, contrast, HSL, OKLCH, pixel cross-check, root tokens)
- swatches-light-1194.png, swatches-dark-1194.png: Next step / Guests / Vendors screens stacked
- shot-<theme>-<screen>.png: every probed screen. raw-<theme>.json: every accent-painted element found
- probe.cjs, nowseg.cjs, analyze.py, plan-colors.json: the scripts and seed (read-only probe on top of ../lib.cjs)
