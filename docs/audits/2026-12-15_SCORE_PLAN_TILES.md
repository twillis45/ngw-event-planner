# Independent score: plan tiles, door plates, calendar legend, status legend (December 15, 2026)

Scorer is not the builder. Scoring only: no product source changed. Code scored: `origin/neu-preview` at `bafab878a`. BEFORE = `92a16f5e5` (parent of the first 12/15 plan-list commit `dfe6d6953`). Both built with `AUTH_BYPASS=false npm run e2e:build` (node 20; the brew node 25 is broken on dyld simdjson), served by `vite preview`, driven by headless Chromium (Playwright). Owner bar this go-round: 8.0 ships to preview.

## STATE (final unless the spec block below says PENDING)

| Item | BEFORE | AFTER | Verdict |
|---|---|---|---|
| 1. Plan list and rail/plan tiles | 6.0 | 6.5 | below 8.0 |
| 2. Door plates | 4.5 | 5.5 | below 8.0 |
| 3. Calendar legend and one status source | 5.0 | 7.2 | below 8.0 |
| 4. Status legend on the plan page | 6.5 | 4.0 | FAIL: false claim |

Bless at 8.0: FAIL. Blocking: (4) the legend says "green = done, pressed in" and no done tile is pressed in (measured); (1) on a 390 phone the More tile is a blank 350x350 square (measured, screenshot read); (2) the tool-door plates are one line and an Open key in an empty column.

## Scoring columns (leader properties, then the board)

Leaders (Mobbin, opened, links below): P1 one unmistakable selected state; P2 status is its own channel from selection (dot or chip, with a word); P3 the key sits by the marks and no mark is color alone; P4 one list everywhere the list appears. Boards (canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, rendered headless, composites `sidebyside-board-<id>-dark-<size>.png`): YP1-D, YP1-IL, YP1-IP, YP1 (phone), NV1-D, NV1-IL, CL-D, CL-IL, CalMonth. The boards are dark only: there is no light board for any item.

| Item | P1 selected | P2 status channel | P3 key/legend | P4 one list | Board level |
|---|---|---|---|---|---|
| 1 AFTER | 8: 3px bar, pressed, accent ink; ink 6.43:1 dark, 4.66:1 light; bar vs tile 6.43 dark, 2.02 light | 5: done is a 7px green dot (7.15 dark, 4.99 light); open has no dot; the board's "pressed in = done" is inverted | 3: see item 4 | 9: same 20 to 21 doors on rail and page for Brunch, Couples Trip, Wedding, no clipped key; wide shows all, phone ends in More | 5: inverted done/selected; subtitle 3 to 4 lines vs one; phone More tile defect |
| 2 AFTER | 7: the tapped door's tile is selected | 3: no kicker, no state word on 12 tool doors | n/a | 7 | 4: board says "like the Space plate" (kicker, steps); tool doors get a title, one line, Open key (123x58), then empty column |
| 3 AFTER | n/a | 8: late ring light 1.64 to 3.46:1, dark 7.84; due dot 5.89 to 6.41 | 8: five-entry key with swatch and word, group role, named, tab stop, at 4 sizes | 8: one STATUS table, guard red-proofed | 6: board key is one sentence ("grey is done"); built grey = due |
| 4 AFTER | n/a | n/a | 2: false claim; four lines | 8: planLegendLine from the table | 4 |

## Corrections (builder claims rejected or narrowed)

| Builder claim | Finding |
|---|---|
| "green = done, pressed in" (legend sentence, `STATUS.done.note`, `planDoors.js:14`) | Rejected. Measured on AFTER: Date (done) first shadow layer is an outer drop shadow (raised); only the selected tile has an inset shadow (`measure-states.json`: pressedCount 1, the selected tile). BEFORE the done tile was inset. |
| "done tiles raise like the rest (green dot says done)" as a gain | Narrowed. True as built, but the boards (YP1-D, YP1-IP, YP1 phone "pressed in means done") draw done pressed in and the lit key raised; the build inverts both. Owner ruling needed. |
| Narrow layouts: "the extras sit behind ONE tile at the END ... Closed it reads More" | Narrowed. On 390x844 the More tile is 350x350, aspect 1/1, in a grid whose columns compute to `350px 0px 0px 0px` (`moreTile.mjs`; `moretile-after-dark-P.png` read). The three tiles above it are 109px, the first group 79px. |
| Calendar late ring "14px, 11px on a phone" | Narrowed. Measured box 12px at 481 and up, 11px on a phone (was 9). |
| Calendar legend "also shows on a phone" | Confirmed in the DOM (group, 63px tall, two lines); it sits below the month so it is below the first fold at 390x844. |
| "+N" not clipped (spec checks only above 480px) | Not covered at 390: composite `ba-cal-light-P.png` shows "+" cut to a bare plus on Dec 13 and 14. |
| Door plates: "no door navigated away; every door has a plate" | Confirmed for Messages at 1440 dark (composite read); the placeholder "Nothing to track here yet" is gone (BEFORE true, AFTER false). Split, Make it yours, 1180, light: composites saved, NOT read. |
| "1 of 5 replied" wording | Not verified. |

## Measured (AFTER unless stated)

- Tap boxes: smallest plan tile 113x74 (1440), 105x74 (1180), 176x74 (820), 79x79 (390); Open key 123x58. All at or above 44px.
- Overflow: no clipped tile key on Brunch, Couples Trip, Wedding at 1440 and 390.
- Heading hierarchy: H2 "Your plan" 32px, H3 groups 15px; the plate's "Start to finish · 1 of 4 done" is an H2 at 12px (same BEFORE).
- Selected ink on tile: 6.43:1 dark, 4.66:1 light (passes 4.5 by 0.16); light bar 2.02:1 (owner exception, floor 2.0).
- Subtitle: BEFORE two lines ("amber needs you, green is done"), AFTER three at 1440, four at 1180 and 390; at 1180x820 the page scrolls (last door bottom 937, vh 820, scroller `.app` 1086 over 764), reachable.
- Count wording: Brunch says "1 of 11 sections done"; the board says "5 of 12 handled".
- Calendar: "Today · Tue, Dec 15 · 1 days" (grammar) on the built month.
- Not on any board: the Couples Trip list ("Going", "Who's going", "Meals", "Bookings", "Days"); TP1 (twelve trip keys) was not compared.

## Ranked fix list

1. (a) Phone More tile: assert at 390 every tile in the plan list has the same width and the More tile height is at most 120px. Red-proof: restore the `350px 0 0 0` collapse (the extras group grid).
2. (a) Legend truth: assert each legend phrase against a real tile's computed look (if the sentence says "pressed in", the done tile's first shadow layer must be inset). Today `theStatusWordsHaveOneSource` passes (I ran it and red-proofed it) while the phrase is false: it checks that words come from one table, not that they are true. Then (b) owner ruling on done raised vs pressed (board: pressed), then fix the words in `statusLegend.js` once.
3. (a) Subtitle to one line at 1440 (board: "5 of 12 handled · the lit key needs you"); move the five-part legend to a footnote or the rail. Machine check: subtitle height under 24px at 1440, 390.
4. (a) Phone calendar "+N" not clipped at 390 (the spec guards only above 480px). Red-proof: narrow `.cal-dots`.
5. (b) Tool-door plates (Messages, Split, Family, Co-hosts, Ask, Stuck?, Settings, Pass): owner chose "like the Space plate"; builder left a state word and live lines to the owner. Then (a) spec: each plate has a kicker or at least one live line.
6. (b) The done cue is a 7px dot; leaders use a 16px status glyph with a word (Plane, Remote). Owner ruling.
7. (a) "1 days": plural rule.
8. (c) Real device: iPad rotation of the tile list, VoiceOver on the legend group, WebKit.

## What I ran

- Builds: AFTER (`bafab878a`) and BEFORE (`92a16f5e5`), each once. `capture.mjs` ONLY=plan, types, plates, cal, boards, phone, reach; `measureStates.mjs`; `moreTile.mjs`; `renderBoards.mjs`. 47 plus 6 measure cells, 112 or more images; I read: ba-plan-dark-D, ba-plan-light-IL, ba-plate-Messages-dark-D, ba-cal-light-P, ba-planlist-dark-P, sidebyside-board YP1-D, CL-D, YP1 (phone), moretile-after-dark-P, and the five board renders.
- Vitest: `theStatusWordsHaveOneSource`, `statusColorsAreTokens`, `statusIsOneSetOfTokens`: 11 of 11 passed. Red-proof: a literal 'Needs you' appended to `planDoors.js` made "neither consumer restates a status word as a literal" fail (1 failed, 2 passed); reverted, 3 of 3 passed.
- Playwright (`pwslot.sh`, `PWSLOTS=3 PWWORKERS=2`, desktop project, retries 0): planListsMatch, everyDoorHasAPlate, theCalendarHasALegend, doneLooksDone 4 failed (known-red doneLooksDone), 65 passed; see "Spec block".

## Spec block (ran)

AFTER build, `PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/planListsMatch.spec.mjs e2e/everyDoorHasAPlate.spec.mjs e2e/theCalendarHasALegend.spec.mjs e2e/doneLooksDone.spec.mjs --project=desktop --retries=0`: summary line "4 failed, 65 passed (10.4m)" (log: `specs-after.log`). The 4 failures are `doneLooksDone` D1 and D3 at 390 and at 1194, all on the known-red list (doneLooksDone x4). `planListsMatch`, `everyDoorHasAPlate` and `theCalendarHasALegend` all passed, and so did the `planListsMatch` press cells that the known-red list names ("selecting a tile presses it in" x4 did not fail here). The specs are green while the legend sentence is false and the phone More tile is 350x350: neither is asserted. Not run: the rest of the regression suite, so no new-failure comparison beyond these four files.

## Not verified

Real devices, WebKit, VoiceOver, the 1024 to 1179 widths, the iPad portrait list beyond one composite, Split / Make it yours plates and 1180 and light plate composites (saved, not read), the other events' calendars, the `1 of 5 replied` wording, TP1 board, the "needs you" amber tile state (no seed produced `is-now`).

## Leaders scan (no earlier recorded scan for plan tiles; Mobbin, web, generic queries, 12/15)

Queries: "project management app sidebar with selected item highlighted and status dots"; "calendar month view with color legend". Opened images:
[Plane work items](https://mobbin.com/screens/b274b760-5c97-4900-ae57-115489320c86), [Remote projects](https://mobbin.com/screens/19fa0c99-c72d-4373-a8e8-7bb3edc5cdc5), [Contra projects](https://mobbin.com/screens/69017bbe-1c38-4e71-9d95-61ec8d0f9952), [Evernote calendar with its color key](https://mobbin.com/screens/695b00bd-db7a-4464-859d-dffdda487a5d), [Givingli calendar, left bar on selected nav](https://mobbin.com/screens/01787c6e-d49d-42c9-bf7e-b336c4dfa5f0), [Canva content planner](https://mobbin.com/screens/9365097b-5d44-4039-a0b0-ee05b3f80b4f).

Properties scored against: P1 one unmistakable selected state; P2 status is a separate channel from selection (a dot or a chip with a word); P3 the key sits beside the marks it explains and no mark is color alone (Evernote lists each calendar with swatch and word); P4 one list in every place the list appears.

## Board facts (read, canvas boards rendered headless; boards are dark only, no light board exists)

- YP1-D, YP1-IL, YP1-IP, YP1 (phone): the board draws DONE tiles pressed in (Date, Venue, Guests, Money, Calls) and the lit/selected tile raised with a blue line under it; the phone board's subtitle says "5 of 12 handled · pressed in means done". The desktop board has no legend line and no left bar.
- CL-D / CL-IL / CalMonth: the board's calendar key is one sentence, "A dot is a step due that day; grey is done. The ring is the day." No late ring, no amber on the board.

## Measured so far (AFTER, Brunch, Dec 15 clock; `measure-plan.keep.json`)

- Done tile (Date) first box-shadow layer is an outer drop shadow (raised); BEFORE it was `inset` (pressed). The selected tile (Food) is `inset` (pressed) with a left bar. So the shipped look is the INVERSE of the board's on both cues.
- The Your plan subtitle AFTER reads: "1 of 11 sections done · blue bar = the one you're looking at · blue line under it = Next, what the plan does next · amber = needs you · grey = open, still to do · green = done, pressed in". It wraps to three lines at 1440 and says done is pressed in. FALSE: no done tile is pressed in; `STATUS.done.note` in `hostv2/src/statusLegend.js` and the comment in `planDoors.js:14` still say it.
- Label ink contrast AFTER, selected tile: dark 6.43:1, light 4.66:1 (accent ink on the carved tile; passes 4.5 by 0.16). Unselected labels 13.5:1 dark, 14.6:1 light; done 10.2:1 dark, 10.6:1 light.
- Tile boxes: smallest 113x74 (1440), 105x74 (1180), 176x74 (820), 79x79 (390): all at or above 44px. No clipped keys on Brunch.
- Plan page headings: H2 "Your plan" 32px, H3 15px group headings, but the plate's "Start to finish · 1 of 4 done" is an H2 at 12px (pre-existing, same BEFORE).
- Count: the page says "1 of 11 sections done" for Brunch; the board's "5 of 12 handled".
- Wide layout shows all 21 tiles with no More tile; the phone list is 15 tiles then More.

Files: `hostv2/review-artifacts/score-plan-tiles/` (`capture.mjs`, `renderBoards.mjs`, `measureStates.mjs`, `ba-*.png` BEFORE|AFTER, `board-*.png`, `plan-*`, `rail-*`, `measure-plan.keep.json`).
