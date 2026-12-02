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
aTallIPadGetsItsOwnBoard (25 rows, ?shell=old&parts=old; 39 / 39 green after the pin).

Correction (12/2): aTallIPadGetsItsOwnBoard:352 (the weather in the tall header) is not a
date bug. The local builds from 03:22 on (dist, dist-mine, dist-sync-mine) were made with a
plain `vite build`, not `npm run e2e:build`, so REACT_APP_API_BASE_URL was not baked in,
isWeatherConfigured() was false, and no weather could show. Rebuilt with e2e:build, the spec
is 39 / 39. The verification run above used that build, so its residue is inflated by every
spec that needs the API base; the sheets group is being re-run on the correct build.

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

## Bucket (b): the borrowed playbook (handed over from the vendors helper)
The checklist part page showed a borrowed playbook's steps without saying they were
borrowed; only the old tasks sheet carried the note, and partFeatureMap had no row for it.
Red first: the new row checklist-borrowed failed partEveryFeatureHasAHome ("the part pages
reach every feature"), and borrowedPlaybook "a town hall is told whose playbook it is using"
failed on the new default (element(s) not found). The page now renders the old sheet's own
sentence (.borrowed-note) under the headline, at every width, split or not. Green:
borrowedPlaybook 4 / 4 (desktop, mobile), theChecklistHasItsPage 48 / 48, unit 255 / 255.

## oneDoorToTheTablesAndOneMoneyWidth #18 (handed over)
(a) + a new-view row. The old Space sheet's seat check (± on Space until a guest says yes,
then a door) is pinned ?parts=old. On the part pages Space never carries the ±: its Tables
row ("Set on Who sits where", N tables · your number / our estimate) opens Who sits where,
where the ± is. New row "#18, part pages: …" (desktop and mobile green). Red-proofed: the
Tables row hidden in a copy of the build → red; clean → green. #62 (money width) stays with
the vendors helper.

theIpadPortraitShellHasAMenu and theIpadShellHasASidebar (negative controls, ?shell=old).

## Vendors group (desktop), flip-triage-vendors-board
Spec set: the 31 specs named for vendors, money, deposits, contracts, bookings and
sponsors (the triage's own name list was not in the repo, so this set read 74
failing rows, not 93). Run on the e2e build (`npm run e2e:build`; note that
`scripts/hostv2-artifact.mjs --check` rebuilds dist without the mock API and
turns the vendor-brief specs red, so rebuild after running it).

Result: 73 rows in scope, 72 green, 1 handed on. Re-run of the set: 120 passed, 1 failed.

| Bucket | Rows | What |
|---|---|---|
| (c) | 70 | The card list is one tap down: `openVendorCards` (part page ⋯ "Everyone, card by card"); the money sheet likewise, `openMoneySheet` (⋯ "Everything on one page"); `openPartMore` for any part page's ⋯ row. From 1194 an opened card is its own column, so loops address cards by data-vid and the saved line is the part page's `[data-done]`. The reconfirm banner lives on Your plan. `toWholeChecklist` mistook the docked up-next card for the whole list (fixed; 26 more rows green across the 24 specs that use it, none newly red). |
| (a) | 1 | vendorDeskPanel "detail BESIDE its face" pins ?parts=old. New view: aDockedCardReadsCleanly :44, groupAHasItsPages :237. |
| (b) | 1 | ?demo=1's open bar sat on the phone shell's tabs (Next step, Your plan, The Day). It now sits above them. Red first: theDemoBarClearsTheTabs (new, self-pinned 390) listed the three tabs. |

Added after: theDemoShowsWhatItSays, 5 rows (c), vendor cards on the demo plan via
`openVendorCards`. After merging flip-triage-sheets (ee8a395), on `npm run e2e:build`:
the set plus theDemoShowsWhatItSays and theDemoBarClearsTheTabs, 130 passed, 0 failed.

Handed on (not vendors), now in the sheets session's hands:
- oneDoorToTheTablesAndOneMoneyWidth #18 (Space → Who sits where): green after the merge.
- borrowedPlaybook: a checklist spec. Likely (b): the "borrowed playbook" note (grounding doctrine, "not optional") renders only on the old tasks sheet; the checklist part page shows borrowed steps without it, and partFeatureMap has no row for it.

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

## Board / ask / hero group (desktop), flip-triage-vendors-board
Scope, by the triage session (12/2): board, hero, ask, undo/quiet, nextStep, lit and
primary specs. Measured on `npm run e2e:build` after merging flip-triage-sheets (ee8a395):
88 rows in scope. Now: 79 green (aDateChange kept after the ipad-day merge), 9 handed on. The scope's 21 specs re-run: 146 passed
before the last spec moved, and nothingKnownIsAskedAgain is 10 / 10 after it.

| Bucket | Rows | What |
|---|---|---|
| (c) | 58 | The hero's one lit button is drawn into the shell's action slot, `[data-shell-cta]` (new fixture `heroButtons`): boardMatrix loop-advance, oneUndoAndAnHonestQuiet, theBoardPackage, noHeroDeadEnds, aLateStep, aBundleHero, theBudgetAskSaysItInFewWords (its cue-ring room is measured against every clipping ancestor). The board lives in Your plan (Next step is the question alone): theBoardPackage 3 and 6, oneBoardOneCount, theLowerBoardReadsAsRows, theVenueIsAskedOnce, noSmallCapitals "Then, in order", confirmEveryBooking's banner. Calls, the checklist, money, Space and the vendor cards reach their old sheets by the part page's ⋯ (`openPartMore`, `openMoneySheet`, `openVendorCards`): boardMatrix, nothingKnownIsAskedAgain, aCashBar, theVenueCall, quietTextStillReads, theRoomsReach. |
| (a) | 17 | Pinned with new-view equivalents: boardMatrix "option-row hero NAMES THE ACT" 3 (?shell=old; theNewShellKeepsEveryFeature :64, :80, aQuestionShowsItsAnswers :25); aQuestionShowsItsAnswers 3 (?shell=old; the same, aShortLandscapeFitsEveryAsk); nextStepIsTheQuestionAndAPanel negative controls 3 (?shell=old; the spec's own new-shell rows); theBoardPackage 1 and 7, 2 (?shell=old; theShellHasFourTabs :32, :47, :64); theBoardPackageFollowUps 1, 3 (?shell=old; theIpadShellHasASidebar, theShellHasFourTabs :82); theLowerBoardReadsAsRows 1440 hero grid 1 (?shell=old; nextStepIsTheQuestionAndAPanel); theVenueIsAskedOnce "Currently: …" 1 (?parts=old; eachPartHasItsPage :239, :247); statColumnChips 1 (?shell=old; as theStatColumnStandsBesideTheQuestion). |
| (b) | 3 | The budget question's T2 rules keyed on `:has([data-budget-plan])`, a button the new shell draws outside the hero; they also key on `[data-budget-fig]` now (red first: theBudgetQuestionWearsT2, 2 rows, "balance"). On the phone the shell's tabs, saved line and action slot were before `.app` in the document, so a screen reader and Tab met "Plan with $4,000" before the question; they now follow it, the screen unchanged (red first: theRoomsReachTheBudgetScreen "BETWEEN THE ESTIMATE AND THE BUTTON", 34 vs 272). |

Handed on:
- To the sheets session (food, date and checklist pages): theSpreadCountsWhatTheHeroCounts 3,
  whatSurvivedTheRetirement 2, theMenuHeroRollsToTheNextQuestion 1, noSmallCapitalsOnTheBoard
  "Food & drinks" headings 2, theBoardPackageFollowUps 5 (Dietary needs) 1.
- aDateChangeIsUndoneNotConfirmed 1 stayed here: after merging flip-triage-ipad-day (the ⋯
  beside a question, 2c47648 / 49b22e7) it is (c), Date & time's ⋯ "Everything on one page"
  and the part page's saved line. Green.
- Also to the sheets session, out of scope by name: everyFoodDoorAsksTheRule 8,
  theHostAnswersGuestQuestions 7, theGuestListAsksTheRest 1, theInviteAsksForWhatIsMissing 1,
  theDatePollAsksOnTheInvite 1, addSeveralItemsAtOnce 4, taskOwnership 4.
- The iPad session's, skipped: everyWideBoardKnowsItsEventAndStages 7,
  theStatColumnStandsBesideTheQuestion 8.
- The two "without the switch" negative controls (theShellHasFourTabs, theNewShellsNoticesSitInThePage),
  assigned here 12/2: each is now "with ?shell=old you get the old bar / the titled toast",
  plus a new test that with no switch the phone has the four tabs / the note in the page.

Red-proofing, board (fault in a temporary build, then removed; clean rebuild 62 passed):
| Rows | Fault | Result |
|---|---|---|
| "without any switch" defaults (2) | the shell defaults to old with no switch (`shell === 'new'`) | 2 red |
| heroButtons and the slot (oneUndo, theBoardPackage 2, noHeroDeadEnds, aLateStep, aBundleHero) | `[data-shell-cta]{display:none}` | 14 red |
| theBudgetAskSaysItInFewWords (2) | the same | green at first: it read the hidden button's text. It now asserts the button is visible; 2 red |

### Sheets residue (12/2, ee8a3953, e2e:build, desktop)
85 specs (the 83 plus theHostAnswersGuestQuestions, addSeveralItemsAtOnce and taskOwnership handed over; four other handovers were already in the 83): 228 passed, 23 skipped, 286 failed in 71 specs; 14 specs fully green. Cause is read from each failure's first error, so it is a first sort, not a verdict.

```
TOTAL 286
   145  old sheet content not on the part page
    48  assertion value
    38  text differs
    38  timeout waiting on a control
     9  geometry probe found nothing
     8  element missing

 13 theDestinationToolkitIsWhatThePassSells  [assertion value 13]
 12 theNavigationPackage  [assertion value 5; geometry probe found nothing 3; element missing 2; timeout waiting on a control 2]
  9 instacartStepsTheList  [old sheet content not on the part page 8; text differs 1]
  8 everyFoodDoorAsksTheRule  [old sheet content not on the part page 6; element missing 2]
  8 nothingIsLostToTheAccountRefresh  [assertion value 8]
  8 nothingKnownIsAskedAgain  [text differs 7; old sheet content not on the part page 1]
  8 oneRecordForWhoBrings  [old sheet content not on the part page 3; timeout waiting on a control 3; geometry probe found nothing 2]
  8 repastCommunityAttribution  [old sheet content not on the part page 8]
  8 theBarIsOnEveryFoodTab  [old sheet content not on the part page 6; text differs 2]
  8 theBoardPackage  [timeout waiting on a control 6; assertion value 1; old sheet content not on the part page 1]
  8 theDinnerInsideTheTrip  [timeout waiting on a control 4; old sheet content not on the part page 4]
  8 whatCouldGoWrongHasItsPage  [text differs 8]
  7 oneLitButtonPerSheet  [timeout waiting on a control 4; old sheet content not on the part page 3]
  7 theNumbersAgree  [text differs 3; assertion value 3; old sheet content not on the part page 1]
  7 theShellListsWearTheFrame  [old sheet content not on the part page 7]
  7 theShoppingRowOpensInPlace  [old sheet content not on the part page 7]
  7 tryFirstSignInToKeep  [assertion value 6; text differs 1]
  7 theHostAnswersGuestQuestions  [timeout waiting on a control 5; old sheet content not on the part page 1; element missing 1]
  6 aFinishedGroupCollapses  [old sheet content not on the part page 6]
  6 everySheetHasAGrabberAndDone  [old sheet content not on the part page 4; text differs 2]
  6 oneFoodPageNoTabs  [old sheet content not on the part page 3; geometry probe found nothing 3]
  6 theProfileFollowsTheAccount  [text differs 4; assertion value 2]
  6 watchPartyMajorEvent  [old sheet content not on the part page 4; text differs 2]
  5 dietaryHoldsTwo  [old sheet content not on the part page 5]
  5 theDemoShowsWhatItSays  [timeout waiting on a control 4; old sheet content not on the part page 1]
  5 theHostChoosesTheInvite  [old sheet content not on the part page 4; text differs 1]
  5 theRailIsTheList  [old sheet content not on the part page 4; text differs 1]
  5 totalSurvivesScroll  [old sheet content not on the part page 5]
  4 theBoardPackageFollowUps  [old sheet content not on the part page 4]
  4 theTripDetailsPostToEveryone  [assertion value 4]
  4 addSeveralItemsAtOnce  [timeout waiting on a control 4]
  4 taskOwnership  [old sheet content not on the part page 4]
  3 aCashBarAsksWhatTheHostStillCovers  [old sheet content not on the part page 2; text differs 1]
  3 bringersComeFromTheGuestList  [old sheet content not on the part page 2; timeout waiting on a control 1]
  3 everyActionIsReallyFortyFour  [old sheet content not on the part page 3]
  3 indoorsOrOutside  [old sheet content not on the part page 2; text differs 1]
  3 mobileTapFloor  [old sheet content not on the part page 1; element missing 1; timeout waiting on a control 1]
  3 noSmallCapitalsOnTheBoard  [old sheet content not on the part page 2; element missing 1]
  3 shoppingTakeaway  [old sheet content not on the part page 3]
  3 theSpaceSheetLeadsWithThePlace  [old sheet content not on the part page 3]
  3 theSpreadCountsWhatTheHeroCounts  [old sheet content not on the part page 3]
  2 aBareCityIsATownNotAPlace  [text differs 2]
  2 aSheetOpensAtItsTop  [geometry probe found nothing 1; timeout waiting on a control 1]
  2 everyInputHasAVisibleLabel  [assertion value 1; old sheet content not on the part page 1]
  2 oneWayBackFromADraft  [old sheet content not on the part page 2]
  2 rankedReorder  [old sheet content not on the part page 1; assertion value 1]
  2 smallLinksAreTappable  [timeout waiting on a control 2]
  2 theInviteAsksForWhatIsMissing  [assertion value 2]
  2 theSmallSheetsSayItPlainly  [assertion value 1; old sheet content not on the part page 1]
  2 wandaHerNight  [text differs 1; old sheet content not on the part page 1]
  2 yourWordsStayWithTheirEvent  [old sheet content not on the part page 2]
  1 aDateChangeIsUndoneNotConfirmed  [old sheet content not on the part page 1]
  1 aChosenCallIsNotACatchUp  [old sheet content not on the part page 1]
  1 aFriendsgivingIsItsOwnPlan  [old sheet content not on the part page 1]
  1 anEditOnTheSecondDeviceStillSyncs  [assertion value 1]
  1 aPlusOneRowSaysWhoItBrings  [old sheet content not on the part page 1]
  1 aTownSuggestsItsMarket  [old sheet content not on the part page 1]
  1 everyDraftHasItsOwnVoices  [old sheet content not on the part page 1]
  1 everySheetKeepsTheCohesionRules  [old sheet content not on the part page 1]
  1 friendsBringTheSides  [old sheet content not on the part page 1]
  1 marketUnderTwoNames  [old sheet content not on the part page 1]
  1 theCalendarRowsAct  [timeout waiting on a control 1]
  1 theDatePollAsksOnTheInvite  [old sheet content not on the part page 1]
  1 theGuestListAsksTheRest  [old sheet content not on the part page 1]
  1 theGuestQrIsAKitSheet  [old sheet content not on the part page 1]
  1 theGuestsKitStaysInHostv2  [old sheet content not on the part page 1]
  1 theInviteDesignDoorOpensTheKit  [text differs 1]
  1 theInviteWearsItsColors  [old sheet content not on the part page 1]
  1 theMenuHeroRollsToTheNextQuestion  [old sheet content not on the part page 1]
  1 theShellHasFourTabs  [element missing 1]
  1 theStartTimeHasTwoEditorsAndOneStore  [old sheet content not on the part page 1]
```
After merging vendors final (2144d9e, d0e8288e) and rebuilding: aCashBarAsksWhatTheHostStillCovers,
theBoardPackage and theDemoShowsWhatItSays are green; theBoardPackageFollowUps keeps 1 (row 5,
Dietary needs). Sheets residue: 267 in 68 specs.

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

### The sheets split (coordinator, 12/2)
By spec, not by row, so no spec file is edited on two branches. A spec goes to the helper when
most of its rows are text-differs or timeouts.
- iPad/Day helper (flip-triage-ipad-day), 54 rows in 11 specs: nothingKnownIsAskedAgain 8,
  whatCouldGoWrongHasItsPage 8, theDinnerInsideTheTrip 8, oneLitButtonPerSheet 7,
  theHostAnswersGuestQuestions 7, theProfileFollowsTheAccount 6, addSeveralItemsAtOnce 4,
  aBareCityIsATownNotAPlace 2, smallLinksAreTappable 2, theCalendarRowsAct 1,
  theInviteDesignDoorOpensTheKit 1.
- Sheets (this branch), 200 rows in 56 specs: food first (instacart, food doors, repast, bar,
  dietary, shopping, bringers, oneRecordForWhoBrings, oneFoodPageNoTabs, totalSurvivesScroll),
  then the values (theDestinationToolkitIsWhatThePassSells, nothingIsLostToTheAccountRefresh,
  theNumbersAgree, tryFirstSignInToKeep, theTripDetailsPostToEveryone), the geometry
  (theNavigationPackage) and the rest.
- Rules: a dietary or allergy fact the old sheet showed directly must be visible on the part
  page (b), never one tap down. A value mismatch is not (c) until both sides' numbers are found.

## The two "value" specs (coordinator: possible real bugs; numbers found before any change)
The residue table put both under "assertion value". That was wrong: in my throwaway config the
side servers were down (theDestinationToolkitIsWhatThePassSells boots on the pass-gate build,
5266; nothingIsLostToTheAccountRefresh on the sign-in build, 5244), so all 21 rows failed at
page.goto. On the canonical config, 10 rows failed, none on a value.
- nothingIsLostToTheAccountRefresh (7 rows): no data loss. Every row stopped at openGuests, which
  clicked the old board's Guests tile ("planned around"); on the new shell it is in the page
  but hidden. (c): the visible tile, else the Guests door, to the same old Guests sheet. Every
  sync and count assertion unchanged. 8 / 8.
- theDestinationToolkitIsWhatThePassSells (3 rows): (b), a real honesty gap. G63 (owner ruling
  11/19/2026) has the Venue sheet's stay door say what its tap opens: "Where everyone stays —
  with the Pass" on a trip without the Pass, "Find places near the party" otherwise. The Venue
  part page's row said only "Where everyone stays · Not picked yet" and opened the Pass sheet on
  tap. The old-sheet rows are pinned ?parts=old; new "part pages:" rows assert the page's row.
  Red without the fix: received "Where everyone staysNot picked yet" (3 rows). Fixed: the row
  takes the sheet's words (stayLocked / stayDoor). New map row venue-stay-door. Green: the spec
  32 / 32 (desktop, mobile), unit 255 / 255.
The same throwaway config hid six more specs of mine that boot on side servers. On the
canonical config: theNavigationPackage 12 (unchanged), theHostChoosesTheInvite 4 (was 5),
theInviteAsksForWhatIsMissing 1 (was 2), tryFirstSignInToKeep 1 (was 7),
anEditOnTheSecondDeviceStillSyncs 1, theTripDetailsPostToEveryone 0 (was 4). From here, local
runs of any spec that boots on 5244 / 5255 / 5266 / 5277 use the canonical config.
Sheets residue now 234 (this branch 167, the helper's 54 plus theProfileFollowsTheAccount to re-measure).

## Food: dietary needs on the page (coordinator rule: safety facts never one tap down)
- dietaryHoldsTwo (5 rows), (c): the old board's "Plan the food" row is not on the new
  shell; the spec reaches the same food sheet through the Food door and the page's Menu step
  (new fixture partStep(page, part, key): unfolds Start to finish, returns the step), where
  Your choices is already open. Every assertion unchanged.
- (b), fixed: with Vegetarian and Nut allergy recorded, the food page's Dietary needs step read
  "Not noted yet" (dietaryNoted is true only for "nobody has one" or the headcount note), so the
  allergy showed only on the sheet one tap down, and the page contradicted it. New row
  "part pages: what the table needs reads on the food page, not behind a tap". Red without the
  fix: received "Dietary needsNot noted yet". lib/partPaths: the step's value is the host's own
  dietary answers word for word, then what guests reported, then Noted / Not noted yet. The
  step's done state is unchanged (it gates the shopping list; not this triage's call).
  Green: dietaryHoldsTwo 6 / 6; jest partPaths suites 117 / 117.
  Regression over the specs that read the diet step (eachPartHasItsPage, aSettledValueIsGreen,
  fiftyHostsHeroClears, oneWayOutOfASection, theGuestEditorReadsInGroups,
  theBoardPackageFollowUps): 137 passed, 49 skipped, 7 failed, every one of the 7 already failing
  before the change with the same error (baseline and verification lists). None new.

### The sheets split, second hand-off (coordinator, 12/2: food is this branch's only queue)
To the vendors/board helper (flip-triage-vendors-board), whole specs, ~102 rows: theNavigationPackage,
theHostChoosesTheInvite, theShellListsWearTheFrame, everySheetHasAGrabberAndDone, aFinishedGroupCollapses,
theNumbersAgree, watchPartyMajorEvent, theRailIsTheList, taskOwnership, everyActionIsReallyFortyFour,
indoorsOrOutside, mobileTapFloor, noSmallCapitalsOnTheBoard, theSpaceSheetLeadsWithThePlace,
aSheetOpensAtItsTop, everyInputHasAVisibleLabel, oneWayBackFromADraft, rankedReorder,
theSmallSheetsSayItPlainly, wandaHerNight, yourWordsStayWithTheirEvent, tryFirstSignInToKeep,
theInviteAsksForWhatIsMissing, aDateChangeIsUndoneNotConfirmed, aChosenCallIsNotACatchUp,
aFriendsgivingIsItsOwnPlan, anEditOnTheSecondDeviceStillSyncs, aPlusOneRowSaysWhoItBrings,
everyDraftHasItsOwnVoices, everySheetKeepsTheCohesionRules, theDatePollAsksOnTheInvite,
theGuestListAsksTheRest, theGuestQrIsAKitSheet, theGuestsKitStaysInHostv2, theInviteWearsItsColors,
theStartTimeHasTwoEditorsAndOneStore, theShellHasFourTabs.
This branch keeps food (~73 rows): instacartStepsTheList, everyFoodDoorAsksTheRule, oneRecordForWhoBrings,
repastCommunityAttribution, theBarIsOnEveryFoodTab, theShoppingRowOpensInPlace, oneFoodPageNoTabs,
totalSurvivesScroll, bringersComeFromTheGuestList, shoppingTakeaway, theSpreadCountsWhatTheHeroCounts,
aTownSuggestsItsMarket, marketUnderTwoNames, friendsBringTheSides, theMenuHeroRollsToTheNextQuestion,
theBoardPackageFollowUps (row 5, dietary); dietaryHoldsTwo done.

## Food: instacartStepsTheList
- 8 rows, (c): the food page keeps the list one tap down; new fixture toFoodSheet(page, step)
  taps the page's step (here the shopping list) and returns the old food sheet (a no-op under
  ?parts=old). Assertions unchanged. 8 / 9.
- 1 row, (b), escalated (design call, left red): '"Next" opens the next item's search'. On the
  new shell a notice sits in the page (`.stagewrap[data-shell="new"] > .shell-line .toast{
  position:static }`, styles.css ~9857, and the same for "pane" ~10030; owner 11/29/2026:
  "Notices … sit in the page, never over a control"). With a sheet open over the page, the
  Instacart stepper's toast ("1 of 26 — … Next: Old Bay") is under the sheet at 390x844 (toast
  708–788, sheet 0–844 with z 50, toast static so its z 60 does nothing), and the sheet's own
  Search Instacart button takes the tap. ?shell=old: toast absolute over the sheet, passes. Same
  failure with ?parts=old on the new shell, so it is the shell, not the part pages.
- Decision relayed 12/2 (owner-standing-rule): recorded restrictions mean the step is done.
  Done for the food page STEP (lib/partPaths: done when noted or restrictions recorded), red
  first (recordedRestrictionsAreNoted: 2 red without it). NOT done for the shopping gate:
  making dietaryNoted true broke theChipsReachTheSpread "NEGATIVE CONTROL: chips do not claim
  the question is RESOLVED" (dietaryResolved means the host went guest by guest), an existing
  rule that is not loosened here. dietaryNoted is unchanged; the gate conflict is escalated.
  Unit: the dietary suites 77 / 77; full root suite before the revert 14946 / 14947, the one
  failure being that negative control.

## A notice raised in a sheet sits in the sheet (decision relayed 12/2: option 1)
While a sheet is open on the new shell, its notices render in the sheet's own line
(`.sheet-line`, after `.sheet-body`, before the footer bar), in flow, never over a control.
One rule for every notice (HostShellV2's toast portal), not only Instacart.
- New spec aNoticeRaisedInASheetSitsInTheSheet (self-pinned, 390x844 and 1194x834): the
  stepper's notice is inside the sheet, no visible control is under it (clipped to each
  control's scroll container), a tap at Next's center reaches Next, and it opens the next
  search.
- Red first: with the portal switched off in a build, both rows and instacart's '"Next" opens
  the next item's search' failed (notice not in the sheet; Next unreachable). With it: 11 / 11.
- Notice specs on all projects (theNewShellsNoticesSitInThePage, aNoticeRaisedInASheetSitsInTheSheet,
  oneUndoAndAnHonestQuiet, theAnalyticsNoticeStandsOut, vendorRemovalUndo, wandaTheLastPickKeepsItsUndo,
  aDateChangeIsUndoneNotConfirmed, instacartStepsTheList): 123 passed, 1 skipped, 15 failed. All 15
  are rows already failing on the unpinned baseline before this change: theAnalyticsNoticeStandsOut
  :36 (its 390 and 1440 rows on each project; the spec sets its own viewports),
  theNewShellsNoticesSitInThePage :70 (the negative control), aDateChangeIsUndoneNotConfirmed :15
  (the board helper's). None new.

## Food: the rest (12/2)
- (c), one tap down via toFoodSheet (⋯ > "Everything on one page" by default):
  repastCommunityAttribution, totalSurvivesScroll, bringersComeFromTheGuestList, shoppingTakeaway,
  theShoppingRowOpensInPlace, theSpreadCountsWhatTheHeroCounts, friendsBringTheSides, oneFoodPageNoTabs
  (its non-door rows), oneRecordForWhoBrings (its non-door rows), theBarIsOnEveryFoodTab (its tap can
  land on the food page; the sheet is one tap down). Assertions unchanged.
- (a), the old food sheet's door rule (lib/foodBringing foodSheetKind: Plan while a menu question is
  open, Shop while buying is left, Bringing once all is bought and a dish is unnamed) pinned
  ?parts=old: everyFoodDoorAsksTheRule (6 rows; its 2 day-before rows ?shell=old&parts=old, the row
  is the old board's), oneFoodPageNoTabs "every door lands on its section" (3),
  oneRecordForWhoBrings's Food-door rows (2); its hero spread link and board index rows (3)
  ?shell=old&parts=old. New row "part pages: a menu question open, the food page lights The menu"
  (sensitivity: with the menu settled it reads "done", red).
- ESCALATED: menu settled, buying left, 8 brought dishes unnamed. The old rule opens Shop (Bringing
  only once everything is bought); the food page lights "Who brings what" ("Name who brings 8
  dishes") because its path order is approach, menu, diet, bring, list, bought. Two owner-approved
  designs disagree (#221 "single sources", the part-page path order); no row asserts either here.

## theAnalyticsNoticeStandsOut (coordinator: a consent notice has to be seen)
(a) + new rows. The titled, lit toast over a dimmed page is the old shell's notice: pinned
?shell=old (2 rows). The new shell puts the note in the page and never dims it (owner
11/29/2026; theNewShellsNoticesSitInThePage, which checks it at 390). New rows "new shell,
390x844 / 1194x834 / 1440x900": the note is on the first screen, its Turn this off takes a tap at
its center, and turning it off works ("Analytics off"). Green on desktop and mobile. Red-proofed:
the note pushed 1400px down in a copy of the build → red ("the note … on the first screen");
clean → 3 / 3. Not (b): the consent note is seen and tappable at every width measured.

## Food: the last two rows
- theMenuHeroRollsToTheNextQuestion "the spread link opens the spread", (c): on the part pages the
  spread is the food page; `.sheet` → partSurface. Assertion kept (the spread is visible).
- theBoardPackageFollowUps #5, (b) under the safety rule: the old sheet's Dietary needs row says
  "8 meals unanswered" and stays unsettled while any are; the food page's step said neither (and
  the "recorded = done" change above would have called it done). lib/partPaths: the step's value
  adds "N meal(s) unanswered" (lib/dietRows mealTally, the old row's own count) and it is not done
  while any are. Row 5 pinned ?parts=old; new row "5, part pages: …" (it takes the page's pick
  for how the food happens first). Red first: unit (recordedRestrictionsAreNoted, received
  "Vegetarian") and e2e (received "Dietary needsNot noted yet"). Green: unit dietary suites
  119 / 119; theMenuHero, theBoardPackageFollowUps, dietaryHoldsTwo 25 / 25.
Food group: every row green or pinned with a new-view row, except the escalated settled-case
door rule.

## Sheets split, handed to the iPad / Day session (12/2)
11 specs, split by whole spec so none is edited on two branches. Re-measured on an e2e:build
bundle, canonical config, after merging flip-triage-sheets: 42 red (theDinnerInsideTheTrip was
already green here; theProfileFollowsTheAccount measured 2, not 6). Combined run of all 11 after
the fixes: 108 passed, 0 failed.

| Spec | Rows | Bucket | What changed | New-view coverage |
|---|---|---|---|---|
| whatCouldGoWrongHasItsPage | 8 | (a) ?parts=old | The "without the flag, the old sheet" control now names ?parts=old. | Same spec: the part-page rows at every width. |
| nothingKnownIsAskedAgain | 8 | (c) | Calls through ⋯ › "Every call on one page", the whole checklist (openAllPhases), and Space's indoor choice through ⋯ › "Indoors or outside". Its "is not asked" checks had been reading the part page (or one docked call), so they passed with nothing behind them; they now read the lists. | same spec |
| theHostAnswersGuestQuestions | 7 | (c) | Who's confirmed (and its "1 guest question waiting" line) is on the board, which is Your plan in the new shell. | same spec |
| oneLitButtonPerSheet | 7 | (a) ?shell=old&parts=old | The walk reads the old sheets and doors. | Same spec, 7 "new views" rows: every door on screen (the sidebar, or Your plan on the phone) is walked, and whatever is on top, part page or sheet, holds to one lit primary; the checklist to exactly one. |
| theCalendarRowsAct | 1 | (b) | On the phone the shell drew the toast into .shell-line, under an open sheet: the Calendar's Undo could be seen, not tapped. While a sheet is open on the phone the toast floats over it, as in the old shell (HostShellV2.jsx). | same spec |
| addSeveralItemsAtOnce | 4 | (c) | "+ Add an item" is a row in Food's ⋯; it opens the list with the form open. | same spec |
| aBareCityIsATownNotAPlace | 2 | (c) | On a part page the saved line is said in place (PartsKitV2's role=status `[data-done]`), not as a floating toast. Same words: "Springfield, VA noted. Add the place’s name when you have it." and "22150 noted." | same spec |
| smallLinksAreTappable | 2 | (c) | The Food and Space sheets are ⋯ › "Everything on one page"; the same 44 px and padding checks. | same spec |
| theProfileFollowsTheAccount | 2 | (c) | "Copy the shopping list" is a row in Food's ⋯. Ask is opened by its full name: the new sidebar's plan row is a .srail-row too, and this plan's name ("Ask Probe Party") holds "Ask". | same spec |
| theInviteDesignDoorOpensTheKit | 1 | (a) ?parts=old | The old Invite page sheet control names ?parts=old. | Same spec: the kit rows. |

Text differences: none needed a copy ruling. Every "text differs" row was the test reading the
wrong surface (a part page instead of the sheet one tap down, or the shell line instead of the
page's own status); once it read the right surface, the expected words were there, unchanged.

Red-proofing and comparisons:
| Rows | Check | Result |
|---|---|---|
| oneLitButtonPerSheet, new views (7) | ⋯ wearing `--cta-grad` (a second lit button on every page) | 7 red; clean 7 green |
| theCalendarRowsAct, Undo at 390 (1) | red before the app change | red, then green |
| the toast change, 22 specs reading the toast or the shell line | same commit with and without it | 188 / 20 vs 187 / 21; the only difference is that row |

## Ruling (coordinator, 12/2, under the owner's standing rules): the food door follows the path
On the case where the old door rule and the food page disagreed (menu settled, buying left, 8
brought dishes unnamed), the path order stands: "Naming who brings what before shopping is the
better order for a host. You can't finish a shopping list until you know which 8 dishes friends
are covering, and shopping first risks buying what someone is already bringing. #221's point was
one source, not that order."
- One reader: lib/partPaths foodDoorKind (the food path's lit step → the old sheet's section:
  approach, menu, dietary needs → Your choices; who brings what → Bringing; the list, buying → the
  list). HostShellV2's every food door (openSpread, the board row's sub) asks it.
  lib/foodBringing foodSheetKind and its "Shop before Bringing" order are retired.
- Tests changed BY THE RULING, not loosened: oneRecordForWhoBrings.test.js (the door section
  cases), everyFoodDoorAsksTheRule's settled case (now "… the brought dishes unnamed: the door
  opens Bringing"), oneRecordForWhoBrings.spec's board row (opens Bringing).
- New: theFoodDoorFollowsThePath.test.js (the door equals the path's lit step across five
  states), and the e2e row "the door and the food page agree: … → Who brings what".
- Red first (e2e, the pre-ruling build): 5 rows red, among them the agreement row (the page lit
  "bring", the door landed on Shop) and the board row (received "Shop"). With the ruling:
  everyFoodDoorAsksTheRule and oneRecordForWhoBrings 36 / 36 on desktop and mobile;
  oneRecordForWhoBrings's "?parts=old: a name set on Shop …" now opens on Bringing (the ruling's
  case; the rest of the row unchanged). Unit: root 14954 passed, 0 failed; hostv2 vitest 255 / 255.
- Specs that name the old door in comments (theRevealCountsTheWholeList, gold07RsvpCascade,
  whatSurvivedTheRetirement, pinnedTotalCountsWhatItPrices, whichRegionalAnswer,
  watchPartyMajorEvent) still fail only on rows that failed on the unpinned baseline; they are in
  the helpers' queues.

## Re-measure before the CI push (12/2)
This branch's 23 specs plus theCalendarRowsAct, desktop and mobile, at the merge of both helpers
(9d3b4a02): 270 passed, 3 skipped, 0 failed.

## The six food-sheet specs from the partial full suite (12/2, after merging origin/main)
The helper's partial run (fdd6fb8f9) predates this branch's food work (c4b4dccc is not in
flip-triage-vendors-board), which is why instacartStepsTheList, theBarIsOnEveryFoodTab,
repastCommunityAttribution, oneRecordForWhoBrings and everyFoodDoorAsksTheRule failed there.
Re-measured at this branch with origin/main merged (9bb4a046), e2e:build, mobile / landscape /
tablet / tablet-land: those five 172 / 172 but one row; noKitchenNoShoppingList 0 / 28.
- noKitchenNoShoppingList, (c): its taps searched the whole page, so on the new shell "Shop" and
  "The list … item" hit rows behind the open sheet; they are now scoped to the open sheet (as
  theBarIsOnEveryFoodTab's are). And on the part pages the dietary drill-in's "Done" returns to
  the food page, so the route takes the food sheet one tap down again (a no-op on ?parts=old). One
  route helper, toTheList, for both fixtures. Assertions unchanged. Old views (main's spec,
  ?shell=old&parts=old) 7 / 7 before and after.
- oneRecordForWhoBrings "?parts=old: a name set on Shop …" on tablet, (c): the upright iPad's
  places are behind the menu button, which the open food sheet's scrim covered; the row closes the
  sheet (Escape) before taking the Guests door, as a host would.
- fixtures toFoodSheet waits for the food page (or, on ?parts=old, the sheet) to mount before it
  decides; it had checked a beat too early after the Food door.
Result: the six specs on mobile, landscape, tablet, tablet-land and desktop: 250 / 250.
Unit: root 15061 passed, 0 failed; hostv2 vitest 264 / 264.
- aFullBarBuysTheLiquor (from main via #419, desktop-only, self-pinned 390 / 1194), (c): the Drinks
  group and Bringing are read on the food sheet, now one tap down (toFoodSheet, with a premise
  that the sheet is open, so the BYOB row's "not in Drinks" cannot pass on an empty read); Your
  money's Bar / Beverage line on the money sheet, one tap down (openMoneySheet). Assertions
  unchanged. 6 / 6 on the new defaults and 6 / 6 on ?shell=old&parts=old.
