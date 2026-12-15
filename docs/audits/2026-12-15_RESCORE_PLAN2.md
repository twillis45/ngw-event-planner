# Independent re-score 2: plan list, plates, calendar legend, plan legend, dots, rim, dark vs light edges, legend legibility (December 15, 2026)

Scorer is not the builder. Scoring only: no product source changed. Code scored: `origin/neu-preview` at `ebc0ba4d583786271fa4dedfa53771e2c3c4cbd9` (own worktree, `git rev-parse HEAD` recorded before the build). Baseline: `2026-12-15_RESCORE_PLAN.md` (preview `6322a30bf`). One build, `AUTH_BYPASS=false npm run e2e:build`, served by `vite preview` on 5944, driven by headless Chromium. Owner bar this go-round: 8.0 ships to preview; the gap to 10+ is recorded, not chased. Boards are dark only; there is no light board. Owner rulings stand (selected tile pressed in plus 3px bar; every other tile raised incl. done; done = green dot only; amber `#F0A12E` ring `#B06400`; legend derived from `statusLegend.js` STATUS).

## STATE

| Item | PREVIOUS | NOW | Bless at 8.0 | Blocking reason |
|---|---|---|---|---|
| 1. Plan list and rail/plan tiles | 7.4 | 8.2 | PASS | none blocking. Recorded: legend key has no swatches (color named in words only); the phone More tile folds four doors (board shows them); done raised vs board pressed is the owner ruling |
| 2. Door plates | 7.2 | 7.2 | FAIL | unchanged and out of scope of the six merges: Messages still shows one row ("Everything that went out") where the board SD1 shows The nudge / Your invite / Kim |
| 3. Calendar legend, one status source, event-day outline | 8.2 | 8.2 | PASS | unchanged; `theCalendarHasALegend` and `theEventDayFitsItsMarks` see the run table |
| 4. Plan-page status legend | 6.8 | 7.7 | FAIL | now one line at 1440 and 820, two at 390 and 360, true and derived; but computed 11px (builder said 12), 2 lines at 1180 (spec does not test 1180), words only |
| 5. Status dots (dome) | 7.5 | 8.3 | PASS | every dot at or above 3:1 in both themes (grey open 6.7 dark / 5.2 light; blue bead 6.5 / 4.4); light amber body 1.88 still carried by its 3.24 ring (owner ruling) |
| 6. Raised-tile rim fan | 7.4 | 8.0 | PASS | dark right and top-right hairline now exists (3.13:1) beside light (3.36); departs from the board on purpose (owner complaint); bottom edge unchanged |
| 7. Dark vs light edge crispness (NEW) | n/a | 8.0 | PASS (named edges) | owner's top-right edge fixed. Still open: dark bottom has no hairline (1.05:1 vs light 2.0 to 3.4), so dark reads as a lit outline on three sides |
| 8. 12px legend line on a phone (NEW) | n/a | 7.6 | FAIL | 11px, not 12; ink 10.2 dark / 10.6 light (fine); 2 lines at 390 and 360, no clip, no overflow; small but legible; the claim is wrong |

## Scoring columns

Leader properties (recorded scan, not rescanned): P1 one unmistakable selected state; P2 status is a channel separate from selection; P3 the key sits by the marks and no mark is color alone; P4 one list wherever it appears.

| Item | P1 | P2 | P3 | P4 | Board level | PREVIOUS to NOW |
|---|---|---|---|---|---|---|
| 1 | 8 (bar and pressed tile read at 1440, 1180, 390) | 8: dots at 3:1 or better, one channel | 7: key is one line, but words only | 9: 22 / 21 / 20 doors, one tile width per size on all three events | 8: board subtitle "5 of 12 handled" one line, built "2 of 13 sections done" one line; phone four across; board draws 12 keys + More row, built folds to a More tile | 7.4 to 8.2 |
| 4 | n/a | n/a | 7 | 9 | 7: the board YP1 carries no legend line at all ("pressed in means done" in the phone subtitle, which is the owner-ruled opposite) | 6.8 to 7.7 |
| 5 | n/a | 9: grey 6.7 / 5.2, green 7.6 / 4.3, amber 8.0 / 1.9 (ring 3.2), blue 6.5 / 4.4 | n/a | 9: one recipe, spec 4 of 4 | 7: board draws flat discs; owner ruled domes | 7.5 to 8.3 |
| 6, 7 | n/a | n/a | n/a | n/a | 8: board has no right-edge highlight in dark (departure, owner-driven); built is crisper than the board on the right | 7.4 to 8.0 |

## Prior findings, each tagged

| # | Prior finding (baseline `RESCORE_PLAN`) | Tag | Evidence |
|---|---|---|---|
| 1 | Subtitle 3 lines at 1440, 4 at 390, 5 at 360 | CLOSED | `measure-plan_types_phone.json`: the subtitle ("2 of 13 sections done") is 1 line at all five sizes on Brunch, Couples Trip, Wedding; `thePlanSubtitleIsOneFact` 12 of 12 |
| N1 | Open grey dot 1.04 to 1.10:1 in dark | CLOSED | `measure-dots-raw.json` (4x pixels): grey body 6.70 D / 6.61 P dark, 5.23 / 5.38 light; edge 5.26 / 4.03 dark, 5.13 / 3.51 light |
| 5b | Light blue bead 2.05:1 | CLOSED | 4.37 light (body), 4.18 edge; 6.51 dark |
| 5c | Light amber body 1.88:1 | STILL OPEN, by ruling | body 1.88; the 1px ring `#B06400` 3.24 carries it (owner: amber and ring stay) |
| 4 | Plan legend runs 3 to 5 lines | CLOSED (1440, 820, 390, 360) / NEW at 1180 | `measure-legend.json`: 1 line at 1440 and 820; 2 at 390, 360 and 1180. `thePlanLegendIsOneLine` 12 of 12 does not include 1180 |
| N2 | Phone rows 3+1 with empty cells | CLOSED | composite `sidebyside-board-YP1-plan-dark-P.png` (opened): Date, Venue, Guests, Food across; Money, Hiring, Space, Seats; the 3-tile rows end with one empty cell, as the board's do; `thePhonePlanIsFourAcross` 6 of 6 |
| N3 | Dark right and top-right hairline soft (1.11:1 vs 3.36) | CLOSED | dark right 3.13 vs light 3.36 (plate, rail, tile, key; DPR 1 and 2); `edgecompare-dark-light-tile.png` (opened) |
| - | `lightLipIsClear` red by design until re-recorded | CLOSED | 4 of 4 pass on this build |
| - | Messages, Co-hosts, Your days plates show one row | STILL OPEN | composite SD1 (opened): Messages plate one row |
| - | 7px done cue, no word | STILL OPEN (b) | unchanged |
| F-prior | `railSelectedIsClear` can not fail for its name ("is NaN") | STILL OPEN | 6 failed (known red) |
| - | Calendar F1 to F5 | not re-run beyond the specs below | see Specs |

## Edge crispness, dark vs light (script `edges.mjs`, `edgeStats.mjs`; 1440x900, Brunch, reducedMotion, mouse off)

Method as the baseline: bilinear luminance profile perpendicular to each edge, hairline = largest deviation within 2.5 css px of the baseline 2 to 4 px away, contrast = WCAG ratio of hairline vs baseline, rise = 10 to 90 percent on the hairline's outer flank in device px (the plate equals its ground, so a step rise is undefined; the hairline is the edge). Dark hairline is LIT, light's right and bottom are SHADE lines.

Contrast (WCAG ratio), DPR 2 (DPR 1 within 0.2 except the top-right arc, noted):

| Target | Edge | Dark | Light | Dark / light | Rise dark / light (dev px) |
|---|---|---|---|---|---|
| plate (door plate) | top | 3.13 | 1.22 | 2.6 | 0.8 / 0.8 |
| plate | right | 3.13 | 3.36 | 0.93 | 0.8 / 0.8 |
| plate | top-right 45 deg | 3.01 (DPR 1: 2.17) | 3.05 (2.05) | 0.99 (1.06) | 1.05 / 1.27 |
| plate | bottom | 1.06 | 3.40 | 0.31 | blur (soft shadow) |
| tile (Hiring) | top / right / top-right | 3.13 / 3.17 / 3.08 (DPR 1: 2.50 / 3.17 / 2.61) | 1.13 / 2.45 / 3.01 (1.09 / 2.42 / 2.37) | 2.8 / 1.29 / 1.02 | 1.0 / 0.7 / 1.1 vs 5.1 / 6.1 / 1.4 |
| tile | bottom | 1.05 | 2.42 | 0.43 | soft |
| key (lit rail key) | top / right / top-right | 3.10 / 3.17 / 3.08 | light key top reads 1.12 (shade -12) / 3.36 / 3.11 | n/a / 0.94 / 0.99 | 0.9 / 0.9 / 1.4 |
| key | bottom | 1.05 | 3.40 | 0.31 | soft |
| rail | top / right / top-right | 3.06 / 3.13 / 3.01 | 1.12 / 3.36 / 3.05 | 2.7 / 0.93 / 0.99 | 0.8 / 0.7 / 1.1 |
| rail | bottom | 1.05 | 3.40 | 0.31 | soft |
| Next-step screen (`.escreen`) | right / top-right | 3.13 / 2.14 | 3.36 / 2.67 | 0.93 / 0.80 | 0.7 / 2.0 |

Arc (DPR 2, 90 deg = top to 0 deg = right), contrast: dark tile 3.13, 3.01, 3.07, 3.08, 3.09, 3.16, 3.17 (one even ring); light tile 1.14, 1.26, 2.12, 3.01, 2.67, 2.55, 2.46 (fades at the top, strong right). Dark Next-step screen arc 1.43 to 3.13 (it fades toward the top because its own top hairline is the dim `edgeHi`, 1.37 to 1.41).

Reading: on the right and top-right, dark is now within 1.5x of light (0.93 to 1.06 on plate, rail, tile, key), at DPR 1 and 2; rise is 0.7 to 1.1 device px in dark, no blurrier than light (light tiles are 3 to 6 px because their shade is a soft shadow). Dark is now crisper than light on the top (light's lit top is 1.1 to 1.2). NOT within 1.5x: the bottom edge, dark 1.05 vs light 2.0 to 3.4 (0.3 to 0.4 of light), which the fix did not touch by design. DPR 1 top-right of the dark tile (2.61) and plate (2.17) is below its DPR 2 value (3.08, 3.01) but still within 1.1x of light's DPR 1 (2.37, 2.05).

Beside the unchanged bottom edge: `edgecompare-dark-light-tile.png` (opened). The dark tile now shows a continuous fine light line on top, left, right and around the top-right and top-left arcs, and a dim soft shadow along the bottom. It reads coherent and crisp, a lit outline with the shadow underneath, and is not a bug; the cost is that dark tiles look more outlined and a little flatter than the light ones, whose right and bottom carry the dark line and a soft cast. The 4 tiles in a row read as one family. Not verified on a real retina display or WebKit.

No regression found: `aRaisedTileHasASmoothCorner` 4 of 4, `lightLipIsClear` 4 of 4, `everyStatusDotIsADome` 4 of 4, `everyStatusDotIsSeen` 4 of 4, `darkEdgesAreCrisp` 6 of 6.

## Measured (script, NOW)

- Tap boxes (`capture.mjs`): smallest tile 113x74 (1440), 104.7x74 (1180), 176x74 (820), 78.5x78.5 (390), 71x71 (360). Overflow X false at all five on all three events. No clipped tile key. Equal tile widths: one value per size on Brunch, Couples Trip, Wedding (113 / 104.7 / 176 / 78.5 / 71); tile counts 22 / 22 / 16 / 16 / 16 Brunch, 20 / 20 / 14 / 14 / 14 Couples Trip, 21 / 21 / 15 / 15 / 15 Wedding.
- Dots (above). Luminance delta top-left minus bottom-right 0.11 to 0.19 (convex).
- Legend (`legend.mjs`, `measure-legend.json`): text "blue bar = this one · blue line = Next · amber = needs you · grey = open · green = done"; computed font 11px (`--neu-ty-small` = 11 in `neuTokens.json`; the builder's "12px" is wrong), ink 10.21 dark / 10.58 light on its ground; lines 1 at 1440 and 820, 2 at 1180, 390, 360; widths 488 / 338 / 740 / 350 / 320; no clip, no horizontal overflow, in Brunch, Couples Trip, Wedding. `legend-P.png`, `legend-P360.png` crops opened. CSS `.yp-legend` clamps at 2 lines (`neu-sections.css:19`), so a longer word set would be cut silently, not wrapped.

## Specs (run through `pwslot.sh`, slot 3 because slots 1 and 2 were held by other runs and slot 0's port 5233 was held by an old server I did not touch; `PWWORKERS=2`, desktop project, retries 0)

Run B (12 files, 83 tests, summary line present): 72 passed, 10 failed, 1 skipped. Failing names: `doneLooksDone` D1 and D3 at 390 and 1194 (x4), `railSelectedIsClear` rail and plan tile at 1440 and 1180 dark and light, and the iPad turn dark and light (x6): all on the known-red list. Passed in full: `thePlanSubtitleIsOneFact` 12, `thePlanLegendIsOneLine` 12, `thePhonePlanIsFourAcross` 6, `everyStatusDotIsSeen` 4, `everyStatusDotIsADome` 4, `aRaisedTileHasASmoothCorner` 4, `darkEdgesAreCrisp` 6, `lightLipIsClear` 4, `everyDoorHasAPlate` 8, `everyPlateIsFilled` 8; `doneLooksDone` 3 of 7; `railSelectedIsClear` 1 of 8 plus 1 skipped.

Run A (`planListsMatch`, `theCalendarHasALegend`, `theEventDayFitsItsMarks`, `scoreFixesPlan`, `everyTapIsFortyFourSquare`): PENDING at the time of this first commit; updated below if it finishes.
