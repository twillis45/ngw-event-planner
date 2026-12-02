# Flip triage (#417, flip-defaults-unpinned)

The new shell and part pages are the default (owner, 12/1/2026). This note tracks
the specs that fail on the unpinned default and the bucket each one lands in:
(a) old-view behavior that is intentionally gone: pinned to ?shell=old / ?parts=old,
with a named new-view equivalent; (b) a real gap in the new views: fixed red-first;
(c) a different locator for the same behavior: locator changed, assertion kept.

## Baseline (local, desktop project, 52591bde)
1399 passed, 137 skipped, 895 failed across 241 specs.

## Attribution (desktop, the failing tests only)
- parts=old pinned (new shell on): 423 of 895 still fail (pass covered 1008 of 1089 tests before a container restart).
- shell=old pinned (new part pages on): 614 still fail (12 of them passed unpinned: new-shell-only checks).

Of the 895:
| Fixed by | Tests | Reads as |
|---|---|---|
| shell=old only | 255 | shell-caused |
| parts=old only | 436 | parts-caused |
| either pin | 38 | needs both new views together |
| neither pin | 166 | need both pins, or fail in the shared helpers either way |

## Heavy shell specs (desktop)
| Spec | Bucket | New-shell coverage |
|---|---|---|
| oneLitButtonOnTheBoard | (c) the shell's action slot counts as the hero | same spec, all states × themes |
| oneLitButtonOnTheBoard, Wanda "under the pick row" | (a) ?shell=old | theNewShellKeepsEveryFeature: one primary; deciding says so with Undo |
| oneLitButtonOnTheDay | (c) via goToStage | same spec |
| aShortLandscapeFitsEveryAsk, answers | (c) the new shell must show no fold; the limit is the screen | same spec |
| aShortLandscapeFitsEveryAsk, fold handle | (a) ?shell=old | theShellHasFourTabs :40, :47 |
| foldAtTheFoot | (a) ?shell=old | theShellHasFourTabs :40, :47 |
| aTallIPadGetsItsOwnBoard | (a) ?shell=old&parts=old on the 25 failing rows; the ribbon and "Who’s confirmed" rows pass on the new views and stay unpinned | new: theIpadShellHasASidebar "fill the screen between them", "centered in the pane"; theIpadPortraitShellHasAMenu "equal gutters" |

## Bucket (b), fixed
- ?elegant=0 in dark: the shell's action slot lit the ask (ruling 31). The stagewrap
  carries data-plain; the slot wears the plain hero's dark soft tier. Red first: 3 rows
  of oneLitButtonOnTheBoard ("Plan with $2,400", "Mark as locked in", "Plan with $12,000").
- 13" iPad upright: the question sat 40 / 122 in the pane. Held upright, the measure
  centers. Red first: "at 1024x1366: the question sits centered" read 40 / 122.

## Red-proofing (fault injected into a copy of the build, then removed)
| Rows | Fault | Result |
|---|---|---|
| sidebar "fill the screen between them" (4) | pane margin-right 40px | 4 red |
| upright pane "equal gutters" (3) | hero margin-left 70px | 3 red |
| "centered in the pane" (1) | measure margin-inline 0 | 1 red |
| board lit, empty / under way, light (4) | a sidebar row wears --cta-grad | 4 red ("Your plan" outside the hero) |
| board lit, dark ?elegant=0 (3) | the slot lit in dark | 3 red |
| short landscape answers (12) | the answers pushed 900px down | 12 red |
| short landscape answers under the sign-in row (12) | the same fault, in a copy of the synctest build served on its own port (PW_SYNCTEST_PORT) | 12 red; clean before and after, 12 green |

## Helper fixes, verification
Re-running the 895 (plus whatCouldGoWrongHasItsPage from main) with clusters 1–4
fixed, after merging main at 1572251a. Resumable: scratchpad attrFix.sh, one log per chunk.

Result (desktop, helpers at 073cbf2f): 327 passed, 18 skipped, 722 failed. Failures stopping
in fixtures.mjs fell from about 230 to a handful. Chunk 0 ran before the heavy-spec edits
(6ae21b3c); re-run on the current build, aShortLandscapeFitsEveryAsk, oneLitButtonOnTheBoard,
oneLitButtonOnTheDay and foldAtTheFoot are 95 / 95 green, so the residue is 710.

| Group | Residue | Of which wait on .sheet / #sheet-title | Heaviest specs |
|---|---|---|---|
| Sheets & part pages | 488 | 206 | aSheetFillsTheColumnAndTheScreen 21, theNavigationPackage 12, everySectionHasADisplayHeadline 10, instacartStepsTheList 9 |
| Vendors | 93 | 46 | whereThisVendorStands 19, theVendorDetailOpensInGroups 8, moneyHasOneOwner 5, vendorCostHasCents 5 |
| Board / ask / hero | 65 | 27 | boardMatrix 14, nextStepIsTheQuestionAndAPanel 5 (baseline), oneUndoAndAnHonestQuiet 5, whatSurvivedTheRetirement 5 |
| iPad / landscape | 45 | 2 | aTallIPadGetsItsOwnBoard 25 ((a), to pin), theTouchFrameIsFullBleed 8, anIPadTurnedMidSessionReLaysOut 7 |
| Day / After | 19 | 4 | aMultiDayTripIsHeardAtCreation 4, helperConfirm 3, seatingAndRainBaseline 3, theDayBeforeHasTheWeather 3 |

Groups are assigned by spec name. The largest single cause (285 rows) is spec bodies that
still wait on the old part page's .sheet / #sheet-title; the part page is [data-parts-kit].

## Shared-layer clusters (by the fixtures.mjs line each failure stopped in)
1. sheetSettled, 113: a part page is [data-parts-kit], not .sheet. (c)
2. goToStage, 68: the new sidebar's places replace the menu's .navseg-b. (c)
3. openSectionByName / openMenuDoor, 21: at 834 the pane's sidebar is inert until [data-shell-menu] opens it. (c)
4. Checklist helpers, 32: the checklist part page reaches every step through ⋯ > "Every step on one page". (c)

## Bucket (a), done
The explicit old-view rows now name ?parts=old / ?shell=old: eachPartHasItsPage,
groupAHasItsPages, theChecklistHasItsPage (old-shell rows also ?shell=old, beside
their "new shell" rows), theDayTheRoomAndTheSeatsHaveTheirPages (?parts=old only),
theIpadPortraitShellHasAMenu and theIpadShellHasASidebar (negative controls, ?shell=old),
aTallIPadGetsItsOwnBoard (25 rows, ?shell=old&parts=old; 38 / 39 green after the pin).

Not the flip: aTallIPadGetsItsOwnBoard:352 (the weather in the tall header) fails on
12/2 on the new views and on ?shell=old&parts=old alike, so it is outside this triage.

## Sheets & part pages (this session; vendors, board, iPad and Day/After are on sibling branches)
In progress. fixtures.mjs gains partSurface(page) / partTitle(page): the open part page
([data-parts-kit], not under a card) or the guests kit under the new default, the .sheet
under ?parts=old. The 83 specs in this group that wait on .sheet / #sheet-title had
`.locator('.sheet').last()` → partSurface and `.locator('#sheet-title')` → partTitle
mechanically; no assertion changed. Run: scratchpad sheetRun.sh (resumable chunks).
Where a part page keeps the old sheet one tap down (Food's "The list" opens the old
food sheet), the spec takes that tap; listed per spec below as each one lands.

## The e2e build guard (12/2)
hostv2/e2e/e2eBuildGuard.mjs, wired as globalSetup in playwright.config.mjs (the webkit
configs inherit it): before any test, it fetches the served entry bundle and stops the run
with "Built without e2e:build: …" when e2e-mock.invalid is not in it. Red first: on a plain
`vite build` served locally, the tall-header weather row failed late as "element(s) not
found" and the run carried on; with the guard the same run stops at startup, named. On the
e2e:build bundle the row passes. CI builds with e2e:build before every job that runs these
configs (checks.yml e2e and webkit-critical, webkit-full.yml).

## iPad / landscape and Day / After (branch flip-triage-ipad-day)
Desktop project, run on its own. aTallIPadGetsItsOwnBoard belongs to the triage session and is not touched here.

| Spec | Rows | Bucket | What changed | New-view coverage |
|---|---|---|---|---|
| theTouchFrameIsFullBleed, touch and mouse frames | 8 | (a) ?shell=old | The rows measure the old 200px rail as the inner layout. `open()` takes the query; these rows pass `?elegant=1&shell=old`. | Same spec, new rows "new shell, touch" (6) and "new shell, mouse" (2): the same frame, corner and inset checks, with the sidebar at the frame's inner left edge and the pane running to its inner right edge. |
| anIPadTurnedMidSessionReLaysOut | 6 | (c) | The seed waited on the first `h2`, which in the new shell is the pane's hidden title. It now waits on the board's question, `h2.ask`. Assertions unchanged. | same spec |
| aTabletTurnsWithoutLosingItsPlace | 2 | (c) | The same `h2` wait, and `measure` read the first `h2` as "the board's question". It now reads `h2.ask`. A hidden title would have measured at 0,0 and passed whatever the question did. | same spec |
| helperConfirm | 3 | (c) | The Space part page lists each helper. The row opens the sheet's own helper section, where the `.helper-confirm` chip is (`openHelpers`). | same spec |
| theDayBeforeHasTheWeather | 3 | (c) | The day-before card is on the board under the question. In the new shell, Next step shows the question alone and the board lives in Your plan, so `boot` opens Your plan. The "no forecast" row now proves the card is absent where the board actually is. | same spec |
| seatingAndRainBaseline, Who sits where | 3 | (c) | Who sits where is a part page. The surface this baseline characterizes (every name and table, tap a name then a table) is its ⋯ › "Seat people, table by table", one tap down (`openSeating`). Every line is unchanged. | same spec |
| aMultiDayTripIsHeardAtCreation | 4 | (c) | Space's dates line and its "Change" link are on the Space sheet, ⋯ › "Everything on one page". "Change" opens the Date & time part page, which holds the sheet's own From / To editor. The checklist's "no row asks for the date" check now reads the whole list (`openAllPhases`). Against the part page it had been reading no `.sheet` at all. | same spec |

Red-proofing (fault added to a copy of dist's CSS, then restored; clean before and after):
| Rows | Fault | Result |
|---|---|---|
| new shell, touch / mouse frame (8) | `(pointer: coarse) .stagewrap{border-radius:12px}` and pane `margin-right:40px` | 8 red (6 corners, 2 pane edge) |
| aTabletTurns "the board's question is on screen" (2) | `.hero h2.ask{top:3000px}` | 2 red |

Also this group's, by the triage session's assignment (12/2), so the other sessions skip them:
everyWideBoardKnowsItsEventAndStages 7, theStatColumnStandsBesideTheQuestion 8, theRailIsTheList 5,
railCollapse 1 (wide / landscape layout); theDinnerInsideTheTrip 8, theTripDetailsDraft 4,
groupTripRowsLandRight 4, theHelperEmailSaysWhatItDoes 3, theTripDetailsPostToEveryone 1,
aGroupTripIsItsOwnPlan 1 (Day / After / trip). Re-measured on an e2e:build bundle after merging
852ece2 and the guard: same 42 red, and batch 1's specs still green.

### The whole checklist beside the sidebar (fixtures.mjs, toWholeChecklist)
From 1024 wide, ChecklistPartPage docks the step up next beside the list: a sheet titled with
that step, holding its Up next card and no step rows. toWholeChecklist's early return treated
that card's action as the whole list being open, so checklistStepAction, checklistActionByTitle,
openChecklistStep, openAllPhases and checklistText searched one step. Negative checks on the list
could pass with nothing behind them, including batch 1's aMultiDayTrip "no row asks for the date",
which now reads all 13 steps. The early return now needs a step row, or the Up next action in a
sheet titled "Your checklist". Otherwise it takes ⋯ > "Every step on one page", as before.

| Spec | Rows | Bucket | What changed |
|---|---|---|---|
| groupTripRowsLandRight | 4 | (c) | The fixture fix (3). "Reserve the group dinners" reads partTitle(page): a part page's title is h1.lt, not #sheet-title. |
| theHelperEmailSaysWhatItDoes | 3 | (c) | The fixture fix alone. |
| theTripDetailsDraft | 4 | (c) | The fixture fix. partTitle(page), not partTitle(sheet). The ticked step row is read on the whole list (openAllPhases, checklistRow), because the part page has no .frow rows. |
| theTripDetailsPostToEveryone | 1 | (c) | The ticked row is read on the whole list, as above. |
| aGroupTripIsItsOwnPlan | 1 | (c) | The calls are read from [data-parts-kit="calls"]. From 1024 the first call opens beside the list as a card, and partSurface is that one card. |

### Batch 3: wide / landscape and the dinner inside the trip
| Spec | Rows | Bucket | What changed | New-view coverage |
|---|---|---|---|---|
| everyWideBoardKnowsItsEventAndStages | 7 | (a) ?shell=old | These rows check the old rail's four stages and title block. | Same spec, 7 "new shell" rows: the sidebar's four places, the event's name at its head, and a place tap, at all six widths; the name stays across places at 1440. |
| theStatColumnStandsBesideTheQuestion | 8 | (a) ?shell=old | Ruling 26's board (stat column beside the question, fold handle at the foot) is the old shell's. | theIpadShellHasASidebar "Next step is the sidebar and the question" (owner option B, 12/1), nextStepIsTheQuestionAndAPanel, aShortLandscapeFitsEveryAsk. |
| theRailIsTheList | 5 | (a) ?shell=old&parts=old | These rows check the old sheet's "‹ Sections" and Close beside the old rail. | Same spec, 5 "new views" rows: the part page's back control is 44 px both ways, there is no "‹ Sections", and the sidebar shows "Icons only" from 1024. |
| railCollapse, the rail does not drift | 1 | (c) | The walk skips the sidebar's head group (plan name, Search). Search opens the palette, whose scrim swallowed the next tap, the same reason the spec already skipped the old rail's last group. | same spec |
| theDinnerInsideTheTrip | 6 | (c) | The trip and dinner cards are on the board, which is Your plan in the new shell (`toBoard`). Space's dates and its Your days row are on its sheet, ⋯ › "Everything on one page" (`wholeSheet`). | same spec |
| theDinnerInsideTheTrip, the Spread and "decided" | 2 | open: needs a ruling | For this trip the Food part page opens on "How is the food happening?", and PartPage hides ⋯ while a question shows. So the food sheet (the Spread's two layers, Your choices) can't be reached until the host answers. The trip Spread isn't in test/partFeatureMap.json. | Either (b), show ⋯ beside a question, or (a), pin these 2 rows to ?parts=old. |

Red-proofing (fault added to dist's CSS, then restored):
| Rows | Fault | Result |
|---|---|---|
| wide board, new shell (7) | `[data-shell-place="after"]{display:none}` | 7 red |
| rail list, new views (5) | `.gk .backbtn{height:30px}` | 5 red |

Combined run of the 17 specs this group touched, on an e2e:build bundle: 120 passed, 2 failed (the two open rows above).

### Bucket (b): a part page keeps ⋯ while it asks its question (ruling 12/2/2026)
src/guestsKit/PartPage.jsx hid ⋯ whenever the page asked a question (`acts = !question && …`).
For a trip, Food asks "How is the food happening?" first, so the whole sheet (the Spread's two
layers, Your choices) could not be reached until the host answered. ⋯ now shows beside the
question. It is the same quiet header button as on a page without one, and the answer stays the
one lit action.

Red first, then green:
- partEveryFeatureHasAHome: new rows food-trip-spread and food-trip-choices. Their reach is
  the condition that shows ⋯, so the map catches a question walling them off again. Red: 2 rows
  unreached. Green: 4 / 4.
- theDinnerInsideTheTrip: the Spread and "decided" rows, plus a new row: "while Food asks its
  question, ⋯ stays, quiet, and opens the whole sheet with the Spread" (the answer is the one
  lit button). Red: 3. Green: the spec is 12 / 12.

Nothing else moved. 25 part-page and one-lit-action specs (food, venue, money, date, space,
seating, checklist pages; oneLitButton*, thePrimaryIsLit), run on the same commit with and
without the change: 343 passed, 55 failed, 4 skipped on both. The failing sets are identical.
The 55 belong to the sheets / board groups' residue.

Screens for the owner (Food asking its question, ⋯ in the header):
- docs/flip-triage/food-question-more-390.png (phone, 390x844)
- docs/flip-triage/food-question-more-1194.png (iPad landscape, 1194x834, beside the sidebar)
