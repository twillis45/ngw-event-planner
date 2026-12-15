# Light theme lights: the lip and the amber dot, built and measured

Date: 12/14/2026. Builder record, branch `neu-light-lights` (base `origin/neu-preview` `0f7849681`). Built from the independent measurement in `2026-12-14_LIGHT_ACCENT.md` (branch `neu-light-accent-measure`). Not scored here; an independent reviewer scores it.

Owner words: in light, the light at the bottom of panel buttons and the nav selection look "a little desaturated from where they started", and "the first I'm noticing is the amber". Owner rulings kept: one blue in both themes (the accent token is still `#4DA3FF`); the rail's selected tint stays removed (not restored); the focus halo (S2) is not touched.

## What changed

1. **Lip (two commits, source only in the first).** `neuTokens.json` `lit.lip` (light 0.85, dark 0.4) becomes `--neu-c-accent-lip` in `theme.js`; `neu.css` reads it in `--neu-lit` (both definitions: the base one and the light-only one at the "canvas surface in every light slice" block) and `--neu-lit-ring`. Every panel button, decision card, "Open" key and sheet key follows; no per-screen edit. The reveal stage's own recipe (`neu-reveal.css`, dark in both themes) is unchanged.
2. **Amber.** `neuTokens.json` light `warnLight` `#F0A12E` to `#CD9041` (OKLCH about L 0.70, C 0.12; `warnRgb` follows). Light `warnRing` `#B06400` to `transparent`, so the status dot loses its dark ring (the dots read `--neu-c-led-warn-ring` in one place each). Three non-dot users of the old ring (the Shop "new" chip border, the meter fill's keyline, the Money hero's dot, and `measureMeterColor.spec`) moved to a new token `warnEdge` (`--neu-c-warn-edge`, light `#B06400`, dark `#E3A54A`) so they render exactly as before. The status dot's lens highlight was already gone from the final computed recipe; the remaining shape is the fill plus the soft halo, like dark.

## Deviation to know about: lip alpha is .85, not the existing .8 step

The brief said "the existing accent 80% step". Built at .8, the spec measured 1.78:1 (invite sheet key, desktop) and 1.79:1 (decision card, phone) against their painted faces: under the 1.8 floor. I took the smallest step past it, .85: 1.85 to 1.89:1. This means the lip no longer uses `--neu-c-accent-80` itself; it has its own token. The Next step primary key keeps its existing 80% lip (`--neu-lit-hi`), 1.81 to 1.82:1, unchanged.

## Numbers (light, painted at 4x in Chromium; lip = accent alpha over the painted face 5 css px above the key's bottom edge)

| Key | Before | After |
|---|---|---|
| Decision card (desktop) | `#A8CCF3` on `#E4E7EB`, 1.35:1 | `#64ADFC`, 1.89:1 |
| Decision card (phone) | `#A6CAF2` on `#E2E4E9`, 1.34:1 | `#63ADFC`, 1.86:1 |
| "Open" key (desktop) | `#A7CBF2` on `#E3E6EA`, 1.34:1 | `#64ADFC`, 1.88:1 |
| Invite sheet key (desktop / phone) | `#A5CAF3`, 1.33:1 / 1.33:1 | `#63ADFC`, 1.85:1 / 1.85:1 |
| Next step primary key | `#6BB1FB`, 1.82:1 (phone 1.81) | unchanged |

The key face is a gradient (`#F4F6F8` to `#DADDE2`), so "the face" is the painted pixel beside the lip. The painted lip rows 1.5 px up matched the computed composite within one step (`#68AFFC` painted vs `#6BB1FB` computed on the Next step key); the last 1 px row is the key's dark edge, which is why the assertion reads the composite.

Amber dot (A3), against the four grounds: fill `#CD9041` vs page `#E6E9ED` 2.25, rail `#E6E9ED` 2.25, well `#DFE2E7` 2.11, key face 2.53 (light end) to **2.01** (dark end `#DADDE2`). Live `#F0A12E`: 1.75, 1.75, 1.64, 1.97 to 1.57. So A3 holds the 2.0 floor everywhere, but the margin against the dark end of the key face is 0.01: any darker key face would take it under. No ring (live: 1px `#B06400`, 3.69:1 on the page). Chroma 0.152 to about 0.12 (cap 0.13). It stays amber (hue about 70) and stays a status dot only; no amber words were added. I did not need to deviate from A3.

Salience on Next step (chroma x contrast x area, no hue term): amber 41.0 live, 41.6 now; blue lip 168.2. The amber was already below the blue by this metric on live, so check (c) is a guard against regressions, not a proof the owner's perception is fixed; the side-by-side crop is the other half of the evidence (see below). Dark is unchanged.

Rail selected bar: `#1762B7`, 3x30, 4.97:1 on the rail `#E6E9ED`, identical before and after (spec asserts the computed value and the record).

## Dark is identical

`e2e/lightLightsBaseline.json` was recorded from live (`0f7849681`, a copy of its `dist`) before any source change: the computed `background`, `box-shadow`, `color`, size of the same dark elements (Next step key, the amber dots, the rail bar, a decision card, the "Open" key, the invite sheet key), desktop and phone, plus the dark tokens. After the change `lightLightsAreCalm` asserts deep equality with that record: passed on both projects. Dark lip alpha is .4, the same `rgba(77, 163, 255, 0.4)` as before.

## Red-proof

- Lip reverted (light alpha back to .4, rebuilt, same spec): red, with the decision card, "Open" and sheet keys at 1.33 to 1.35:1 (`redlip` data).
- Amber reverted (`#F0A12E` and `#B06400` ring back, rebuilt): red on contrast against every ground, chroma 0.152 and the painted ring (`redamber` data).
- Live itself, run before any change (`before` data), is red on both.
- Then restored and green: `lightLightsAreCalm` desktop and mobile pass (the `after` run).

## Reach: which keys were measured

Reached: Next step key, decision card, "Open" key (desktop), the "Copy the invite" sheet key (via `?open=invite` then the Copy link), all of them in light and dark. **Not reached:** the Ask surface (desktop: the row click did not open it in 4 s; phone: opened, no lit key found), the Pass sheet (opened by `?open=pass`, but its only lit key is a purchase button, which the spec never taps), and the "Open" key on the phone (no lit key on that screen). The shared `--neu-lit` recipe means those should follow, but I measured nothing there.

## Crops opened (left live | right yours; `review-artifacts/light-lights/compare/`)

Opened and read: `light_1440_decisionCard` (right lip clearly stronger), `light_1440_amberBeside` (right dot calmer: smaller, flat, no dark ring; it still has a faint gradient, so it is not perfectly flat), `light_1440_nextCta` (key lip unchanged), `light_1440_rail` (selected bar identical, no tint), `dark_1440_amberBeside` (identical), `light_390_decisionCard`, `light_1440_money` (Open key lip stronger). That is seven. Written but **not opened**: every other file in `compare/` (Money and Your plan at 390 and the iPad sizes, dark crops other than the one above, `*_820_*`, `*_1180_*`). The 820 pages skipped the Money crop (the row tap timed out on both builds). The iPad sizes were rendered with touch enabled; I did not read those crops, so "phone and iPad do not regress" is measured only for the phone (spec) and unread for the iPad.

## Specs and failing names

New: `lightLightsAreCalm.spec.mjs` (desktop, mobile): passes. Others run with the final build (13 files, desktop and mobile): 100 passed, 23 skipped, 3 failed. Failing:
- `theDepthLookIsAccessible` "every focus ring clears 3:1 ... in light" (desktop): on the known-live list (:21).
- `nothingIsUnreadableInLight` "every word on the plan clears AA - light", desktop and phone: **not on the known list; I re-ran it on live's `dist` and it fails the same way** (1.01:1, "Open where everyone stays", `rgb(238,240,244)` on `rgb(241,238,232)`), so it is not from this change. Reported as an unrelated live defect.

Files run: `measureMeterColor`, `lightThemeContrast`, `nothingIsUnreadableInLight`, `nothingReadsDarkOnDarkInLight`, `theLightThemeIsWarm`, `statusInkReadsOnScreen`, `theDepthLookIsAccessible`, `theLightsGoOnAndOff`, `theHostCanTurnTheLightsOn`, `smallTextReadsAndSmallTargetsTap`, `lightSectionsSitOnPanels`, `theBoardAskIsSteelInLight`. This is a deliberate subset (the machine was oversubscribed); I did not run all 125 files that mention light, theme, contrast or depth.

Unit tests: `theLitKeyIsOneList` passes. `amberReadsAmberInLight` and `theDepthLookWearsTheCanvasTokens` each have one failing assertion that fails identically without these changes (a stale `$light` comment regex; an expected light accent `#2F86E8` from before 12/11). I updated the lines my change touched (the lip string, the amber and ring tokens, `warnLight`) and left the stale ones.

## Not verified

A real display; the Ask surface, the Pass sheet's non-purchase buttons and the phone "Open" key (above); the iPad crops (written, unread); Bookings; the full light-text suite (subset only); the owner's perception of the amber. Also: `warnLight` feeds every light amber fill, not only the dot (the 30% amber wash under ink words, the over-budget fill, the meter fill); they all get the deeper amber. I did not check each one by eye; the meter spec passes.

## Files

`hostv2/e2e/lightLightsAreCalm.spec.mjs`, `hostv2/e2e/lightLightsBaseline.json`, `hostv2/review-artifacts/light-lights/` (`data/`, `crops/`, `compare/`, `scripts/zzLightLightsRender.spec.mjs`, the reference copy of the renderer; it runs from `hostv2/e2e/` with `LL_LIVE_DIST` pointing at a copy of live's `dist`).
