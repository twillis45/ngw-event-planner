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

## Sheets hand-off on flip-triage-vendors-board (12/2, e2e:build)

### Ruling: a lit button in the pane bar is read by screen (coordinator, 12/2/2026)
theNumbersAgree "a new Thanksgiving for 12" failed on desktop. The lit "Plan with $400" sits in the
pane's top bar ([data-shell-cta]), above the question that names $400. The check read context in DOM
order, so the question came after the button and didn't count.

- **The conflict:** UX_13 §2 (owner, 11/25) puts the pane's action in its top bar on tablet and
  desktop. It is newer than #252.
- **The ruling:** both rules hold when #252 is read by screen, not by DOM order. A lit button may name
  a figure only when that figure is visible on the same screen, in the question it answers.
- **The test now:** for a button in [data-shell-cta], the context is the pane's question (`.ask`,
  `.hero-card`). It counts only the text nodes that are inside the viewport at that moment, with no
  scrolling.
- **Why it isn't looser:** the button still can never name a figure that's off screen, or one that no
  visible question states.

Red-proofed on the Thanksgiving row, desktop. Each fault made the row fail with
`the lit "Plan with $400" offers $400`:
- question hidden (`.ask, .hero-card { visibility: hidden }`);
- question moved off screen (`translateY(-3000px)`).

All three rows pass on all 7 projects. The section listing reaches the phone (rows on the Your plan
tab) and the upright iPad (the off-canvas sidebar's rows, named by aria-label).

### Bucket (b): a long action covered the list column's ⋯
**Where:** the narrow list column (360–440px) beside a card column, from 1024 up (vendors, calls,
checklist, risks).

**Before:** the main button had 168px in the pane bar. A decision's label ("Go with one or two needs —
label dishes and plan a safe plate") wrapped to five lines over the title row and took the ⋯ tap.

**Fix:** that column gives its button the phone's place, full width at the column's foot
(styles.css, `[data-beside]`).

**Tests:**
- aLongActionLeavesTheMore (new) was red on tablet-land and tablet-tall before the fix and is
  7 / 7 after.
- aFriendsgivingIsItsOwnPlan is 7 / 7.
- Regression: the action-placement specs (aDockedCardReadsCleanly, eachPartHasItsPage,
  groupAHasItsPages, theChecklistHasItsPage, theDayTheRoomAndTheSeatsHaveTheirPages,
  theDinnerInsideTheTrip, whatCouldGoWrongHasItsPage) and the edited specs: 495 passed,
  208 skipped, 0 failed.

### Rows moved
| Spec | Bucket | New-view equivalent / change |
|---|---|---|
| aTownSuggestsItsMarket, marketUnderTwoNames | c | vendors ⋯ "Which market you’re in" opens the sheet with the market row |
| tryFirstSignInToKeep | c | You & settings from the new sidebar (openSectionByName), not the old "Sections" rail |
| theInviteWearsItsColors | a + new | old Invite page pinned ?parts=old; new kit test: palette, then arrangement, on Design this page, in the framed preview and the guest's invite. Red-proofed: palette write removed (aria-pressed stays false); arrangement write removed (data-pal stays forest-oxblood) |
| theGuestQrIsAKitSheet | a | the old QR sheet pinned ?parts=old (the kit's QR is the default, tested above it) |
| aChosenCallIsNotACatchUp, aFriendsgivingIsItsOwnPlan | c | calls/food ⋯ "Every call on one page" / "Everything on one page" |
| aPlusOneRowSaysWhoItBrings | c | reads the vendors part page; both figures are 3 of 7 |
| everyDraftHasItsOwnVoices, everySheetKeepsTheCohesionRules | c | openVendorCards |
| anEditOnTheSecondDeviceStillSyncs | c | Guests from the sidebar (Next step no longer shows the "planned around" tile) |

### Bucket (b): a sheet's Undo shows over the sheet
On the new shell the saved line is drawn into the page (`.shell-line`, UX_12 §1.3). On a phone, an
open sheet covers that slot. So a draft's "Rewritten in a new voice." and its Undo could not be
reached. While a sheet is open the line now floats over it, as on the old shell
(HostShellV2.jsx, the toast's portal).

- **Red first:** yourWordsStayWithTheirEvent "picking a voice … can be undone" timed out on the Undo.
- **Green after:** the shell-line specs (theNewShellKeepsEveryFeature, theNewShellsNoticesSitInThePage,
  theDemoBarClearsTheTabs) are unchanged: 17 passed.

### More rows moved
| Spec | Bucket | New-view equivalent / change |
|---|---|---|
| theDatePollAsksOnTheInvite | c | the checked-off row read on checklist ⋯ "Every step on one page" |
| noSmallCapitalsOnTheBoard (food) | c | food ⋯ "Everything on one page" |
| rankedReorder | c | calls ⋯ "Every call on one page" |
| yourWordsStayWithTheirEvent | c + b | food ⋯; event switch via fixtures openEventsSheet (below); the Undo fix above |
| theSmallSheetsSayItPlainly | c | risks ⋯ "Every risk on one page"; the reconfirm sweep card on the phone's Your plan tab |
| wandaHerNight (space, venue) | c | space / venue ⋯ "Everything on one page" (the venue page itself shows "Freedom Hall at VFW Post 1847" and "Upper Marlboro, MD" on two lines) |
| theGuestListAsksTheRest, theGuestsKitStaysInHostv2 | c | the kit's Who sits where / Set where it is open part pages; partTitle reads them |
| theInviteAsksForWhatIsMissing | a + new | the old "Before your invite goes out" sheet pinned ?parts=old. The new view is the Guests kit's Your invite, which has its own "Before it can go out". Its fixes are on Date & time and Venue (its one action leads there), not in place, and there is no Send until they are set. Three new tests: the gaps and "Set the day and time"; only the place → "Set where it is"; a complete invite → Send. Red-proofed by removing the gate (the send offered whatever the gaps): the two gap tests failed. |

Fixture: `openEventsSheet` knows the new shell. In the sidebar, the plan's name (`[data-shell-plan]`) opens
Your plans. On a phone, it steps to Next step first, where the title is the switcher.

### Regression over the touched specs (all projects, e2e:build)
Run on everything this batch touched, plus every spec that uses `openEventsSheet`: 318 passed,
36 skipped, 8 failed. Rerun with the fixtures from before this batch: the same 8 failed.

- **oneWayBackFromADraft (mine, only measured on desktop before), fixed:**
  - *Rotating the device:* from 1024 the opened card is its own column, so Done returns to the vendor
    card there and to the list below 1024.
  - *"‹ Sections":* on the Your money part page the way back is the page's back link (exactly one).
    Red-proofed: back link removed in a temporary build, the row failed (1 expected, 0 received).
  - Now 21 / 21.
- **Not in this hand-off, left for their owners (pre-existing, unchanged by this batch):**
  - everyTapIsFortyFourSquare, mobile: the `.conflictbar` premise is not on screen.
  - qaFixturesAreDemoOnly, desktop (2): still walks the old `.ev-eyebrow` door.

### The four rows nobody had (coordinator, 12/2: on the same terms)
**qaFixturesAreDemoOnly (desktop, 2): bucket c.**
- Search on the new shell is the Your plan tab's "Search your plan" on a phone, and the sidebar's Search
  row beside it. The old `.ev-eyebrow` menu is kept for `?shell=old`.
- Red-proofed: Search read the unfiltered roster in a temporary build, and the visitor row found
  6 Test fixtures (0 expected).
- The coordinator named 3a861333 for the flake fix. That commit and the qaFixtures one (333db1852) both
  change the vitest files under `hostv2/test/`, not this e2e spec, so there was nothing to merge or
  cherry-pick.

**everyTapIsFortyFourSquare (mobile): bucket c.**
- The conflict bar moved, it isn't gone. "N things between vendors need a look" is on the vendor cards
  (⋯ "Everyone, card by card"), not on the People you're hiring part page. Re-anchored there.
- The Day's way off the screen is the new shell's tab bar; it was added to that row's selector.
- Red-proofed: tabs at 30px measured 42px tall and failed; the bar at 30px measured 31px and failed.
- Open question to the coordinator: should the part page itself show the conflict count?

**coreJourneyTruth (4 on desktop, 13 across projects): b + c.**
- *(b) A Then row's tap did nothing visible beside the sidebar.* The old wide board selects a row and
  previews it in a side pane (`.cpane`) whose button opens the editor. The new shell hides every hero
  child but the question and the list on Next step (styles.css, the side shell), so the pane rendered
  hidden. In the new shell the row now goes straight to its editor, as on a phone
  (HostShellV2.jsx, `railUp && !shellOn`).
  - Red first: both "Then" rows timed out on desktop, wide, tablet-land and tablet-tall.
  - Green after: 14 / 14. `?shell=old` still previews in the pane (desktop and wide, 4 / 4).
  - Regression: the 16 other specs that touch "Then, in order", all projects, built with and without the
    fix. With: 256 passed, 99 failed. Without: 252 passed, 103 failed.
    - No failure is new with the fix.
    - It also turns 4 rows green: theNudgeGoesToTheOnesWhoHaventAnswered "its row opens the nudge" on
      desktop, tablet-land, tablet-tall and wide.
    - The 99 are identical on both builds (other groups' residue).
- *(c) "Then, in order" on a phone and an upright iPad is on Your plan:* helper `thenRow`, visible row
  first.
- *(c) Venue:* the part page's ⋯ "Change the place" opens the existing editor.
- *(c) Horizon:* beside the sidebar the line she reads is the list pane's progress line (the board's
  copy is hidden there). The check now requires the visible one. Red-proofed: hiding
  `[data-panel-prog]` fails it.

**theCalendarShowsTheHourAndTheSky (1 on desktop, 7 across projects): bucket c.**
- Same "Then" door, then Date & time is a part page. While it asks the start time, the question holds
  the page and the guide line (where its forecast is) is not shown. The forecast assertions, unchanged,
  read the sheet on ⋯ "Everything on one page".
- Open question to the coordinator: should the forecast stay visible while the page asks the time?
  It isn't a dietary or safety fact, so I didn't change it.

### Full suite, partial (12/2, fdd6fb8f9, e2e:build, all projects, --retries=0)
Stopped at the 2-hour limit after 4,749 of 10,177 tests. This is a partial count, not the residue.
- Reached: mobile, landscape and tablet in full (1,276 each), tablet-land 921 of 1,276.
  Not reached: tablet-tall, desktop, wide.
- Failed: 865 tests in 88 specs (mobile 238, landscape 215, tablet 248, tablet-land 164).
  - Largest: instacartStepsTheList 36; theBarIsOnEveryFoodTab, repastCommunityAttribution,
    oneRecordForWhoBrings, everyFoodDoorAsksTheRule 32 each; noKitchenNoShoppingList 28;
    everySheetKeepsTheCohesionRules 27.
  - First errors: test timeouts 260; click timeouts 232; element(s) not found 151;
    toBeVisible 129; toMatch 87. No connection-refused errors, so the preview server stayed up.
- Green in this run: everyRentalHasAName (8 / 8), theInviteAsksForWhatIsMissing and
  oneWayBackFromADraft.
- To finish the count, run tablet-tall, desktop and wide (and the rest of tablet-land) as separate
  runs. One run of all seven projects does not fit in 2 hours.

### Coordinator rulings on the two open questions (12/2)
- **Vendor conflict count on the part page:** People you're hiring has one row, "Between your vendors ·
  N conflicts", only when N > 0. N comes from the board's ledger (surfaceRegistry raiseCounts,
  'vendor-conflicts'), so the page and the board can't disagree. The row opens the vendor cards, where
  the conflicts are spelled out.
  - Spec theHiringPageCountsConflicts: the sample's row matches the cards' conflict bar; with no
    conflicts there's no row. Red first on the build without it (the row was missing).
- **Forecast while Date & time asks the start time:** one quiet line under the question,
  "Forecast: …" (forecastLine, the one source), not a card. The question is still the only action.
  - New test in theCalendarShowsTheHourAndTheSky. Red first on the build without it (0 lines).
- All 7 projects for these specs and everyTapIsFortyFourSquare and oneWayBackFromADraft: 82 passed,
  30 skipped (the touch-only rows). hostv2 vitest: 254 passed, 1 failed (whatsNewIsCurrent, which
  already failed before this change).

### Classification of the 82 non-food residue specs (12/2, from the partial run at fdd6fb8f9)
A first sort from each failure's first error, the spec source and partFeatureMap. Read-only: nothing
was rerun to confirm, so rows marked "unclear" or "likely" need a run first.

**Shared causes (most (c) rows trace to one of these):**
- **C1. Next step on a phone or the 768 pane shows only the question.** The board's other blocks
  ("Then, in order", the bento, Where you stand, who-confirmed, the venue card) are on Your plan
  (styles.css 9846–9886). Fix: `goToStage(page, 'Your plan')` first.
- **C2. Food is a part page.** The list, `.fgroup`, `.ftotal`, Bringing and "Your choices" are one tap
  down ("The list" rows, the path steps, ⋯ "Everything on one page"). "Add an item" and "Copy the
  shopping list" are in its ⋯.
- **C3. Other part pages too:** vendor cards (`openVendorCards`), the calls list (⋯ "Every call on one
  page"), the checklist's done fold (⋯ "Every step on one page"), Space and Venue (⋯ "Everything on one
  page"), Money (`openMoneySheet`).
- **C4. Helpers with no new-shell branch:** `openMenuDoor` (falls through to `.ev-eyebrow`), and
  `openJumpTo` / `passRow` (`[aria-label=Menu]`). You & settings and the Pass are Your plan rows
  (`[data-yp-section]`) and sidebar rows.
- **C5. At 768 with a sheet open, `openSectionByName`'s rail branch doesn't close the sheet first**, so
  the scrim takes the ☰ click.
- **C6. Spec-local `.srail-row` clicks.** The 768 sidebar is inert until ☰ opens it. Fix: use
  `openSectionByName`.
- **C7. A hidden sidebar label matches first** (fiveNightsSurviveCreation, ignitionBudget): add a
  `:visible` filter.

**(a), pin to the old view, with the new-view equivalent named:**

| spec / test | why | new-view equivalent |
|---|---|---|
| boardMatrix :547 | fold handle | theShellHasFourTabs :40, :47 |
| theTallBoardHasNoEmptyBand :41 | the pane doesn't portal Where you stand | Your plan order; theIpadPortraitShellHasAMenu |
| theStayKnowsTheParty :63 | the sentence is now a Venue row | new row on "Where everyone stays" |
| motionContinuity :34, :203 | sheet entrance / rowEnter animations | none; whether part pages need entrance motion is an owner call |
| oneFoodPageNoTabs :134, :139, :144 | door routing to sheet sections | the part page's lit step |
| sheetSectionsStandOut :59 (+ "What to bring", which passes vacuously) | Space is a part page | UX_12 part-page headings |
| tablesSeatPeople :30 | `[data-seat-check]` is on the old Space sheet | the Tables row → Who sits where (#18) |
| theAnalyticsNoticeStandsOut :36 | the notice is a row in the new shell | theNewShellsNoticesSitInThePage |

**(b) or leaning (b), needs a run or a ruling:**

| spec / test | what | next |
|---|---|---|
| lodgingWearsTheAppFrame :23 @1920 | lodging's frame uses `--rail-w` 200 while the new sidebar is 260 (styles.css 8420 vs 9923): about 60px narrower | product fix, red first |
| everySheetKeepsTheCohesionRules :142/:187 Venue | clipped tappables on the Venue part page (29 at mobile)? The probe falls back to body | run with SWEEP_RECORD=1 |
| nothingPressableIsUnderTheFloor :171 @tablet-land | 10 controls under the tap minimum; the first is the new shell's ☰, clipped by `.app` | full list + a `?shell=old` run |
| tablesSeatPeople :42 | buffet "a seat for each guest" sentence has no home on part pages | owner/coordinator ruling: keep it (b), or pin it (a) |
| theAllInPerHeadMultipliesOut :17 @1024 | the per-head line is missing at tablet-land only | log what it clicks; run with `?parts=old` |
| oneWayOutOfASection :109, :141 | (c) if the diet drill-in carries the `.ftotal` bar, otherwise (b) | confirm in the fix run |

**(c), the rest (about 70 specs):** C1–C7 plus per-spec doors (decideTheMenuBeforeTheShop: `h2.first()`
is now the pane title; decisionIdentity: the CTA is in `[data-shell-cta]`; frameCorners: measure
`partSurface`; runThreeScreensSaySo: the Space "Dates" row).

**Coverage gaps found:** everySheetKeepsTheCohesionRules and lightSectionsSitOnPanels silently probe
`document.body` or `null` when no `.sheet` is open. twoGroupsOneLetter's "THE DEFECT" and
theClosingWindowLeads' negative test pass without reaching their screen. Nothing measures the part
pages' own `.link` targets or panels.

**Coordinator rulings on the classification (12/2):**
- Plan approved, in order: shared helpers (C1/C4/C5/C6/C7), then the per-spec doors, then the (a) pins, then
  the (b) rows red-first. All after the residue runs finish.
- motionContinuity → (b): part pages get the same entrance motion as the sheets they replace, honoring
  prefers-reduced-motion, with the existing motion tokens and no new curve.
- tablesSeatPeople :42 → (b): keep the buffet sentence. Its home is Who sits where (the seating part
  page), not Space.
- lodgingWearsTheAppFrame @1920 → (b): product fix, red first.
- Coverage gaps → fix: each test asserts it reached its screen first, and is watched failing when the
  screen is missing.
- Overlap: invite-swatch-proximity (888126b1, shipping in .12) changes openSectionByName to click
  `[data-shell-menu]` first when the rail row is hidden. Merge main once .12 lands, or take 7d263f0's
  fixture hunk, before the C5 fix.

## Residue runs, one project per run (build 358a5b1b0)

| Project | Passed | Failed | Skipped | Time | Failing specs |
|---|---|---|---|---|---|
| tablet-tall | 931 | 221 | 127 | 33.1m | 70 |
| desktop | 2083 | 293 | 148 | 1.1h | 93 |
| wide | 930 | 204 | 145 | 31.8m | 65 |
| tablet-land (full) | 920 | 210 | 149 | 31.9m | 69 |

Two specs newly seen failing on tablet-tall:
- theRevealCountsTheWholeList:19 — C2. The food door now lands on the Food part page; `.ftotal` ("N of M bought") is one tap down.
- typingIsSubmitting:78 (LABEL IN NAME) — **(b) product, accessibility.** On the new shell's side rail, the visible text is not contained in the accessible name (WCAG 2.5.3), on 18 controls. Examples: "Venue Done" → aria-label "Venue"; "Search ⌘K" → "Search your plan"; the plan title with its date → "Your plans. This one: …". Source: HostShellV2.jsx:12141, :12147 and the section rows. Fix red-first in the (b) phase.

### The 24 specs that run only on desktop (NON_RESPONSIVE, own viewports)

None is a confirmed product loss. C1 also applies on desktop: styles.css:9960-9961 hides the board blocks on Next step in the side layout too.

| spec | class | fix |
|---|---|---|
| aBareCityIsATownNotAPlace | (a) | the note is the part page's `[data-done]` status line, not `.toast` (PartsKitV2.jsx:235) |
| aFailedBriefMakesNoLink | C3 | openVendorCards |
| aPhoneReachesDateAndTime | door | Your plan `[data-yp-part="datetime"]` |
| aPlannedCountOutranksAShortRoster | C3 | openMoneySheet for "sized for N guests". Owner call: should the Money part page carry the line? |
| aSheetFillsTheColumnAndTheScreen | C2/C3 | open the one-tap-down sheets, or measure `[data-parts-kit]` |
| everySectionHasADisplayHeadline (390) | C4 | menu-door branch for "Feeling stuck?" |
| lightThemeContrast | C3 | openVendorCards |
| messagesNeverCountWhatTheyCouldntRead | (a) | re-pin "without the flag" to ?parts=old |
| oneAllergyStep | C1 | scope to `.hero .escreen`; read the pile on Your plan |
| oneLitButtonPerSheet | door + (a) | list from `[data-yp-section]`; count lit buttons in partSurface |
| remindersSayWhereTheirCountComesFrom | (a) | ?parts=old |
| sharingTheInviteCreditsIt | C3 | "Every step on one page" |
| theBoardPackageFollowUps:225 | C2 | Food "Everything on one page" |
| theBudgetSlotIsNotScolding | C1 | goToStage Your plan |
| theChecklistOpensInPlace | C3 | openAllPhases |
| theFoodSectionIsFoundByItsOldWord | door | Your plan `[data-yp-search]` |
| theHostAnswersGuestQuestions | C1 | goToStage Your plan in home() |
| theInviteDesignDoorOpensTheKit | (a) | ?parts=old |
| theMenuHeroRollsToTheNextQuestion:176 | (a) | expect `[data-parts-kit="food"]` |
| theProfileFollowsTheAccount | C2; C7 | Food walk; `[data-side-section="ask"]` |
| theWalkerReachesThePlan | door | the row now carries a state tag; click by role name |
| typeParity | (a); unclear | rail: `[data-side-section]` only; 390: likely a C5 variant on the tabs branch, not confirmed |
| whatCouldGoWrongHasItsPage | (a) | ?parts=old |
| whatsCountedOpensInPlace | (a) | anchor to `[data-side-prog]`; the panel sits at the top of the detail column |

Housekeeping: each full run rewrites hostv2/review-shots/baseline-*.png (responsiveBaseline/driftCapture). They are not committed; they are to be restored after the runs.

### All seven projects, failures per spec

The mobile, landscape and tablet columns come from the partial run on fdd6fb8f9 (those three projects completed). The others come from the one-project runs on 358a5b1b0. Totals: 1,629 failed tests in 118 specs. The six food specs, handed to the #417 sheets session, account for 336 of them.

| spec | mobile | landscape | tablet | tablet-land | tablet-tall | desktop | wide | total |
|---|---|---|---|---|---|---|---|---|
| instacartStepsTheList (food → sheets session) | 9 | 9 | 9 | 9 | 9 | 9 | 9 | 63 |
| everyFoodDoorAsksTheRule (food → sheets session) | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 56 |
| oneRecordForWhoBrings (food → sheets session) | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 56 |
| repastCommunityAttribution (food → sheets session) | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 56 |
| theBarIsOnEveryFoodTab (food → sheets session) | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 56 |
| noKitchenNoShoppingList (food → sheets session) | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 49 |
| theShoppingRowOpensInPlace | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 49 |
| twoAndADoorOnBothScreens | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 49 |
| oneFoodPageNoTabs | 6 | 6 | 6 | 6 | 6 | 6 | 6 | 42 |
| anOpenCardHoldsStill | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 35 |
| theHostPostsAnUpdate | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 35 |
| totalSurvivesScroll | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 35 |
| everySheetKeepsTheCohesionRules | 9 | 18 |  |  | 5 |  |  | 32 |
| aVenueAddressIsFoundWhole | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| addSeveralItemsAtOnce | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| handlingTheVenueMyself | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| hostSignalsAreCollectable | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| oneTapForAShelf | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| pinnedTotalCountsWhatItPrices | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| theBudgetDropsTheGroceries | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| whichRegionalAnswer | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |
| nothingReadsDarkOnDarkInLight | 4 | 2 | 4 | 4 | 4 | 4 | 4 | 26 |
| aRateIsNotFree | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| aSettledValueIsGreen | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| aSheetFillsTheColumnAndTheScreen |  |  |  |  |  | 21 |  | 21 |
| bringersComeFromTheGuestList | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| guestChipsSizedToTheEvent | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| lightSectionsSitOnPanels | 4 | 2 | 3 | 3 | 3 | 3 | 3 | 21 |
| ourDateArguesWithItsSource | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| priceVintageIsDerived | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| sendTheDetailsFromYourPhone | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| shoppingTakeaway | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| theClosingWindowLeads | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| theSpreadCountsWhatTheHeroCounts | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |
| whatSurvivedTheRetirement | 3 | 2 | 6 | 2 | 3 | 2 | 2 | 20 |
| aSecondPartyIsFreeToPlan | 4 | 1 | 4 | 2 | 4 | 2 | 2 | 19 |
| boardMatrix | 4 |  | 4 | 4 | 4 |  |  | 16 |
| aChosenCatererReplacesTheGroceries | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| decisionIdentity | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| frameCorners |  | 2 | 2 | 2 | 2 | 3 | 3 | 14 |
| oneLookForSelected | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| oneWayOutOfASection | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| readingAReplySaysSignInFirst | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| sheetSectionsStandOut | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| smallLinksAreTappable | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| tablesSeatPeople | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| thePeopleRowFitsAt390 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| theRunningTotalCoversNoAction | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| twoGroupsOneLetter | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |
| theAnalyticsNoticeStandsOut | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 13 |
| thePassIsOnTheBoard | 4 |  | 4 |  | 4 |  |  | 12 |
| motionContinuity | 1 | 1 | 1 | 2 | 2 | 2 | 2 | 11 |
| operationalFailuresReport | 5 |  | 5 |  |  |  |  | 10 |
| theNudgeGoesToTheOnesWhoHaventAnswered | 2 | 1 | 3 | 1 | 1 | 1 | 1 | 10 |
| lensCountsMatchRows | 1 | 1 | 3 | 1 | 1 | 1 | 1 | 9 |
| decideTheMenuBeforeTheShop |  |  |  | 2 | 2 | 2 | 2 | 8 |
| recoverySurface | 4 |  | 4 |  |  |  |  | 8 |
| runTwoScreensTellOneStory |  |  |  | 2 | 2 | 2 | 2 | 8 |
| whatCouldGoWrongHasItsPage |  |  |  |  |  | 8 |  | 8 |
| aTypedPriceKeepsItsCents | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| friendsBringTheSides | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| gold01CreationTruth | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| oneLitButtonPerSheet |  |  |  |  |  | 7 |  | 7 |
| theBudgetPartReadsTheLocalPrices | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| theDayBeforeHasTheWeather | 2 | 3 | 2 |  |  |  |  | 7 |
| theHostAnswersGuestQuestions |  |  |  |  |  | 7 |  | 7 |
| theReasonWrapsNotCuts | 2 | 1 | 2 | 1 |  | 1 |  | 7 |
| theStayKnowsTheParty | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| theThenRowsHoldStill | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| threeLayersOfPrice | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |
| checklistFollowsDecisions |  |  | 2 | 1 | 1 | 1 | 1 | 6 |
| lodgingWearsTheAppFrame |  | 1 | 1 | 1 | 1 | 1 | 1 | 6 |
| aFailedBriefMakesNoLink |  |  |  |  |  | 4 |  | 4 |
| restoreCountsTellTheTruth | 2 |  | 2 |  |  |  |  | 4 |
| runThreeScreensSaySo |  |  |  | 1 | 1 | 1 | 1 | 4 |
| taskOwnership |  |  | 4 |  |  |  |  | 4 |
| theAllInPerHeadMultipliesOut |  |  |  | 1 | 1 | 1 | 1 | 4 |
| theChecklistOpensInPlace |  |  |  |  |  | 4 |  | 4 |
| theHostCanTurnTheLightsOn | 4 |  |  |  |  |  |  | 4 |
| theRevealCountsTheWholeList |  |  |  | 1 | 1 | 1 | 1 | 4 |
| typeParity |  |  |  |  |  | 4 |  | 4 |
| typingIsSubmitting |  |  |  | 1 | 1 | 1 | 1 | 4 |
| aFinishedGroupCollapses | 1 | 1 | 1 |  |  |  |  | 3 |
| fiveNightsSurviveCreation |  |  | 3 |  |  |  |  | 3 |
| ourPickSaysWhyInPlace | 1 | 1 | 1 |  |  |  |  | 3 |
| passSalesPausedSaysPaused | 1 |  | 1 |  | 1 |  |  | 3 |
| theVendorHintCountsTheGuestList | 1 | 1 | 1 |  |  |  |  | 3 |
| vendorEmailIntake | 1 | 1 | 1 |  |  |  |  | 3 |
| whatsCountedOpensInPlace |  |  |  |  |  | 3 |  | 3 |
| aBareCityIsATownNotAPlace |  |  |  |  |  | 2 |  | 2 |
| aPlannedCountOutranksAShortRoster |  |  |  |  |  | 2 |  | 2 |
| borrowedPlaybook |  |  | 2 |  |  |  |  | 2 |
| everySectionHasADisplayHeadline |  |  |  |  |  | 2 |  | 2 |
| gold07RsvpCascade |  |  |  |  |  | 2 |  | 2 |
| heroAsksSomething | 1 |  | 1 |  |  |  |  | 2 |
| lightThemeContrast |  |  |  |  |  | 2 |  | 2 |
| oneAllergyStep |  |  |  |  |  | 2 |  | 2 |
| sharingTheInviteCreditsIt |  |  |  |  |  | 2 |  | 2 |
| theBudgetSlotIsNotScolding |  |  |  |  |  | 2 |  | 2 |
| theDinnerInsideTheTrip |  |  | 2 |  |  |  |  | 2 |
| theFoodSectionIsFoundByItsOldWord |  |  |  |  |  | 2 |  | 2 |
| theProfileFollowsTheAccount |  |  |  |  |  | 2 |  | 2 |
| theTallBoardHasNoEmptyBand |  |  | 1 |  | 1 |  |  | 2 |
| theWalkerReachesThePlan |  |  |  |  |  | 2 |  | 2 |
| aPhoneReachesDateAndTime |  |  |  |  |  | 1 |  | 1 |
| everyTownFieldUsesTheList | 1 |  |  |  |  |  |  | 1 |
| ignitionBudget |  |  | 1 |  |  |  |  | 1 |
| messagesNeverCountWhatTheyCouldntRead |  |  |  |  |  | 1 |  | 1 |
| nothingPressableIsUnderTheFloor |  |  |  | 1 |  |  |  | 1 |
| remindersSayWhereTheirCountComesFrom |  |  |  |  |  | 1 |  | 1 |
| theBoardPackageFollowUps |  |  |  |  |  | 1 |  | 1 |
| theBorrowedListGoesBack |  |  | 1 |  |  |  |  | 1 |
| theCountFitsAt320 |  |  |  |  |  | 1 |  | 1 |
| theGuestsKitOpensInHostv2 |  |  |  |  |  | 1 |  | 1 |
| theInviteDesignDoorOpensTheKit |  |  |  |  |  | 1 |  | 1 |
| theMenuHeroRollsToTheNextQuestion |  |  |  |  |  | 1 |  | 1 |
| theShellOpensWithoutSignal |  |  |  | 1 |  |  |  | 1 |
| whatsNewOpensFromTheVersionLine | 1 |  |  |  |  |  |  | 1 |
| **failed tests** | 238 | 215 | 248 | 210 | 221 | 293 | 204 | 1629 |
| **failing specs** | 73 | 65 | 79 | 69 | 70 | 93 | 65 | 118 |

Three more desktop-only specs (missed by the first pass, which skipped names with digits):
- gold07RsvpCascade:204/229 — C1. "0 confirmed · 6 replies still out" is in .who-confirmed, on Your plan.
- theGuestsKitOpensInHostv2:80 — (a). The test opens Guests through Your plan (openSectionByName at 390), and Back returns to Your plan, which is "the board as it was". Re-pin to the tab the kit was opened from, not h2.ask.
- theCountFitsAt320:10 — C1 plus a coverage gap. `.efold`, which holds the handle, is display:none in the shell's plan view (styles.css:9877). The spec measures a handle with no box (gap −667). Guard: assert .efold-grab is visible before measuring, and find out where the handle lives now.

## Merge of origin/main (.12, 890dc528), per the coordinator

Merged without rebasing, as 6bd6617d7. Conflicts resolved:
- whatsNew.json: kept both sides. Dropped our "v2026.12.01.18" entry, because main re-dated the same text as v2026.12.02.1.
- playwright.config.mjs: NON_RESPONSIVE keeps both lists.
- fixtures.mjs openSectionByName: main's 7d263f0 hunk (open `[data-shell-menu]` only when the rail row is hidden), routed through this branch's openShellMenu. C5 (Escape an open .sheet first) is still to do.
- styles.css: kept this branch's `.gk-v2[data-beside] .tablet .action` (static, full width; aLongActionLeavesTheMore), which supersedes main's `max-width:calc(100% - 192px)`. Kept main's Create, Record payment and receipt blocks.

After the merge:
- e2e:build passes, and vitest passes 276/276 (whatsNewIsCurrent passes too).
- Smoke runs on mobile, tablet-land and desktop pass 40 of 44: aLongActionLeavesTheMore, theInviteColorsSitByThePreview, theHiringPageCountsConflicts, theCalendarShowsTheHourAndTheSky and escapeClosesWhatItOpened all pass.
- New from main: aFullBarBuysTheLiquor (desktop-only, 4 tests) fails here as C2+C3. It reads `.sheet .fgroup` (Drinks) and `[data-food-section="bringing"]` from the Food sheet, and the Bar / Beverage row from the Money sheet; on this branch both are one tap down. This is a food spec, so it goes to the sheets session along with the six.

## Shared helpers: C4, C5, C7 (fixtures.mjs)

- C5, `closeOpenSheets`: blur, then Escape up to twice while a `.sheet` is open, before the rail or ☰ is walked.
- C7, `railRow`/`openRailRow`: rail rows never match the plan switcher (`[data-shell-plan]`, whose label carries the plan's name), and the row clicked is the visible one, opening the sidebar first where it slides in. This keeps the 7d263f0 condition.
- C4:
  - `openMenuDoor` gains a phone branch for the new shell (Your plan → `[data-yp-section]` row: You & settings, Ask, Feeling stuck?, the Pass).
  - `openJumpTo` gains the new shell (Your plan on a phone; the sidebar from 768).
  - `passRow` adds `[data-yp-section="pass"]` and the sidebar's `.srail-pass`.
- C1 and C6 are per-spec (goToStage 'Your plan'; spec-local `.srail-row` clicks → openSectionByName/openMenuDoor), so they are handled in step 2.

Measured against the matrix (same specs, mobile + tablet). Thirteen helper-dependent specs went from 82 failures to 40:

| spec | before | after |
|---|---|---|
| hostSignalsAreCollectable | 8 | 0 |
| theHostCanTurnTheLightsOn | 4 | 0 |
| passSalesPausedSaysPaused | 2 | 0 |
| everyTownFieldUsesTheList | 1 | 0 |
| whatsNewOpensFromTheVersionLine | 1 | 0 |
| thePassIsOnTheBoard | 8 | 3 |
| recoverySurface | 8 | 4 |
| aSecondPartyIsFreeToPlan | 8 | 4 |
| restoreCountsTellTheTruth | 4 | 2 |
| operationalFailuresReport | 10 | 9 |
| whatSurvivedTheRetirement | 9 | 8 |
| nothingReadsDarkOnDarkInLight | 8 | 8 |

On desktop and tablet-land: everySectionHasADisplayHeadline 2 → 0 and thePassIsOnTheBoard is green; aSecondPartyIsFreeToPlan and theProfileFollowsTheAccount remain.

What remains is spec-local doors (`.ev-eyebrow`, spec-local `.srail-row` "You & settings", a `/^The One-Event Pass/` role name) and C2/C3 (step 2).

statusInkReadsOnScreen:167 ("After", mobile) now fails 2 tests: `.mega-sub, section > .empty` is not on After. It fails the same way with the pre-change fixtures, so it is not from this change. It came in with the .12 merge or is newly reached. To classify.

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

## Merge of origin/flip-triage-sheets (6e5557fd6), per the coordinator

Merged without rebasing. fixtures.mjs merged cleanly: their toFoodSheet change sits alongside our C4/C5/C7 changes, and aFullBar uses our openMoneySheet. Conflicts:
- toast portal (HostShellV2): took theirs, which is the newer form of the same fix (with a sheet open, the line goes into the sheet's own slot).
- SELF_PINNED: kept main's theInviteColorsSitByThePreview.
- whatsNew.json: ours, a superset; theirs had no entries ours lacked, and the flip's entry already sits first among the 12/1 entries.
- this log: both sides kept.

After the merge:
- e2e:build passes; vitest 276/276.
- Smoke run: 176/176 passed on mobile, tablet and desktop. It covered the six food specs, aFullBarBuysTheLiquor, theHiringPageCountsConflicts, yourWordsStayWithTheirEvent and hostSignalsAreCollectable.

## The rule for triaging the failures (owner, 12/2/2026, about 11 PM EST, via the coordinator)

The old parts, and the old shell at its cutover, stay reachable behind `?parts=old` / `?shell=old` **until the owner says to cut them off**. That is at least a month and no later than 6/2/2027. Today both flags are read per link only: there is no sticky per-device choice to mirror (HostShellV2 ~1563, comment updated to say so).

- **The old path is frozen as of release v2026.12.03.1** (shipping 12/2 with the diet system, host voice, policy fixes and retention work), like the CRA donor. Everything up to that release reaches both paths. After it, new UI work goes to the new path only; security, data-loss and data-integrity fixes still land on both. The owner may still say "wait".
- **No sticky per-device choice:** the old path opens by link only (coordinator's recommendation to the owner).
- **Integrity exceptions to the freeze (owner-sanctioned, from send-sheet-clarity @ 0e4f877a, Guests audit 12/3/2026):**
  - **F-07**, `hostv2/src/InviteToTheList.jsx`: each one-guest row's reason comes from `reachReason`. A mistyped address reads "Check the address…"; no contact reads "No email or phone yet — add how to reach them in Guests." The summary names the `noContact` guests. Integrity: no guest is silently dropped, and no two lines contradict each other.
  - **F-12**, `hostv2/src/HostShellV2.jsx`, in the old draft sheet's reply-link box (~22118): "Sign in to save this plan" now also requires `isSupabaseConfigured()`, matching the button's condition. Integrity: no promise of an action that isn't offered.
  - **Reaching both paths through the shared lib, with no old-component diff:** the inviteSend 403/409 words, `inviteContacts.emailBad`, and commApi `detail`.
- **Removal is its own release**, and only on the owner's word.

How each failing spec is handled. No coverage is deleted:

| Case | Do |
|---|---|
| It tests old-default behavior that still matters while the old path is reachable | **Pin to old:** `?parts=old` (or `?shell=old`), and keep its assertions |
| It tests behavior the new parts replace | **Move to new:** point it at the new path (door, part page, or the sheet one tap down) and keep its assertions |
| The new path lost something the spec guards | **(b) product fix**, red-first |
| It passes without reaching its screen | **Coverage guard:** assert the screen was reached, and watch the guard fail when it is not |

- **"Without the flag … unchanged" specs:** the (a) pins already classified (messagesNeverCountWhatTheyCouldntRead, remindersSayWhereTheirCountComesFrom, theInviteDesignDoorOpensTheKit, whatCouldGoWrongHasItsPage, and the like) are **pin to old**, re-pinned to `?parts=old`. They are the old path's regression guards for as long as it is reachable.
- **The old-path smoke set** (new; it runs every release): a short spec on `?parts=old` (and `?shell=old`) at phone and iPad widths. It opens each part, checks the part renders, saves one edit, reloads, and checks the edit is still there, so the fallback cannot rot silently. It is added in step 2, alongside the per-spec work.

## Re-measure on main v2026.12.03.1 (12/3, b04896508, e2e:build, one project per run, --retries=0)

Main (492d83ed) merged into this branch, then the whole suite run one project at a time. Every number
below is counted from the run logs; nothing is extrapolated.

### By project

| project | baseline failed | now failed | change | now passed | now skipped | time |
|---|---|---|---|---|---|---|
| mobile | 238 | 160 | -78 | 1059 | 107 | 30.3m |
| landscape | 215 | 154 | -61 | 1033 | 139 | 30.3m |
| tablet | 248 | 174 | -74 | 968 | 184 | 32.2m |
| tablet-land | 210 | 145 | -65 | 1030 | 151 | 29.3m |
| tablet-tall | 221 | 149 | -72 | 1048 | 129 | 30.2m |
| desktop | 293 | 221 | -72 | 2393 | 150 | 1.1h |
| wide | 204 | 140 | -64 | 1039 | 147 | 29.5m |
| **total** | **1,629** | **1,143** | **-486** | | | about 4.0h |

### By spec group

| group | baseline specs | baseline failed | now specs | now failed |
|---|---|---|---|---|
| food (six specs, sheets session) | 6 | 336 | 0 | 0 |
| baseline non-food specs, now green | 27 | 323 | 0 | 0 |
| baseline non-food specs, still failing | 85 | 970 | 85 | 949 |
| newly failing (not in the baseline) | 0 | 0 | 29 | 194 |
| **total** | **118** | **1,629** | **114** | **1,143** |

Of the baseline specs still failing: 8 fail fewer tests than before, 76 are unchanged, and 1 fails more
(everySheetKeepsTheCohesionRules, 32 → 37).

**The newly failing specs come with main.** 29 specs / 194 failures were not in the baseline. 7 of
them are files main added (afterIsAPath, theDayIsAPath, theDaySettles, aPescatarianGetsAMain,
makeItYoursHasItsPage, theInviteSheetColorsSitByThePreview, yourPlanIsAColumnAndAPanel). The other 22 are
older, unchanged-or-edited files; the likely cause is that they now meet main's new Day / After / Make it
yours paths. Main ships those paths behind
`?parts=new` (e.g. 7bc1385f2 "…(?parts=new)"), and this branch makes new the default. Two samples were
read, not all 29: dayOfChecklist fails because `.dayof-card` now matches two elements (the Day path's card
and the old one); makeItYoursHasItsPage on desktop finds no `[data-parts-kit]`. The remaining 27 are
unread. Expected class: (a) pin to `?parts=old`, or a door to the new path, per spec. This is a
classification, not yet a measured result.

### What the remaining failures stop on

The group is the selector or file where each failure stopped first, taken from the logs. That is the
measured fact. The cause is inferred from the selector.

| group | specs | mobile | landscape | tablet | tablet-land | tablet-tall | desktop | wide | total |
|---|---|---|---|---|---|---|---|---|---|
| assertion in spec (value/premise) | 51 | 72 | 75 | 58 | 64 | 66 | 111 | 62 | 508 |
| C2/C3 sheet or card one tap down (part page) | 31 | 37 | 42 | 36 | 37 | 37 | 50 | 38 | 277 |
| other locator in spec | 30 | 25 | 15 | 29 | 20 | 22 | 40 | 20 | 171 |
| C1 board block not on Next step | 9 | 22 | 18 | 22 | 22 | 22 | 18 | 18 | 142 |
| C6 spec-local .srail-row | 10 | 0 | 0 | 27 | 0 | 0 | 0 | 0 | 27 |
| stops in fixtures.mjs (helper) | 3 | 4 | 4 | 2 | 2 | 2 | 2 | 2 | 18 |

### The shared-helper fixes that remain

- **C4, C5, C7 (fixtures.mjs): spent.** Only 18 of 1,143 failures (3 specs) stop inside fixtures.mjs
  (lines 339, 541/543, 758). There is no shared-helper lever left that clears more than single digits.
- **C1 (goToStage 'Your plan' before reading a board block):** 142 failures in 9 specs stop on a board
  block (`.dayof-card`, `[data-who-questions]`, `.efold*`, `.then-fold`, `[data-day-alert]`). The fix is
  spec-local, one call per spec, not a helper. Some of the `.dayof-card` rows overlap with main's Day
  path (above). Expected clear if the fix holds: up to 142. Not measured.
- **C6 (spec-local `.srail-row`):** 27 failures in 10 specs, tablet only. Spec-local
  (`openSectionByName`). Expected clear: up to 27. Not measured.
- **C2/C3 (one tap down to a part page's sheet or cards):** 277 failures in 31 specs. The helpers exist
  (openVendorCards, openMoneySheet, the food door), but each spec has to call the right one. Expected
  clear: most of 277. Not measured.
- **Asserting inside the spec (508) and other locators (171):** per-spec reading. This is where the (a)
  pins, the (b) product fixes (accessible names, sized-for line, lodging width, entrance motion, buffet
  sentence) and the 29 main-path specs sit.

### Earliest green, EST (estimate, not measured)

- One full verification pass of all seven projects takes about 4.0h wall time (measured above). A PR
  needs at least two: one after the fixes, one after the last merge of main.
- What is left is spec-local work in 114 specs. No single change clears more than about 140 failures.
- Rate assumption (not measured): about 20–25 specs a day fixed and checked on the touched specs at all
  seven projects. That makes 5–6 working days of fixes, plus two full passes.
- **Earliest green: Thursday 12/10/2026, end of day EST.** Realistic: Friday 12/11 to Monday 12/14 EST.
- **What moves it earlier:** a ruling that all 29 main-path specs pin to `?parts=old` in one sweep
  (194 failures, no per-spec reading). Parallel sessions on disjoint spec groups.
- **What moves it later:** each main merge that ships a `?parts=new`-only path. The 12/3 merge added
  29 specs / 194 failures in one merge. Owner rulings still open on the (b) rows. Any (b) that
  turns out to be a real product bug needs red-first work, not a door.

### All seven projects, failures per spec (b04896508)

| spec | mobile | landscape | tablet | tablet-land | tablet-tall | desktop | wide | total | baseline |
|---|---|---|---|---|---|---|---|---|---|
| twoAndADoorOnBothScreens | 7 | 7 | 7 | 7 | 7 | 7 | 7 | 49 | 49 |
| everySheetKeepsTheCohesionRules | 10 | 20 |  |  | 6 | 1 |  | 37 | 32 |
| anOpenCardHoldsStill | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 35 | 35 |
| theHostPostsAnUpdate | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 35 | 35 |
| aVenueAddressIsFoundWhole | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| handlingTheVenueMyself | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| oneLitButtonOnTheDay (new) | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 |  |
| oneTapForAShelf | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| pinnedTotalCountsWhatItPrices | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| theBudgetDropsTheGroceries | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| whichRegionalAnswer | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 28 | 28 |
| nothingReadsDarkOnDarkInLight | 4 | 2 | 4 | 4 | 4 | 4 | 4 | 26 | 26 |
| aRateIsNotFree | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| aSettledValueIsGreen | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| aSheetFillsTheColumnAndTheScreen |  |  |  |  |  | 21 |  | 21 | 21 |
| dayOfChecklist (new) | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |  |
| guestChipsSizedToTheEvent | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| lightSectionsSitOnPanels | 4 | 2 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| ourDateArguesWithItsSource | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| priceVintageIsDerived | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| sendTheDetailsFromYourPhone | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| theClosingWindowLeads | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 | 21 |
| theDayIsAPath (new) | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |  |
| theListShowsBeforeTheDoorsOpen (new) | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 21 |  |
| whatSurvivedTheRetirement | 3 | 2 | 5 | 2 | 2 | 2 | 2 | 18 | 20 |
| boardMatrix | 4 |  | 4 | 4 | 4 |  |  | 16 | 16 |
| aChosenCatererReplacesTheGroceries | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| decisionIdentity | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| finishedChecksFoldAway (new) | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 |  |
| frameCorners |  | 2 | 2 | 2 | 2 | 3 | 3 | 14 | 14 |
| oneLookForSelected | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| oneWayOutOfASection | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| readingAReplySaysSignInFirst | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| sheetSectionsStandOut | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| tablesSeatPeople | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| thePeopleRowFitsAt390 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| theRunningTotalCoversNoAction | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| twoGroupsOneLetter | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 14 | 14 |
| aSecondPartyIsFreeToPlan | 2 | 1 | 2 | 2 | 2 | 2 | 2 | 13 | 19 |
| motionContinuity | 1 | 1 | 1 | 2 | 2 | 2 | 2 | 11 | 11 |
| lensCountsMatchRows | 1 | 1 | 3 | 1 | 1 | 1 | 1 | 9 | 9 |
| operationalFailuresReport | 4 |  | 5 |  |  |  |  | 9 | 10 |
| theNudgeGoesToTheOnesWhoHaventAnswered | 2 | 1 | 2 | 1 | 1 | 1 | 1 | 9 | 10 |
| decideTheMenuBeforeTheShop |  |  |  | 2 | 2 | 2 | 2 | 8 | 8 |
| makeItYoursHasItsPage (new) |  |  |  |  |  | 8 |  | 8 |  |
| runTwoScreensTellOneStory |  |  |  | 2 | 2 | 2 | 2 | 8 | 8 |
| aReadClockIsNotHerClock (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| aTypedPriceKeepsItsCents | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| afterIsAPath (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| gold01CreationTruth | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| oneLitButtonOnAfter (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| theAlbumRowAddsTheLink (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| theBudgetPartReadsTheLocalPrices | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| theDayBeforeHasTheWeather | 2 | 3 | 2 |  |  |  |  | 7 | 7 |
| theDaySettles (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| theGiftLogLivesOnTheGuestRows (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| theInviteWearsItsColors (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| theReasonWrapsNotCuts | 2 | 1 | 2 | 1 |  | 1 |  | 7 | 7 |
| theStayKnowsTheParty | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| theThenRowsHoldStill | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| threeLayersOfPrice | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 | 7 |
| wandaHerNight (new) | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 7 |  |
| checklistFollowsDecisions |  |  | 2 | 1 | 1 | 1 | 1 | 6 | 6 |
| lodgingWearsTheAppFrame |  | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 6 |
| anEmptyCountRecordsNothing (new) |  | 1 |  | 1 |  | 2 | 1 | 5 |  |
| aFailedBriefMakesNoLink |  |  |  |  |  | 4 |  | 4 | 4 |
| recoverySurface |  |  | 4 |  |  |  |  | 4 | 8 |
| runThreeScreensSaySo |  |  |  | 1 | 1 | 1 | 1 | 4 | 4 |
| taskOwnership |  |  | 4 |  |  |  |  | 4 | 4 |
| theAllInPerHeadMultipliesOut |  |  |  | 1 | 1 | 1 | 1 | 4 | 4 |
| theChecklistOpensInPlace |  |  |  |  |  | 4 |  | 4 | 4 |
| theRevealCountsTheWholeList |  |  |  | 1 | 1 | 1 | 1 | 4 | 4 |
| typingIsSubmitting |  |  |  | 1 | 1 | 1 | 1 | 4 | 4 |
| aFinishedGroupCollapses | 1 | 1 | 1 |  |  |  |  | 3 | 3 |
| fiveNightsSurviveCreation |  |  | 3 |  |  |  |  | 3 | 3 |
| ourPickSaysWhyInPlace | 1 | 1 | 1 |  |  |  |  | 3 | 3 |
| theInviteSheetColorsSitByThePreview (new) |  |  |  |  |  | 3 |  | 3 |  |
| thePassIsOnTheBoard |  |  | 3 |  |  |  |  | 3 | 12 |
| theVendorHintCountsTheGuestList | 1 | 1 | 1 |  |  |  |  | 3 | 3 |
| typeParity |  |  |  |  |  | 3 |  | 3 | 4 |
| vendorEmailIntake | 1 | 1 | 1 |  |  |  |  | 3 | 3 |
| whatsCountedOpensInPlace |  |  |  |  |  | 3 |  | 3 | 3 |
| aPescatarianGetsAMain (new) |  |  |  |  |  | 2 |  | 2 |  |
| aPlannedCountOutranksAShortRoster |  |  |  |  |  | 2 |  | 2 | 2 |
| borrowedPlaybook |  |  | 2 |  |  |  |  | 2 | 2 |
| gold07RsvpCascade |  |  |  |  |  | 2 |  | 2 | 2 |
| heroAsksSomething | 1 |  | 1 |  |  |  |  | 2 | 2 |
| lightThemeContrast |  |  |  |  |  | 2 |  | 2 | 2 |
| oneAllergyStep |  |  |  |  |  | 2 |  | 2 | 2 |
| restoreCountsTellTheTruth |  |  | 2 |  |  |  |  | 2 | 4 |
| sharingTheInviteCreditsIt |  |  |  |  |  | 2 |  | 2 | 2 |
| statusInkReadsOnScreen (new) | 2 |  |  |  |  |  |  | 2 |  |
| theBudgetSlotIsNotScolding |  |  |  |  |  | 2 |  | 2 | 2 |
| theFoodSectionIsFoundByItsOldWord |  |  |  |  |  | 2 |  | 2 | 2 |
| theHostTurnsOnAHashtag (new) |  |  |  |  |  | 2 |  | 2 |  |
| theSmallSheetsSayItPlainly (new) |  |  |  |  |  | 2 |  | 2 |  |
| theTallBoardHasNoEmptyBand |  |  | 1 |  | 1 |  |  | 2 | 2 |
| theWalkerReachesThePlan |  |  |  |  |  | 2 |  | 2 | 2 |
| a11yFloor (new) |  |  |  |  |  | 1 |  | 1 |  |
| aPhoneReachesDateAndTime |  |  |  |  |  | 1 |  | 1 | 1 |
| everySheetHasAGrabberAndDone (new) |  |  |  |  |  | 1 |  | 1 |  |
| everyTapIsFortyFourSquare (new) | 1 |  |  |  |  |  |  | 1 |  |
| ignitionBudget |  |  | 1 |  |  |  |  | 1 | 1 |
| messagesNeverCountWhatTheyCouldntRead |  |  |  |  |  | 1 |  | 1 | 1 |
| nothingKnownIsAskedAgain (new) | 1 |  |  |  |  |  |  | 1 |  |
| nothingPressableIsUnderTheFloor |  |  |  | 1 |  |  |  | 1 | 1 |
| oneBoardOneCountOfOpenSteps (new) | 1 |  |  |  |  |  |  | 1 |  |
| oneLitButtonOnTheBoard (new) |  | 1 |  |  |  |  |  | 1 |  |
| remindersSayWhereTheirCountComesFrom |  |  |  |  |  | 1 |  | 1 | 1 |
| theCountFitsAt320 |  |  |  |  |  | 1 |  | 1 | 1 |
| theGuestsKitOpensInHostv2 |  |  |  |  |  | 1 |  | 1 | 1 |
| theShellHasFourTabs (new) |  |  |  |  |  | 1 |  | 1 |  |
| upNextGoesWhereTheRowGoes (new) |  |  |  |  |  | 1 |  | 1 |  |
| yourPlanIsAColumnAndAPanel (new) |  |  |  |  |  | 1 |  | 1 |  |

## Full re-measure on the merged helpers (12/3, cadf5b0e3, e2e:build, one project per run, --retries=0)

Measured after merging p1 (094a459d5), p2b (4edb6d3) and p3 (42c0be280) with my own fixes. The helpers
were parallel sessions on disjoint spec groups (coordinator-approved, owner OK).

| project | baseline (12/2) | 12/3 | cadf5b0e3 |
|---|---|---|---|
| mobile | 238 | 160 | 13 |
| landscape | 215 | 154 | 23 |
| tablet | 248 | 174 | 7 |
| tablet-land | 210 | 145 | 4 |
| tablet-tall | 221 | 149 | 10 |
| desktop | 293 | 221 | 12 |
| wide | 204 | 140 | 6 |
| **total** | **1,629** | **1,143** | **75** |

Every one of the 75 is accounted for. These are exact per-spec counts from the r4 logs:
- 53 were fixed on head before this run ended, but merged after it started:
  - everySheetKeepsTheCohesionRules (p3): 37;
  - aReadClockIsNotHerClock (the owner's GO 12/3): 7;
  - aPartsMoreSheetHoldsTheFocus (the beside-card trap): 4;
  - heroAsksSomething (p3): 2;
  - theChecklistOpensInPlace (p2b): 2;
  - typeParity, the docked title (p3): 1.
- 19 were label-in-name fallout from 1c6954c64. Specs read a sidebar row by an exact name or by aria-label;
  rows are now named through aria-labelledby (label, then state). Affected: frameCorners 14 and
  theNumbersAgree 3 (namesfix 73c301c90), plus rosterDetailPanel 2 (954aaca5a, which also covers
  frameCorners:70). Assertions are unchanged.
- 3 were not reproduced on head. All three passed when re-run on 3171502c1:
  - theAnalyticsNoticeStandsOut, mobile (ECONNRESET in its route proxy);
  - gold07RsvpCascade:231, desktop;
  - theShellOpensWithoutSignal:94, desktop (service-worker controller wait).

### Product fixes this session (each red first; the commit bodies carry the counts)

| commit | fix |
|---|---|
| 987c7d402 | flipReorder: a hidden list records no positions; a row travels only when what is above it changed |
| 48af96e40 | After keeps the typed gift amount: kitUi's Head/Card are module-level (data loss) |
| 1c6954c64 | WCAG 2.5.3: sidebar rows are named by what they show, through aria-labelledby |
| df1ea22e2 | Money's "sized for N guests" line; partFeatureMap money-sized |
| 8c5e3481b | Lodging reserves the new shell's 260 sidebar at 1920 |
| 140d0b0ad | Who sits where carries the buffet sentence; partFeatureMap seating-buffet |
| ad2a25218 | Part pages rise from the row that opened them, with the sheets' keyframe and tokens |
| d6f903a25 | People's disclosures keep keyboard focus (W8) |
| 180df1d26 | The late-work chevron reads in dark (--warn) |
| 6a7b9a305 | "a cookout", not "a the cookout" (aOccasion) |
| 4ef6e37ae | The Day says what it read of a bare hour (the owner approved the renders) |
| 39d1c6d73 | A part page's ⋯ sheet holds focus over the beside card (diagnosed by p1) |
| p3: 1c654f148, dbddfd9e7, 42c0be280, e55dae9 | sidebar progress type; the budget question at 52px; the ☰ hit area; part-page cohesion |

Logged, not fixed:
- rowEnter reads Date.now(), so a frozen test clock keeps its entrance gate open. The spec waits for the
  animation instead (p2b).
- sheetSettled could await cardin generally.

## The final re-measure (12/3/2026, measured)

Head 285cc93e7: app code identical to 3171502c1; the two commits after it are this file only. All seven
projects, `--retries=0`, one run at a time.

| Project | Passed | Failed | Flaky | Skipped |
|---|---|---|---|---|
| mobile | 1,233 | 0 | 0 | 98 |
| landscape | 1,198 | 0 | 0 | 133 |
| tablet | 1,151 | 0 | 0 | 180 |
| tablet-land | 1,186 | 0 | 0 | 145 |
| tablet-tall | 1,208 | 0 | 0 | 123 |
| wide | 1,190 | 0 | 0 | 141 |
| desktop | 2,628 | 2 | 0 | 144 |
| **Total** | **9,794** | **2** | **0** | **964** |

1,629 (12/2 baseline) → 1,143 (12/3) → 75 (r4) → **2**. Both were root-caused from their own failure
artifacts and a probe, not re-run, and fixed:

1. eachPartHasItsPage:128 (1194, food: ⋯ opened nothing). PRODUCT DEFECT, mine (ad2a25218). The rise rule
   `.gk-part:not([data-under])` matched again the moment a card over the page closed, so the whole page
   dropped to translateY(320px) at 0.4 opacity and climbed back for 457ms after every card. A probe measured
   it; the tap on ⋯ landed during the climb. Fix 5aa9cbcbb: a page is risen once its rise ends or a card opens
   over it, and a risen page does not replay. Red first: the new test "the page holds still when a card over
   it closes" failed at all seven widths, then passed. eachPartHasItsPage, motionContinuity and
   aPartsMoreSheetHoldsTheFocus pass on desktop (120 passed).
2. gold07RsvpCascade:231 (30s test budget). SPEC STRUCTURE, after the flip. Food, Your money and Who sits
   where are now each a part page with the list one tap down. The spec walked four doors twice in a row,
   with about 4.6s of fixed settles per walk. It took 27.3s of 30s on one desktop worker alone, so a full run's
   load pushed it over. Fix 555981b4b: the two host reads are independent (own contexts, own seeded plan) and
   now run side by side, in 15.5s. Every assertion and the 30s budget are unchanged. It runs on desktop
   only.

## Watched (passed in the final run; each failed once in an earlier run)

The next occurrence goes straight to the cause, not to a re-run:

| Spec | Passed in the final run | Depends on | If it fails, look at |
|---|---|---|---|
| theAnalyticsNoticeStandsOut (failed once on mobile, r4) | all 7 projects | THE NETWORK PROXY: `mapHost` serves `ngw.test` by `route.fetch` through Node to 127.0.0.1 on the preview port. The r4 failure was ECONNRESET in that fetch, not an assertion. | The error text. A socket error means the preview server dropped the connection (load, or a restart mid-run), not the notice. |
| theShellOpensWithoutSignal:94 (failed once on desktop, r4) | all 7 projects | THE SERVICE WORKER: `controlled()` waits up to 20s for the worker to install, precache and take control before the offline reload. | Whether the failure is in `controlled()` (worker install time under load) or after `setOffline` (a real offline-shell break). |
| gold07RsvpCascade:231 | failed; fixed above | TIMING: the 30s test budget across two host walks. Now 15.5s alone. | The duration in a list reporter. If it creeps back toward 30s, a door got slower. |
