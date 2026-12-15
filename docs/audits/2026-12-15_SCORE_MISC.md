# Independent score: plan tiles, door plates, calendar legend, status legend (December 15, 2026)

Scorer is not the builder. Scoring only: no product source changed. Code scored: `origin/neu-preview` at `bafab878a`. BEFORE = `92a16f5e5` (parent of the first 12/15 plan-list commit `dfe6d6953`). Owner bar this go-round: 8.0 ships to preview.

## STATE AT PUSH (12/15 13:40, partial, will be re-pushed)

Scored so far (PROVISIONAL, measured below, not final):

| Item | State | Provisional score |
|---|---|---|
| 1. Plan list and rail tiles | measured at 4 sizes x 2 themes, BEFORE and AFTER; event types and the board compare still running | AFTER about 6.5, BEFORE about 7.0 against board YP1-D / YP1-IL / YP1-IP / YP1 / NV1-D |
| 4. Plan page status legend | MEASURED: the sentence says "green = done, pressed in"; the done tile is NOT pressed in (see below) | FAIL (false claim) regardless of score |
| 2. Door plates | screenshots captured (capture.mjs `plates`), not yet read or measured | not scored |
| 3. Calendar legend and one status source | screenshots captured (`cal`), not yet read or measured | not scored |

Runs not done: the specs on the AFTER build through `scripts/pwslot.sh` (planListsMatch, everyDoorHasAPlate, theCalendarHasALegend, theStatusWordsHaveOneSource, doneLooksDone) and the known-red name comparison; `measureStates.mjs` (state-cue contrast, both themes); reading the plate and calendar composites; the leaders-property table (leaders scan done, see below); corrections table; ranked fix list.

Resume (node 20 is at `/Users/toddwillis/.local/node20/bin`; the brew node is broken, dyld simdjson):
```
git fetch origin; git worktree add --detach <path> origin/neu-preview   # AFTER
git worktree add --detach <path2> 92a16f5e5                              # BEFORE
# symlink node_modules and hostv2/node_modules from the verify-money worktree in both
cd <path>/hostv2; AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build   # one build at a time, load < 8
E2E_BASE=1 npx vite preview --port 5733 --strictPort --host 127.0.0.1       # AFTER ; BEFORE on 5734
# boards: fetch project/<ID>.dc.html and artifact-type/dc-runtime.js (as support.js) from canvas Xs2NMYKQ9LpKQv4iwF2nUv with read_file paths
BOARDS_DIR=<dir> OUT=<this dir> node renderBoards.mjs YP1-D:1440x900 NV1-D:1440x900 CL-D:1440x900 YP1-IL:1180x820 CL-IL:1180x820 YP1-IP:820x1180 YP1:390x844 CalMonth:390x844
ONLY=plan|types|plates|cal|boards OUT=<this dir> BOARD_DIR=<this dir> AFTER=http://127.0.0.1:5733/ngw-event-planner/hostv2/ BEFORE=http://127.0.0.1:5734/ngw-event-planner/hostv2/ node capture.mjs
AFTER=... OUT=... node measureStates.mjs
```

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
