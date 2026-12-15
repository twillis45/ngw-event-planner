# Independent re-score: plan tiles, door plates, calendar legend, status legend, dot dome, rim fan (December 15, 2026)

Scorer is not the builder. Scoring only: no product source changed. Code scored: `origin/neu-preview` at `6322a30bfe76fc981febe18f4fe342964b598903` (the tip when I started; re-fetched before the build, unchanged). Previous score: `2026-12-15_SCORE_PLAN_TILES.md` (branch `score-plan-tiles`, build `bafab878a`). Built once with `AUTH_BYPASS=false npm run e2e:build` (node 20), served by `vite preview`, driven by headless Chromium. Owner bar this go-round: 8.0 ships to preview; the gap to 10+ is recorded, not chased; safety, correctness, dead controls and false claims fail regardless. Boards are dark only; there is no light board.

## STATE

| Item | PREVIOUS | NOW | Bless at 8.0 | Blocking reason |
|---|---|---|---|---|
| 1. Plan list and rail/plan tiles | 6.5 | 7.4 | FAIL | subtitle is 3 lines at 1440, 4 at 390, 5 at 360 (board: one); open grey dot is 1.04 to 1.10:1 in dark (invisible); phone rows 3+1 with empty cells (board: four across) |
| 2. Door plates | 5.5 | 7.2 | FAIL | the eight step-less doors now list real sections (no blank plate, spec green), but Messages, Co-hosts and Your days show one row; the board pages carry live state the plate omits; plate stops short, column below empty (owner call) |
| 3. Calendar legend, one status source, event-day outline | 7.2 | 8.2 | PASS | none blocking. Recorded: legend sits below the month (phone below the fold); board key is one sentence, built key is five entries |
| 4. Plan-page status legend | 4.0 (false claim) | 6.8 | FAIL | the false claim is gone ("green = done", checked against a real tile by `scoreFixesPlan` F1, 28 of 28). But the legend runs 3 to 5 lines and names "grey = open" for a mark that is 1.1:1 in dark |
| 5. Status-dot dome (green, amber, blue, grey) | new | 7.5 | FAIL | reads as a dome and all four share one recipe (spec 4 of 4), but grey open 1.04 to 1.27:1 (both themes), light blue bead 2.05:1, light amber body 1.88:1 (ring 3.24); legend names the grey mark |
| 6. Raised-tile rim fan, and the owner's 15:26 complaint | new | 7.4 | FAIL | corner excess spec 4 of 4 green; but the dark right and top-right hairline is 1.11:1 where light is 3.36:1 (finding below); the fix is with another builder |

Bless at 8.0: item 3 PASS; items 1, 2, 4, 5, 6 FAIL. None of the failures is a safety or correctness defect except the legend naming a 1.1:1 mark (item 4/5), which I count as a near-false claim, not a false one: the dot exists in the DOM and in pixels.

## Scoring columns (leader properties from the recorded scan, then the board)

Leader properties (recorded scan, not rescanned): P1 one unmistakable selected state; P2 status is a channel separate from selection (dot or chip with a word); P3 the key sits by the marks and no mark is color alone; P4 one list wherever the list appears. Board ids: YP1-D, YP1-IL, YP1-IP, YP1, NV1-D, NV1-IL, CL-D, CL-IL, CalMonth, SD1, MN5, TA3, FM1, CO1, NV5, DY1 (rendered headless from the canvas files; composites `hostv2/review-artifacts/rescore-plan/sidebyside-board-<id>-<built>.png`, all opened and read).

| Item | P1 selected | P2 status channel | P3 key | P4 one list | Board level | PREVIOUS to NOW |
|---|---|---|---|---|---|---|
| 1 | 8: 3px bar, carved tile (rail and page); bar and selected ink as in the prior score (not re-measured) | 6: done green 7.58 dark / 4.26 light, amber 7.99 / 3.24 (ring); open is a dot at 1.04 to 1.27 | 5: key is in the subtitle, 3 to 5 lines | 9: same 22 / 21 / 20 doors at 1440 for Brunch / Wedding / Trip; 16 / 15 / 14 tiles on phone; one tile width per size, no clipped key | 6.5: subtitle, 3+1 phone rows, done raised vs board pressed (owner ruling, not a defect) | 6.5 to 7.4 |
| 2 | 7 | 7: sections in the plate, counts and subs from the page's own state | n/a | 7 | 6: Split matches the board 3 of 3; Messages board shows The nudge / Your invite / Kim states, plate shows one row | 5.5 to 7.2 |
| 3 | n/a | 8: late ring 12px (11 phone); amber ring light 3.24 | 8: group role, tab stop 0, five entries, 41px (64px at 1180 and phone) | 8: one STATUS table | 7: board is a one-sentence key, no late ring; built is busier (seed has 23 late steps) | 7.2 to 8.2 |
| 4 | n/a | n/a | 5: true now; long | 8: planLegendLine from the table | 6: board subtitle is "5 of 12 handled" in one line | 4.0 to 6.8 |
| 5 | n/a | 7: domes read at 4x and at 1x as glossy beads | n/a | 9: one structure hash for four colors | 6: board draws flat 7px discs with glow; builder chose the Open key bead as target; owner ruled domes | new |
| 6 | n/a | n/a | n/a | n/a | 7: the board has the same one-offset rim and a corner swell; build departs on purpose (smoother) | new |

## Prior findings, each tagged

| # | Prior finding | Tag | Evidence |
|---|---|---|---|
| F2 | Phone More tile blank 350x350 at 390 and 360 | CLOSED | `capture.mjs` plan/types: More is 78.5x78.5 at 390 (tiles 79), 71x71 at 360, 176x74 at 820; one width per size on Brunch, Couples Trip, Wedding; `scoreFixesPlan` F2 10 of 10 |
| F1 | Legend says done is pressed in | CLOSED | `text.pressed` is empty on every plan screenshot; legend reads "green = done"; F1 8 of 8. `STATUS.done.note` is gone |
| F3 | Calendar "+N" clipped at 390/360/481 | CLOSED | `calphone.mjs`: 10 `.cal-dots`, 5 with "+N", 0 clipped at 390, 360, 481, dark and light; 1440 and 1180 same; `scoreFixesPlan` F3 8 of 8 |
| F4 | "1 days" | CLOSED | header reads "Today · Tue, Dec 15 · 1 day" at all sizes (`measure-cal.json`, `oneDays` false); F4 2 of 2. Other inline "N days" strings in `HostShellV2.jsx` are not verified |
| - | Subtitle 3 to 4 lines vs the board's one | STILL OPEN | 3 lines at 1440 and 1180, 2 at 820, 4 at 390, 5 at 360 (legend block 128, 145, 121, 173, 190 px incl. title) |
| - | Done pressed in vs board | NOT A DEFECT | owner ruling 10:27: raised plus green dot stays |
| - | Tool-door plates sparse | PARTLY CLOSED | 8 doors now list sections (Settings 8 rows, Split 3, Rain 3, Family 3, Stuck 2); Messages, Co-hosts, Your days still 1 row |
| - | 7px done cue | STILL OPEN (b) | still 7px; now a dome, no word on the tile |
| F5 | Late ring 12px, not 14 | CLOSED | measured 12 (11 on a phone) |
| N1 | Open grey dot not visible in dark | NEW | 1.04 to 1.10:1 dark, 1.17 to 1.27:1 light (pixels at 4x) |
| N2 | Phone rows 3+1 with empty cells where the board draws four across | NEW (cosmetic) | `plan-dark-P.png`, board YP1 |
| N3 | Dark right and top-right hairline soft | NEW | see Edge crispness |

## Measured (script, AFTER; `capture.mjs`, `dots.mjs`, `edges.mjs`, `calphone.mjs`; JSON beside them)

- Tap boxes: smallest tile 113x74 (1440), 105x74 (1180), 176x74 (820), 78.5x78.5 (390), 71x71 (360); Open key 123x58; More one normal tile. All at or above 44px. No sideways overflow at any size; no clipped tile key on any of the three events.
- Equal tile widths: 113 / 105 / 176 / 79 / 71 px, one value per size, Brunch, Couples Trip and Wedding alike.
- Dot contrast from 4x pixels (body = mean of the inner disc, ground = median of the tile around it; non-text floor 3:1):

| Dot | Dark body | Dark edge | Light body | Light edge |
|---|---|---|---|---|
| done green (7px) | 7.58 | 6.19 | 4.26 | 4.34 |
| amber needs (7px) | 7.99 | 6.56 | 1.88 | 3.24 (the 1px ring) |
| blue (Open key bead, 9px) | 6.51 | 4.89 | 2.06 | 2.05 |
| grey open (7px) | 1.10 (D), 1.06 (P) | 1.10, 1.04 | 1.17, 1.18 | 1.27, 1.22 |

  Selected bar and next line: accent `rgb(77,163,255)` on the tile ground; dark 6.43:1, light 2.02 (owner exception, floor 2.0). Status words on tiles are not drawn (the `.yp-st` text, "Done" 10.2 dark / 10.6 light and "Open" 6.2 dark / 6.3 light, is not shown as a visible word on the tile).
- Late ring 12px, light 3.46 and dark 7.84 as before (not re-measured; the 12px size was).
- Luminance delta top-left minus bottom-right: green 0.13 to 0.16, amber 0.13 to 0.19, blue 0.12, grey 0.10 to 0.14, so all four read convex (spec floor 0.08).

## Edge crispness: dark vs light (the owner's 15:26 complaint), finding with numbers

Method (`edges.mjs`, `edgeStats.mjs`): Plan plate, 1440x900, DPR 1 and 2, after Playwright `reducedMotion` and the mouse moved off. A bilinear luminance profile perpendicular to the edge (0.5 device px steps, 10 css px each side). Hairline = the largest deviation within 2.5 css px of the edge from the median 2 to 4 css px away; contrast = WCAG ratio of hairline vs baseline; width = FWHM of the hairline and the 10 to 90 percent rise on its outer flank, in device px. (The plate surface equals its ground in this neumorphic design, so a classic step 10 to 90 is undefined; the hairline is the edge.)

| Plate edge | Theme | Hairline | Gray delta (0..255) | Contrast | FWHM dev px DPR1 / DPR2 | Rise 10 to 90 dev px |
|---|---|---|---|---|---|---|
| top | dark | lit | +75.8 | 3.09 | 1.0 / 2.0 | 0.8 |
| top | light | lit | +22.3 | 1.22 | 1.0 / 2.0 | 0.8 |
| right | dark | shade | -9.9 | **1.11** | 3.0 / 4.0 | 0.8 |
| right | light | shade | -107.3 | **3.36** | 3.0 / 4.0 | 0.8 |
| top-right 45 degrees | dark | lit | +41 (DPR1), +70.9 (DPR2) | 1.81, 2.88 | 1.6 / 1.6 | 0.7 to 1.0 |
| top-right 45 degrees | light | shade | -68.6, -100.2 | 2.05, 3.05 | 4.6 / 4.4 | 1.3 to 1.5 |

Reading: the hairline is the same width (1 css px, rise 0.8 device px) in both themes, so the edge is not blurrier in dark. What differs is its contrast and its polarity. Around the top-right arc, DPR 2 plate, lit hairline strength by angle (90 = top, 0 = right): dark 76.7, 75.9, 70.2, 70.9, 44.9, 21.4, then -9.9 (contrast 3.13 down to 1.11); light 22.3, -48.7, -69.9, -100.2, -105, -107, -107 (1.22 up to 3.36). In dark the rim fades out between 45 and 0 degrees and the right edge is a 10-level shade line on a 32-level ground; in light the right edge is a strong dark line and the top is almost invisible (white on pale). So the dark panel reads as "lit on top, fading to nothing on the right", and the light panel as "crisp dark line on the right". Raised tile (Hiring), DPR 2: dark top +76.6 (3.13), right -12.8 (1.13); light top +13.8 (1.13), right -83.9 (2.45). Tile numbers are noisier (neighbors sit 12 px away). Images: `edge-dark-dpr2.png`, `edge-light-dpr2.png` (170x120 css crops at DPR 2).

Not a blur defect, so a blur fix would not help: the right and lower-right shade edge in dark needs hairline contrast, not a sharper edge.

## Corrections to builder claims

| Builder claim | Finding |
|---|---|
| DOT_DOME: "amber edge 3.06 light; done body 4.27 light" | Confirmed within 0.2 (measured 3.24 and 4.26) |
| DOT_DOME: grey becomes "a dark glass bead with a highlight (brighter than before)" in dark | Narrowed. Measured 1.04 to 1.10:1 against the tile: it reads as a dark speck, not a mark. Light 1.17 to 1.27 |
| DOT_DOME: Open key bead is the dome target | Light bead body 2.05:1 on the lit key, the word "Open" sits beside it, so the claim is acceptable as decoration; below 3:1 as a mark |
| RAISE_CORNER: corner excess 0.4 to 3.0, kink under 6 | Confirmed as passing: `aRaisedTileHasASmoothCorner` 4 of 4 (I did not recompute the excess). Not covered: the right-edge hairline (above) |
| RAISE_CORNER: `lightLipIsClear` fails by design until the baseline is re-recorded | Confirmed: 3 failed here (1440, 820, 1180), 1 passed. A red that waits on `LIGHTS_RECORD=1` hides any real lip change |
| SCORE_FIXES: all four fixes green, subtitle still four lines at 390 | Confirmed (28 of 28; 4 lines at 390, 5 at 360) |
| PLATE_SECTIONS: "no blank plate; sections from the page's own labels" | Confirmed (8 of 8 each in `everyPlateIsFilled`, `everyDoorHasAPlate`; plate text opened in 19 captures). Messages shows one row on the unsynced seed |
| PLATE_SECTIONS: tall plate fits its content | True; leaves the column below empty (see composites MN5, SD1) |

## Specs (AFTER, `PWSLOTS` 6, `PWWORKERS=1`, desktop project, retries 0; 149 tests in 11 files; slot 0's port 5233 was held by another process, so I took slots 4 and 5)

One run of all 11 files was killed after 27 tests (it was too slow at one worker); the unfinished files were re-run in three runs. A run with no summary line is not counted: every row below has one.

| File | Result |
|---|---|
| `aRaisedTileHasASmoothCorner` | 4 passed |
| `everyDoorHasAPlate` | 8 passed |
| `everyPlateIsFilled` | 8 passed |
| `scoreFixesPlan` | 28 passed (2.5m) |
| `planListsMatch` + `theCalendarHasALegend` + `theEventDayFitsItsMarks` | 78 passed (12.6m); `planListsMatch` press cells ("selecting a tile presses it in") passed |
| `everyStatusDotIsADome` | 4 passed |
| `doneLooksDone` | 4 failed (D1 and D3 at 390 and 1194, on the known-red list), 3 passed |
| `lightLipIsClear` | 3 failed (1440, 820, 1180), 1 passed: newly known, baseline spelling |
| `railSelectedIsClear` | 6 failed (rail and plan tile at 1440 and 1180, light and dark; the iPad turn, light and dark), 1 skipped: newly known |

Totals: 135 passed, 13 failed, 1 skipped (149). Every failing name is on the known-red list (`doneLooksDone` x4; `railSelectedIsClear` x6 and `lightLipIsClear` x3 of the newly known x6 and x4). Nothing new is red. Not run: `theDesktopNextStep` and the rest of the known-red list, so no wider regression comparison. I did not red-proof the specs (scoring only). Neither `railSelectedIsClear` ("is NaN": it finds no unselected sibling) nor `lightLipIsClear` can currently fail for the thing it is named for.

## Ranked fix list (a code with machine check and red-proof fault, b owner, c device)

1. (a) Subtitle to one line at 1440 and two at 390: assert the legend block height in px at 1440, 390 and 360. Red-proof: restore the five-part sentence in the subtitle. Move the key to the footnote the board's "What's counted" already opens.
2. (a) The grey open dot is a mark or it is not: assert open dot contrast against its tile at or above 3:1 in dark and light, or draw a word on the tile. Red-proof: lower `dot.openMix` to today's value. Same assert for the light blue bead (2.05) and light amber body (1.88, ring 3.24 is fine).
3. (a) Dark right and top-right hairline: assert hairline contrast on the plate and a raised tile on the top, right and top-right edges, dark within 1.5x of light (today 1.11 vs 3.36 right), at DPR 1 and 2, with the per-edge numbers in the spec. Red-proof: restore today's `rim.fan` dark weights. (The other builder is on it; this is the check that proves it.)
4. (a) Plate sections: Messages, Co-hosts and Your days each get a live sub per row or a second real section; assert at least two rows or an honest sub on each. (b) Owner call: plate height fits content versus full-height.
5. (a) Phone grid: assert four columns at 390 for the 4-tile groups (board draws four across). Red-proof: restore three columns.
6. (b) Owner: redraw the canvas dots as domes so board and build agree; the 7px cue stays a dot with no word, rule on a word.
7. (a) Re-record the `lightLipIsClear` baseline (`LIGHTS_RECORD=1`) and fix `railSelectedIsClear`'s sibling lookup, so both can fail for their names again.
8. (c) Device: iPad rotation, WebKit, VoiceOver on the legend group and dots, 1024 to 1179 widths.

## What I did not verify

Real devices, WebKit, VoiceOver, 1024 to 1179 widths, the iPad portrait list beyond one composite, other events' calendars, the rest of the known-red list, other inline "N days" strings, the "needs you" tile state on a Wedding seed, plate step marks (no seeded section draws one), the light variant of every composite (boards are dark only; light plate and plan screenshots exist and I read `plan-light-D.png` and `calp-light-P360-a.png`), the Mobbin scan (reused, not repeated). The corner excess numbers are the builder's; I confirmed only that the spec passes. Edge numbers are one event, one machine, Chromium.

Files: `hostv2/review-artifacts/rescore-plan/` (`capture.mjs`, `dots.mjs`, `edges.mjs`, `edgeStats.mjs`, `calphone.mjs`, `renderBoards.mjs`, `composite.mjs`, `sidebyside-board-*.png`, `plan-*`, `plate-*`, `cal-*`, `type-*`, `zoom-dots-1440.png`, `measure-*.json`).
