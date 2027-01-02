// ─── LAYER-2 HARNESS — the scripted browser matrix (process ask, 2026-07-22) ──
// Runs the BUILT bundle under vite preview on its own port (never the dev
// server), one fresh browser context per test — the user's real browser and
// localStorage are never touched. Requires Node ≥ 18 on PATH (the repo default
// shell resolves v16 first):  PATH="$(brew --prefix node)/bin:$PATH" npm run test:e2e
import { defineConfig, devices } from '@playwright/test';
import { previewUrl } from './deployBase.mjs';

// ─── EVERY PORT IS AN ENV VAR WITH TODAY'S NUMBER AS ITS DEFAULT (12/14/2026) ──
// The specs read PW_SYNCTEST_PORT, PW_RSVPSYNC_PORT, PW_PASSGATE_PORT and
// PW_PASSSIGNIN_PORT (and now PW_BASE_PORT, PW_GOLD07_PORT) with these same
// numbers as fallbacks. The config used to hardcode them, so moving one side
// without the other gave ERR_CONNECTION_REFUSED on every test, which read as a
// product failure. Both sides now read the same names: set none and nothing
// moves; set all by one offset and everything moves together. Use
// scripts/pwslot.sh to do that; never set one by hand (e2e/README-parallel.md).
// test/e2ePortsComeFromTheEnvironment.test.mjs fails on any literal outside
// this shape. PW_WORKERS caps workers for a run sharing the machine.
const BASE_PORT = Number(process.env.PW_BASE_PORT || 5233);
const SYNCTEST_PORT = Number(process.env.PW_SYNCTEST_PORT || 5244);
const GOLD07_PORT = Number(process.env.PW_GOLD07_PORT || 5255);
const PASSGATE_PORT = Number(process.env.PW_PASSGATE_PORT || 5266);
const RSVPSYNC_PORT = Number(process.env.PW_RSVPSYNC_PORT || 5277);
const PASSSIGNIN_PORT = Number(process.env.PW_PASSSIGNIN_PORT || 5288);

// Specs whose every test calls setViewportSize (or a boot() helper that does).
// See the note above `projects` for why this is per-test, not per-file.
const SELF_PINNED = [
  // Its own viewport, 390x844 (each Your money row lands on its own content; owner 1/1/2027).
  '**/everyMoneyRowLandsOnItsOwnContent.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (the menu call opens the menu and locks it; owner 1/1/2027).
  '**/theMenuCallOpensTheMenu.spec.mjs',
  // Its own viewport, 390x844, flat and depth (the unpriced meal's words stay on their row; 1/2/2027).
  '**/theMealRowStaysOnItsCard.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (a tap on a "Nice to note" choice saves that choice; owner 1/2/2027).
  '**/aNiceToNoteRowSavesItself.spec.mjs',
  // Their own viewports, 390x844 and 1440x900 (the allergy step leaves Next step; the age keys line up).
  '**/theAllergyStepLeavesNextStep.spec.mjs',
  '**/theAgeStepperLinesUp.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (the calls page counts calls in one line; audit batch 9, W15).
  '**/theCallsCountIsOneLine.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (the day-of list splits on a plan with an ordinary id; audit batch 9, 3.7).
  '**/theDayListSplitsOnARealPlan.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (no overspend line under a step that is not about money; audit batch 9, 3.s3).
  '**/aStepSaysItsOwnReason.spec.mjs',
  // Its own viewports, 320x700 to 1440x900 (a long town wraps inside its venue key; audit batch 9, 3.11).
  '**/aLongKeyShowsItsWholeLabel.spec.mjs',
  // Its own viewports, 390x844 to 1440x900 ("Open rentals" opens the list; the picked money line's labels are whole; owner 12/31/2026).
  '**/openRentalsLandsOnTheRentals.spec.mjs',
  // Its own viewports, 844x390 to 1440x900 (an opened moment's dial, its name and Done fit the screen; owner's iPad 12/30/2026).
  '**/theOpenedMomentFitsTheScreen.spec.mjs',
  // Its own viewports, 1024x650 to 2560x1440 (the Calendar's month is whole in a short window; owner's iPad 12/30/2026).
  '**/theCalendarFitsAShortWindow.spec.mjs',
  // Its own viewports, 390x844 to 2560x1440 (on the day, the step happening now is the screen; owner 12/30/2026).
  '**/theStepHappeningNowIsTheScreen.spec.mjs',
  // Its own viewport, 390x844 (only a price the host paid counts as spent: the words on the shopping list and Your money; owner 12/16/2026).
  '**/onlyAPaidPriceIsSpent.spec.mjs',
  // Its own viewports, 390x844 to 2560x1440 (the opened line at the store; owner 12/29/2026, the eggs panel and "Swipe on panel too").
  '**/theEggsPanel.spec.mjs',
  // Their own viewports (batch 2 screens, 12/28-29/2026).
  '**/aHeadlineNeverSplitsAWord.spec.mjs',
  '**/aPartThatNeedsYouIsAmberOnTheBar.spec.mjs',
  '**/theNextStepChoicesSayWhatTheyMean.spec.mjs',
  '**/theStepItIsOnHasRoundCorners.spec.mjs',
  '**/theTopKeyCoversNothing.spec.mjs',
  '**/theVendorBalanceIsNeverCut.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (the food total is the shopping list; owner 12/29/2026 "Yes mock up").
  '**/theFoodTotalIsTheList.spec.mjs',
  '**/everyLateRowCanBeFinished.spec.mjs', // its own viewports, 390x844 and 1440x900 ("1 late" can be finished; owner 12/29/2026)
  '**/aCommaPriceIsRefused.spec.mjs', // its own viewports, 390x844 and 1194x834 (one money reader; 12/29/2026)
  '**/aTickIsRoundWithNoBox.spec.mjs', // its own viewports, 390x844 and 1194x834 (a tick is not a chosen key; 12/29/2026)
  '**/aRowOfKeysKeepsItsMarksLevel.spec.mjs', // its own viewports, 188 to 3440 (keys in a row keep their marks level; 12/28/2026)
  // Its own viewports, 390x844 to 1440x900, flat and depth (one title, one Settings and help, no ☰ beside the sidebar; owner 12/28/2026).
  '**/noRepeats.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (Gear's refusals are read where they are said, and Who sits where states a size before anyone is named; 12/29/2026).
  '**/gearAndSeatsBrowserCheck.spec.mjs',
  // Its own viewports, 360 to 1440, dark and light (a Paid box on every row she buys; owner 12/28/2026 "Build shopping").
  '**/aPaidBoxOnEveryRow.spec.mjs',
  // Its own viewports, 360 to 3440 (an amount she paid ticks its line; owner's Galaxy markups 12/28/2026).
  '**/aPaidItemIsBought.spec.mjs',
  // Their own viewports, 390x844 to 1440x900 (a suggestion list moves nothing beside its field; a turned iPad keeps her place; iPad walk 12/28/2026).
  '**/aSuggestionListMovesNothingBesideIt.spec.mjs',
  '**/turningTheIpadKeepsHerPlace.spec.mjs',
  // Its own viewports, 360, 390 and 412, dark and light (Next step's header is one row on the tabs' line, to 3440 wide, owner 12/28/2026).
  '**/nextStepSharesTheNameRow.spec.mjs',
  'everyLightKeepsItsTone.spec.mjs',   // opens at its own viewport (dotDomeFixture)
  // Its own viewports, 667x375 to 932x430, dark and light (a sideways phone shows whole things; 12/26/2026).
  '**/sidewaysShowsWholeThings.spec.mjs',
  // Its own viewports, 1280x720 to 3440x1440, dark (on a desktop a panel holds its own parts; desktop walk 12/29/2026).
  '**/aDesktopPanelHoldsItsParts.spec.mjs',
  // Its own viewports, 1024x768 to 1440x900, dark and light (Your plan beside the sidebar is a compact grid; owner 12/26/2026).
  '**/yourPlanCompactGrid.spec.mjs',
  // Its own viewports, 1024x690 to 1280x720, light and dark (a sideways iPad inside a browser window shows whole keys and words; owner 12/29/2026).
  '**/anIpadInABrowserShowsWholeThings.spec.mjs',
  // Its own viewports, 667x375 to 1024x768 (Next step's keys end inside the middle panel).
  '**/theNextStepKeysStayInTheirPanel.spec.mjs',
  // Its own viewport, 390x844 (a guest's bracketed words stay whole and only an allergy is called one; owner's iPad 12/26/2026).
  '**/aBracketStaysWhole.spec.mjs',
  // Its own viewports, 1180x820, 1210x834 and 1366x1024, clear of the iPad's status bar (a part page's progress line, name and menu stand clear; one rule in the sidebar; owner's iPad photos 12/26/2026).
  '**/aPartPagesTopRowsStandClear.spec.mjs',
  // Its own viewports, 1024x768 to 1280x800 (Next step's Calendar column follows the rail tokens; 12/26/2026).
  '**/nextStepCalendarColumn.spec.mjs',
  // Its own viewports, 390x844 and 360x780 (no sheet name is cut; Done closes it from the back line; owner 12/26/2026).
  '**/noSheetNameIsCut.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 690x1000 (a drinks step lands on the drink rows; 12/25/2026).
  '**/aDrinksStepLandsOnTheDrinkRows.spec.mjs',
  // Its own viewports, 768x1024 and 1194x834 (the idle face names Next step's job and turns over at midnight; owner 12/25/2026).
  '**/theIdleFaceReadsTheNextStep.spec.mjs',
  // Its own viewports, 360x640, 390x844 and 820x1180 (the stay form: a backup name does not crash it and Find stays on screen; 12/25/2026).
  '**/theStayFormFitsAndSavesABackup.spec.mjs',
  // Its own viewport, 1024x768 (the pull handle stays under a two-line weather alert; owner 12/26/2026).
  '**/theHandleStaysUnderAWeatherAlert.spec.mjs',
  '**/aLockedCountClosesItsCall.spec.mjs',   // its own viewports, 390x844 and 412x870 (owner 12/27/2026)
  // Its own viewports, 320, 390, 820 and 1440 ("Which Maria replied?"; owner 12/26/2026).
  '**/whichOneReplied.spec.mjs',
  '**/anAskColumnFitsItsCard.spec.mjs',   // sets its own viewports (188, 195, 390)
  '**/aPartPageKeyLandsOnWhatItCues.spec.mjs',   // its own viewports, 390x844 and 390x508 (owner 12/25/2026)
  '**/aTapGoesSomewhere.spec.mjs',   // its own viewports, 390x844 and 1180x820
  '**/aRowActionBesideAKeyLooksTappable.spec.mjs',   // its own viewport, 390x844 (owner 12/25/2026)
  // Its own viewports, 390x844, 360x640 and 1180x820, each with a stand-in keyboard (the focused field and the address answers stay in sight; owner 12/25/2026).
  '**/theFieldStaysAboveTheKeyboard.spec.mjs',
  '**/theKeyboardDoesNotReshapeThePage.spec.mjs',
  // Its own viewports, 1440x900, 860x430 and 1920x1080, dark (every content plate starts on the sidebar's top line; owner 12/18/2026).
  '**/panelTopsAlign.spec.mjs',
  // Its own viewports, eleven sizes from 2560x1440 to 390x844, dark (on the rail: exactly one screen name, no Back link, no page title over the plates, the ⋯ inside its plate; with no rail: Back and title stay; owner 12/18/2026).
  '**/noBackNoTitleOnTheRail.spec.mjs',
  '**/railKeysReachable.spec.mjs',
  // Its own viewports, 1280x720 to 2560x1440 plus 1180x820 and 1194x834, dark (the first plate is one width on every rail screen, a fade on a scrolling two-pane plate that adds no scroll; owner 12/18/2026, slice 2).
  '**/oneMiddlePlateWidth.spec.mjs',
  // Its own viewports, 390x844, 820x1180, 1194x834 and 1440x900, dark (no text crowds a plate's side, nothing laid over a page covers text; 12/25/2026).
  '**/nothingCrowdsOrCovers.spec.mjs',
  // Its own viewports, 1280x720 to 2560x1440, dark (the plates of every rail screen: one gutter apart, one inset at the group's ends; owner 12/18/2026, slice 2).
  '**/onePlateGutter.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (Everything that went out: each row is a stack, person, what it was, how and when, the status beside it, measured and looked at; owner 12/18/2026).
  '**/wentOutRowsAreStacked.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (Next step draws the plan's parts once: the bar above the card on an iPad and a desktop, the strip on the phone; owner 12/17/2026).
  '**/oneProgressBarOnNextStep.spec.mjs',
  // Its own viewports, 390x844, 820x1180, 1194x834 and 1440x900, dark and light (select several guests: the bar and the check rows measured, and looked at; owner 12/17/2026, slice 3).
  '**/guestsSelectManyMeasured.spec.mjs',
  '**/guestsTablet.spec.mjs',   // its own viewports, 820x1180, 768x1024, 834x1194, 1024x768, 600 to 1440, dark and light (Guests at tablet widths: two plates; owner 12/18/2026).
  // Its own viewports, 390x844 and 1440x900, dark and light (What's counted rebuilt: open parts first, set parts as keys, one Close, the strip and the sidebar header navigate; owner 12/17/2026).
  '**/theWhatsCountedPanel.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, dark (every hero headline fits its plate: at most 3 lines, no word split across lines, no orphan last line, inside the plate; owner 12/16/2026).
  '**/everyHeroHeadlineFitsItsPlate.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (the one lit key names the next work on every Your plan page; owner 12/16/2026).
  '**/theLitKeyNamesTheWork.spec.mjs',
  // Its own viewports, 1440x900, 1180x820 and 390x844 (the plate's head never orphans its Next line or wraps its title when the lit key is long; owner 12/16/2026).
  '**/aPlateHeaderNeverOrphansItsNextLine.spec.mjs',
  // Its own viewports, 390x844 to 1440x900 (Guests can always be passed; the add box stays whole with the keyboard up; owner 12/30/2026).
  '**/theGuestsPageCanBePassed.spec.mjs',
  // Its own viewports, 390x844, 834x1159, 1210x696 and 1366x1024, each with a stand-in keyboard (a page opened over it fills the stage once it closes; owner 12/30/2026).
  '**/aPageOpenedOverTheKeyboardFillsTheStage.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (the lit key's before/after crops; skipped unless KN_SHOTS is set).
  '**/theLitKeyCrops.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (a venue outside the US found by name, and a venue's website read and confirmed; the geocoder and the read endpoint are mocked; owner 12/15/2026).
  '**/aVenueFoundByNameOrSite.spec.mjs',
  '**/_venueFindCapture.spec.mjs',
  // Its own viewports, 1440x900, 820x1180 and 390x844, dark and light (the small slice rule: a line that is 0.2% of the plan is still drawn, listed and named; owner 12/15/2026).
  '**/smallSlices.spec.mjs',
  // Its own viewports, 1440x900 and 390x844 (the small slice rule's side-by-side; skipped unless SS_TAG is set).
  '**/smallSlicesComposite.spec.mjs',
  // Its own viewports, 320x568, 390x844, 820x1180, 1180x820 and 1440x900, depth dark and light and the default look (the Space, seats & helpers sheet rebuilt: one hero, one row per place item, seating as a result, helpers as people, a measured hierarchy; owner 12/15/2026).
  '**/spaceSheetIsRebuilt.spec.mjs',
  // Its own viewports, 390x844, 820x1180, 1194x834, 1440x900 and 1920x1080 (one content column and one top line on every screen; owner 12/25/2026).
  '**/oneColumn.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (the Space sheet's Waiting on list and Set up area, Option 2 "People and things": measured rows, screens, taps, targets, text, contrast, theme; owner 12/18/2026).
  '**/spacePeopleAndThings.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (Calls to make, option C: the card, the open-call rows, one lit key, two-step settling; owner 12/17/2026).
  '**/callsOptionC.spec.mjs',
  // Its own viewports, 390x844 and 1440x900, dark and light (the Calls diets row holds no allergen and noting the diets never settles the Allergies call; owner 12/22/2026).
  '**/theDietsRowHoldsNoAllergens.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (the Venue page says the place once: the name, then the one address; the rows are status only; owner 12/18/2026).
  '**/theVenuePageSaysItOnce.spec.mjs',
  // Its own viewports, 390x844, 820x1180, 1180x820, 1440x900, 1920x1080 and 2560x1440, depth dark, depth light and the default look (the first-run splash fits wide screens and desktops: centered, to the measure, token type, one hero, a way on; owner 12/15/2026).
  '**/theSplashFitsWideScreens.spec.mjs',
  // Its own viewports, 1440x900, 820x1180 and 390x844, dark and light (a long pick-several list is one row and a key: Who's going, allergies and diets; owner 12/16/2026).
  '**/compactOptions.spec.mjs',
  '**/compactOptionsMeasure.spec.mjs',
  // Its own viewports, 320x568 to 1440x900, dark and light (the splash: dot, name, the cover lifts and the dot drops to the light; owner 12/26/2026, replaces the dark splash's falling period).
  '**/theSplashLifts.spec.mjs',
  // Its own viewports, 390x844 and 1024x900 to 3840x1440, depth dark and light (the splash is a square full-bleed surface on a desktop: radius 0, the viewport's four edges, no seam; owner 12/16/2026).
  '**/theSplashIsFullBleedOnDesktop.spec.mjs',
  // Pinned to 390x844 (a brunch typed in one sentence is a Brunch, and its food list is a brunch one; ?neu=1, owner 12/12/2026).
  '**/aBrunchIsItsOwnPlan.spec.mjs',
  // Its own viewports, 820x1180, 834x1194 and 1024x1366 (the iPad held upright in the depth look: Next step, Your plan, Food, The Day, the Calendar, Money and the flows, canvas NV1-IP, YP1-IP, FD-IP, TD5-IP, QE-IP, ?neu=1, owner 12/12/2026).
  '**/theUprightIpadIsQuiet.spec.mjs',   // its own viewports, 390x844 to 1024x1366 (the quiet upright iPad, owner 12/26/2026)
  '**/theIpadHeldUpright.spec.mjs',
  // Its own viewports, 820x1180, 834x1194 and 1024x1366 (the part pages, After and the Calendar on an upright iPad follow their boards, not a stretched phone column; ?neu=1, round-4 review 12/12/2026).
  '**/theIpadPartsFollowTheirBoards.spec.mjs',
  // Its own viewports, 1440x900, 1180x820 and 390x844 (After, Your money and Your plan on a desktop: one head, plates that fill the fold, one lit signal, the clipped thank-you label; canvas BX-after-D, MN-D, YP1-D, ?neu=1, owner 12/12/2026).
  '**/deskAfterMoneyAndPlan.spec.mjs',
  // Its own phone viewports, 390x844 to 195x422, dark and light (the phone sweep's measured defects: the thank-you keys, tap targets, the toast; ?neu=1, owner 12/12/2026).
  '**/thePhoneFixes.spec.mjs',
  // Its own phone viewports (the measured phone survey of every screen; skipped unless PHONE_SWEEP_REPORT=1 or PHONE_SWEEP_STRICT=1).
  '**/thePhoneSweep.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, dark and light (every selected control is pressed in with the 3px bar; the crawl over the app's own screens; ?neu=1, owner 12/16/2026).
  '**/everySelectedIsOneRecipe.spec.mjs',
  // Its own viewports, 820x1180, 1180x820, 1440x900 and 1920x1080 (the shell, Next step, Your plan and the calm entry at iPad and desktop widths, ?neu=1, owner 12/12/2026).
  '**/theShellAtIpadAndDesktopWidths.spec.mjs',
  // Its own viewports, 1440x900, 1180x820 and the phone for contrast (Your plan as master and detail: the keys and the open section's plate, ?neu=1, canvas YP1-D / YP1-IL, owner 12/12/2026).
  '**/yourPlanIsMasterAndDetail.spec.mjs',
  // Its own viewports, 1440x900, 1180x820 and the phone for contrast (Next step and the sidebar as canvas NV1-D / NV1-IL: the parts bar, one plate, the waiting tile, "Then, in order"; ?neu=1, owner 12/12/2026).
  '**/theDesktopNextStep.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180, 390x844 and three sideways phones (the hero tells the truth: late rows, the calm entry's wait line, the budget key sideways; ?neu=1, audit 12/14/2026).
  '**/heroTellsTheTruth.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, dark and light (a plan with no day lights one key, "Pick the day", that opens the day sheet; no date inputs on the hero; owner 12/22-23/2026).
  '**/theNoDateHeroHasOneKey.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180 and 390x844, dark and light (the seating ask has a door: the Next step hero over a confirmed guest with no seat opens Seats; the sweep over every other ask that no hero is a dead end; ?neu=1, owner 12/15/2026).
  '**/theSeatAskHasADoor.spec.mjs',
  // Its own viewports, 1440x900, 1180x820 and 390x844, dark and light (the Guests header + and ⋯ open their sheets on the pair look; owner 12/15/2026).
  '**/theGuestsHeaderKeysOpen.spec.mjs',
  // Its own viewports, 820x1180, 1024x768, 1180x820 and 1280x800, dark and light (a guest's Phone and Email fit the wide pane; owner 12/25/2026).
  '**/theGuestContactFieldsFitThePane.spec.mjs',
  // Its own viewports, 1180x820 and 834x1194 (Escape with a guest open closes the guest only; a sheet, the portrait menu or a field keeps its own Escape; owner 12/25/2026).
  '**/theEscapeClosesOnlyTheOpenGuest.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, dark and light (the in-place guest panel on Seats and Food; owner 12/15/2026).
  '**/theGuestPanelIsInPlace.spec.mjs',
  // Its own viewports, 390x844 and 1440x900, dark and light (the roster stays under a waiting Guests question; owner 12/15/2026).
  '**/theRosterStaysUnderAQuestion.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180 and 390x844, mouse and touch (a name dragged onto a table, owner 12/15/2026).
  '**/draggingANameToATable.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180 and the phone (money and food on a tablet and a laptop, ?neu=1, canvas MN-D, MN-IL, FD-D, FD-IL, FD-IP, owner 12/12/2026).
  '**/moneyAndFoodOnABigScreen.spec.mjs',
  // Its own viewports, 1440x900 and 1180x820 (Food asking its question, Food past it, and Guests before the invites go, as their canvas boards FD-D / FD-IL / BX-guests-D / BX-guests-IL; ?neu=1, owner 12/12/2026).
  '**/foodAndGuestsAsTheirBoards.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180 and the phone for contrast (The Day on an iPad or a desktop in the depth look, ?neu=1, owner 12/12/2026).
  '**/theDayAtIpadAndDesktop.spec.mjs',
  // Its own viewports, 1440x900 and 1180x820 and the phone for contrast (the Calendar's month and rail on two plates, ?neu=1, owner 12/12/2026).
  '**/everyCtaLandsOnItsFieldWithTheHalo.spec.mjs',
  '**/theCalendarAtIpadAndDesktop.spec.mjs',
  // Its own viewports, 1440x900, 1180x820, 820x1180 and 390x844, light and dark (the Calendar's key to its month marks, ?neu=1, owner 12/15/2026).
  '**/theCalendarHasALegend.spec.mjs',
  '**/theEventDayFitsItsMarks.spec.mjs',   // its own four viewports, light and dark (the event day's outline and its marks, owner 12/15/2026 12:55)
  // Its own viewports, 1440x900 and 390x844, light and dark (every status dot is a dome drawn from one recipe: tile dots, the lit key's bead, legend swatches, plate marks, the Calendar's key; ?neu=1, owner 12/15/2026).
  '**/everyStatusMarkIsCarved.spec.mjs',
  // Its own viewports, 360 to 1920 (a word beside every mark, and the over-budget mark inside its plate; ?neu=1, owner 12/29/2026).
  '**/everyMarkHasItsWord.spec.mjs',
  // Its own viewports, 390x844, 820x1180 and 1440x900, dark and light (motion round 1: one page-transition recipe, press on tiles, reduced motion; owner 12/15/2026 19:12).
  '**/pageTransitionsAreOneRecipe.spec.mjs',
  '**/motionR1Audit.spec.mjs',
  // Its own viewports, 1440x900 and 1180x820 (two-pane Hiring, Risks, Seats, Space and Venue in the depth look, canvas BX-*, ?neu=1, owner 12/12/2026).
  '**/twoPaneFlowsB.spec.mjs',
  // Its own viewports, 1440x900 and 1180x820 (Calendar and Hiring keep the stage's padding, Next step's plate is one plate at both; ?neu=1, owner 12/12/2026).
  '**/theDesktopScreensFollowTheirBoards.spec.mjs',
  // Its own viewports, 390x844 to 1440x900 (Next step once the plan is done, in the depth look, ?neu=1, owner 12/12/2026).
  '**/theWrappedNextStep.spec.mjs',
  // Its own viewports, 390x844, 375x667 and 430x932 (the dock as frosted glass over a full-height board, ?neu=1, owner 12/12/2026).
  '**/theDockIsGlass.spec.mjs',
  // Its own viewports, 390x844 and 320x640, dark and light (the selected tab is one pressed pill, the glass is frosted, a page-colour fade above the tray, measured; owner 12/24/2026).
  '**/theTabBarSelectedIsOnePill.spec.mjs',
  '**/aFinishedStepFliesIntoThePlan.spec.mjs',
  // Its own viewport, 390x844 (After in the depth look, canvas AF0-AF6, ?neu=1, owner 12/12/2026).
  '**/afterInTheDepthLook.spec.mjs',
  // Its own viewports, 390x844 and 1440x900 (After: one-tap recap, swipe, Sent it?, a count that can be corrected, gift copy, ?neu=1, owner 12/12/2026).
  '**/afterClicks.spec.mjs',
  // Their own viewports, 188x333 to 1440x900, light and dark (focus rings, the Day dial, the live region, Mark all, 200 guests, the calm entry, the dock, titles; ?neu=1, reviewer 12/12/2026).
  '**/theDepthLookIsAccessible.spec.mjs',
  '**/theDepthLookReadsAloud.spec.mjs',
  '**/theDepthLookFitsSmallScreens.spec.mjs',
  // Their own viewports, 188x333 to 1440x900, light and dark (round two: double-tap settle, 200% zoom reflow, focus that never drops, rings, small-text ink, dial touch reach; ?neu=1, reviewer 12/12/2026).
  '**/a11yFix2Taps.spec.mjs',
  '**/a11yFix2Zoom.spec.mjs',
  '**/a11yFix2Focus.spec.mjs',
  '**/a11yFix2Ring.spec.mjs',
  '**/a11yFix2Ink.spec.mjs',
  '**/a11yFix2Reach.spec.mjs',
  // Their own viewports, 195x422 to 1440x900, light and dark (round four, independent measure of 36f63adc5: ink, targets, the dock, long names, the plate look, desktop boards; ?neu=1, owner 12/12/2026).
  '**/roundFour*.spec.mjs',
  // Their own viewports, 1440x900 and 1180x820 (two-pane flows A, ?neu=1, canvas BX-after / BX-calls / BX-checklist / BX-guests, owner 12/12/2026).
  '**/bxaAfter.spec.mjs',
  '**/bxaCallsChecklist.spec.mjs',
  '**/bxaGuests.spec.mjs',
  // Its own viewport, 390x844 at 2x, light and dark (a stock is drawn from its own tile, owner-approved study 12/10/2026).
  '**/aStockIsDrawnFromItsTile.spec.mjs',
  // Its own viewport, 390x844 (the store header and the cart line, ?neu=1, SH1 12/10/2026).
  '**/theStoreHeaderAndTheCart.spec.mjs',
  // Its own viewport, 390x844 (the store header and the cart line, ?neu=1, SH1 12/10/2026).
  '**/theStoreHeaderAndTheCart.spec.mjs',
  // Its own viewport, 390x844 at 2x, light and dark (a stock is drawn from its own tile, owner-approved study 12/10/2026).
  '**/aStockIsDrawnFromItsTile.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (a receipt can be read from a photo, owner approved 12/8/2026).
  '**/aReceiptCanBeReadFromAPhoto.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, light (the budget follows the planned count, owner 12/6/2026).
  '**/theBudgetFollowsThePlannedCount.spec.mjs',
  // Its own viewports, 390x844, 834x1194 and 1194x834, dark and light (status reads in solid chips, owner option B, 12/5/2026).
  '**/statusReadsInSolidChips.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, dark and light (a finished section goes to the next, owner 12/5/2026).
  '**/aFinishedSectionGoesToTheNext.spec.mjs',
  // Its own viewports, 390x844, 375x667, 1194x834 and 834x1194, dark and light (the whole invite shows while you design it, owner 12/5/2026).
  '**/theWholeInviteShowsWhileYouDesign.spec.mjs',
  // Its own viewport, 390x844 (a helper message says each thing once, owner live check 12/5/2026).
  '**/aHelperMessageSaysEachThingOnce.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (done looks done, owner notes 12/5/2026, batch A).
  '**/doneLooksDone.spec.mjs',
  // Its own viewports, 390x844, 834x1194 and 1194x834 (the reasons list, owner 12/5/2026, batch A).
  '**/everyPartSaysWhy.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (every per-head line names one count, live check of v2026.12.05.17).
  '**/everyPerHeadNamesOneCount.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, dark and light (a shopping row keeps its name column, live check of v2026.12.05.17).
  '**/aShoppingRowKeepsItsNameColumn.spec.mjs',
  // Its own viewport, 834x1194 with touch (the foil catches the light on the guest's iPad, owner 12/6/2026).
  '**/theFoilCatchesTheLight.spec.mjs',
  '**/aPaperCardWearsItsMonogram.spec.mjs',
  '**/aHostTurnsTheMonogramOff.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (a picked reply shows on every invite look, owner bug 12/6/2026).
  '**/aPickedReplyShowsOnEveryInvite.spec.mjs',
  '**/herLinkFillsHerContact.spec.mjs',   // sets its own viewport (390, touch)
  '**/theReplyIsNeverCutOff.spec.mjs',   // sets its own viewports (360, 390, 520)
  // Its own viewports, 390x844 and 1194x834 (food defaults to the grocery store, owner ruling 12/5/2026).
  '**/foodDefaultsToTheGroceryStore.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, dark and light, and the 5277 rsvpsync bundle (contact comes with the name, owner 12/5/2026).
  '**/contactComesWithTheName.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, dark and light (gray copy reads at 7:1, owner option B, 12/5/2026).
  '**/copyReadsAtSevenToOne.spec.mjs',
  // Its own viewport, 1194x834, dark and light (the receipt opens in the detail pane, owner design R2, 12/5/2026).
  '**/aReceiptOpensInThePane.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (nothing shows around a pinned bar, live check 12/5/2026).
  '**/nothingShowsAroundAPinnedBar.spec.mjs',
  // Its own viewports, 390x844 and 360x640 (the heard editor opens above the pinned button, owner review 12/10/2026).
  '**/theHeardEditorOpensAboveThePinnedButton.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (the sign-in work runs once, live check 12/5/2026).
  '**/theSignInWorkRunsOnce.spec.mjs',
  // Its own viewports, 390 and 1194, on the 5244 synctest bundle (two devices' checks combine, owner decision 7, 12/5/2026).
  '**/twoDevicesChecksCombine.spec.mjs',
  // Its own viewports, 390 and 1194, on the 5244 synctest bundle (a reply changed on two devices is said, owner decision 7, 12/5/2026).
  '**/aReplyChangedOnTwoDevicesIsSaid.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (an edit from another device arrives on return, 12/5/2026).
  '**/anEditFromAnotherDeviceArrivesOnReturn.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, on its own 5244 bundle too (nothing rests under the bottom bar, live check 12/4/2026).
  '**/nothingRestsUnderTheBottomBar.spec.mjs',
  // Its own viewports, 390 and 1194x834, both shells (the over-budget panel sits where you stand, owner 12/4/2026).
  '**/theOverBudgetPanelSitsWhereYouStand.spec.mjs',
  // Its own viewports, 820 to 1920, dark and light (the iPad pane says what it shows, live check 12/4/2026).
  '**/theIpadPaneSaysWhatItShows.spec.mjs',
  '**/theSweepHoldsTheShell.spec.mjs',
  // Its own viewports, 390 and 1194 (her edited words survive a voice tap; Copy waits like Send, invite audit 12/4/2026).
  '**/theInviteKeepsHerWordsAndItsGate.spec.mjs',
  // Its own viewports, 390 and 1194 (one Search button on every phone tab, owner-approved renders 12/4/2026).
  '**/thePhoneHasOneSearchButton.spec.mjs',
  // Its own viewports, 390 and 1194 (a text counts when she marks it sent, renders r2-7, 12/4/2026).
  '**/aTextCountsWhenSheMarksItSent.spec.mjs',
  // Its own viewports, 390 and 1194 (a texted invite carries her own link, owner GO 12/5/2026).
  '**/textInvitesCarryHerLink.spec.mjs',
  // Its own viewports, 390 and 1194 (the new shell and part pages are the default, 12/1/2026).
  '**/theNewShellIsTheDefault.spec.mjs',
  // Its own viewports, 390, 834, 1194 and 1440 (the RSVP footer flows below the page, live check 12/3/2026).
  '**/theRsvpFooterFlowsBelow.spec.mjs',
  // Its own viewport, 390 (the RSVP contact line names who sees it, owner 12/3/2026).
  '**/theContactLineNamesWhoSeesIt.spec.mjs',
  // Its own viewports, 390 and 1440 (the live accessibility audit is closed: Stage 9 W7, 12/3/2026).
  '**/theLiveAccessibilityAuditIsClosed.spec.mjs',
  // Its own viewports, 390 and 1440 (small text reads, small targets tap: Stage 9 W7, 12/3/2026).
  '**/smallTextReadsAndSmallTargetsTap.spec.mjs',
  // Its own viewport, 390 (the preview shows what a guest sees, owner 12/3/2026).
  '**/thePreviewShowsWhatAGuestSees.spec.mjs',
  // Its own viewport, 390 (the Guests page keeps its one button, 12/3/2026).
  '**/theGuestsPageKeepsItsOneButton.spec.mjs',
  // Its own viewport, 390 (a shared link has no late guests, R1 12/3/2026).
  '**/aSharedLinkHasNoLateGuests.spec.mjs',
  // Its own viewport, 390 (a contact added after the invite went out brings the key back, owner 12/18/2026).
  '**/aContactAddedAfterTheInviteBringsTheKeyBack.spec.mjs',
  // Its own viewport, 390 (the old invite sheet sends to the late guest only, 12/18/2026).
  '**/theOldInviteSheetSendsToTheLateGuestOnly.spec.mjs',
  // Its own viewport, 390 (a shared-link guest is nudged by text, owner 12/3/2026).
  '**/aSharedLinkGuestIsNudgedByText.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (a signed-in host is never told to sign in, owner's iPad 12/8/2026).
  '**/theReplyLinkNeverAsksASignedInHostToSignIn.spec.mjs',
  // Its own viewports, 390 and 1194 (the nudge's wait is said, owner OK 12/3/2026).
  '**/theNudgeWaitIsSaid.spec.mjs',
  // Its own viewports, 1194x834, 834x1194 and 390, dark and light (the invite's message stands apart, owner 12/3/2026).
  '**/theInvitePreviewStandsApart.spec.mjs',
  // Its own viewports, 1194x834 and 390 (the kit's invite page fits its pane, Guests path audit 12/3/2026).
  '**/theInvitePageFitsItsPane.spec.mjs',
  // Its own viewport, 390 (a guest's reply is only what she said, Guests path audit 12/3/2026).
  '**/aGuestsReplyIsOnlyWhatSheSaid.spec.mjs',
  // Its own viewport, 390 (the Guests kit says each thing once, Guests path audit 12/3/2026).
  '**/theGuestsKitSaysItOnce.spec.mjs',
  // Its own viewports, 1194x834 and 1440x900 (on The Day a kit sheet clears the sidebar, 12/3/2026).
  '**/theDaySheetsClearTheSidebar.spec.mjs',
  // Its own viewports, 390 and 1194 (a late step leads as itself, owner 12/3/2026).
  '**/aLateStepLeadsAsItself.spec.mjs',
  // Its own viewports, 390 and 1194 (a pescatarian gets a main, owner 12/2/2026).
  '**/aPescatarianGetsAMain.spec.mjs',
  // Its own viewports, 1194x834, 834x1194 and 1024x1366 (the invite's colors sit by its preview, owner 12/2/2026).
  '**/theInviteColorsSitByThePreview.spec.mjs',
  // Its own viewports, 1194x834, 834x1194 and 1024x1366 (the Invite page sheet's colors sit by its preview, owner 12/2/2026).
  '**/theInviteSheetColorsSitByThePreview.spec.mjs',
  // Its own viewports, 390 and 1194 (Esc closes what it opened, 12/1/2026).
  '**/escapeClosesWhatItOpened.spec.mjs',
  // Its own viewports, 390 and 1194 (the invite's copy is one solid ink on an even paper, owner 12/2/2026).
  '**/theInviteCopyIsSolidInk.spec.mjs',
  // Its own viewports, 390 and 1194 (a full bar buys the liquor, owner 12/1/2026).
  '**/aFullBarBuysTheLiquor.spec.mjs',
  '**/theShellListsWearTheFrame.spec.mjs',
  // Its own viewports, 390 and 1440 (Create reads as rows on the Wave 1 frame, owner 12/1/2026).
  '**/createReadsAsRows.spec.mjs',
  // Their own viewports, 390 and 1194 (Wave 2 group D, sending, owner-approved renders 12/1/2026).
  '**/theInviteDesignDoorOpensTheKit.spec.mjs',
  '**/theGuestQrIsAKitSheet.spec.mjs',
  '**/messagesNeverCountWhatTheyCouldntRead.spec.mjs',
  '**/remindersSayWhereTheirCountComesFrom.spec.mjs',
  // Pins 390x844 (the demo bar clears the phone's tabs, flip triage 12/2/2026).
  '**/theDemoBarClearsTheTabs.spec.mjs',
  // Its own viewports, 390x844 and 1194x834 (a notice raised in a sheet sits in the sheet, flip triage 12/2/2026).
  '**/aNoticeRaisedInASheetSitsInTheSheet.spec.mjs',
  // Its own viewports, 1194, 1440 and 1920 (Next step is the question and a panel, owner 12/1/2026).
  '**/nextStepIsTheQuestionAndAPanel.spec.mjs',
  '**/yourPlanIsAColumnAndAPanel.spec.mjs',
  // Its own viewports, 390, 1440 and 1194x834 (a question that names its answers shows them, 11/30/2026).
  '**/aQuestionShowsItsAnswers.spec.mjs',
  // Its own viewports, 390 and 1194 (Guests says the count once, 11/30/2026).
  '**/guestsSayTheCountOnce.spec.mjs',
  // Its own viewports, 390, 1194, 1440 and 1920 (every section opens with a display-size headline, UX_12 §4, 11/30/2026).
  '**/everySectionHasADisplayHeadline.spec.mjs',
  // Its own viewport, 390 ("Pay via" shows once on a vendor card, 11/29/2026).
  '**/payViaShowsOnce.spec.mjs',
  // Its own viewports, 390 and 1194 (the vendor sheet reads in sentence case, 11/29/2026).
  '**/theVendorSheetReadsInSentenceCase.spec.mjs',
  // Its own viewports, 390 and 1194 (no small capitals and no serif guide line, UX_12, 11/29/2026).
  '**/noSmallCapitalsOnTheBoard.spec.mjs',
  // Its own viewports, 390 and 1194 (type parity: one scale, no capitals, no serif, UX_12 §4, 11/29/2026).
  '**/typeParity.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, light and dark (the lit key pulses and its lip reads, owner 12/15/2026).
  '**/litKeyPulses.spec.mjs',
  '**/everyBarIsTheAccent.spec.mjs',
  // Pins 390x844 (the new shell, ?shell=new; owner 11/29/2026).
  '**/theShellHasFourTabs.spec.mjs',
  '**/theNewShellKeepsEveryFeature.spec.mjs',
  '**/theNextStepKeepsItsWordBudget.spec.mjs',
  '**/theNewShellsNoticesSitInThePage.spec.mjs',
  // Pins 860x430, 932x430, 740x360, 667x375 and 375x667 (a phone held sideways wears the shell, 12/4/2026).
  '**/aPhoneOnItsSideWearsTheShell.spec.mjs',
  // Pins 1194x834, 834x1194 and their neighbours (the iPad shell, ?shell=new,
  // S2/S3; owner 11/29/2026, UX_13).
  '**/theIpadShellHasASidebar.spec.mjs',
  '**/theIpadPortraitShellHasAMenu.spec.mjs',
  '**/theIpadShellKeepsItsKeysAndFeatures.spec.mjs',
  // Pins 390x844 (the calendar says where its alerts ring, 11/29/2026).
  '**/theCalendarSaysWhereAlertsRing.spec.mjs',
  // Pins 390x844 (Food & drinks is found by its old word, 11/29/2026).
  '**/theFoodSectionIsFoundByItsOldWord.spec.mjs',
  // Its own viewport, 390 (the steps with no date are named, calendar gaps 8 and 11, 11/29/2026).
  '**/theStepsWithNoDateAreNamed.spec.mjs',
  // Its own viewports, 390 and 1194 ("Add how to reach them" opens the guest, 11/29/2026).
  '**/addHowToReachThemOpensTheGuest.spec.mjs',
  // Its own viewports, 390 and 1194 (she adds her own date, calendar C5, 11/29/2026).
  '**/sheAddsHerOwnDate.spec.mjs',
  // Its own viewports, 390 and 1194 (the month's dots, calendar C4, 11/29/2026).
  '**/theMonthShowsItsDots.spec.mjs',
  // Its own viewports, 390 and 1194 (the calendar's steps act, calendar C3, 11/29/2026).
  '**/theCalendarRowsAct.spec.mjs',
  // Pins 390x844 (a sheet closes with a swipe down, UX_12 §2, 11/29/2026).
  '**/aSheetClosesWithASwipeDown.spec.mjs',
  // Its own viewports, 390 and 1194 (the calendar opens on Today, calendar C2, 11/29/2026).
  '**/theCalendarOpensOnToday.spec.mjs',
  '**/theDayGoesInHerCalendar.spec.mjs',
  // Pins 1440x900 (a date change is undone, not confirmed, cohesion G #53, 11/24/2026).
  '**/aDateChangeIsUndoneNotConfirmed.spec.mjs',
  // Pins 390x844 (a bare city is a town, not a place, cohesion G4, 11/24/2026).
  '**/aBareCityIsATownNotAPlace.spec.mjs',
  // Its own viewports (the small sheets say it plainly, cohesion G, 11/24/2026).
  '**/theSmallSheetsSayItPlainly.spec.mjs',
  // Its own viewports (every input has a visible label, cohesion G, 11/24/2026).
  '**/everyInputHasAVisibleLabel.spec.mjs',
  // Its own viewports (the lower board reads as rows, cohesion #40/F6/#16/#48, 11/24/2026).
  '**/theLowerBoardReadsAsRows.spec.mjs',
  // Five viewports itself (the rail is the list, cohesion F4/F5, 11/24/2026).
  '**/theRailIsTheList.spec.mjs',
  // Five viewports itself, phone to desktop (What's counted opens in place, cohesion F3, 11/24/2026).
  '**/whatsCountedOpensInPlace.spec.mjs',
  // Three viewports itself (After names its event and switches, cohesion F, 11/25/2026).
  '**/afterNamesItsEventAndSwitches.spec.mjs',
  // Pins 1440x900 (Up next goes where the row goes, cohesion D/F hookup, 11/25/2026).
  '**/upNextGoesWhereTheRowGoes.spec.mjs',
  '**/theChecklistOpensInPlace.spec.mjs',
  '**/theChecklistHasItsPage.spec.mjs',
  '**/aVendorRowOpensAtItsName.spec.mjs',
  // Its own viewports, 390, 1440 and 1920 (a docked part page has one action and Escape goes inward, live check of #393, 12/1/2026).
  '**/aDockedPartHasOneActionAndEscapeGoesInward.spec.mjs',
  '**/thePaneBarStaysClear.spec.mjs',
  '**/theBarPillCoversNothing.spec.mjs',   // its own viewports (the side-rail stage's bar pill, 12/26/2026)
  '**/theInviteStepSaysHowItWentOut.spec.mjs',
  // Its own viewports, 390, 1194 and 1440 (Date & time, Space and Who sits where have their pages, Wave 2 group B, 12/1/2026).
  '**/theDayTheRoomAndTheSeatsHaveTheirPages.spec.mjs',
  '**/whatCouldGoWrongHasItsPage.spec.mjs',
  '**/makeItYoursHasItsPage.spec.mjs',
  // Five wide viewports itself (every wide board: stages in the rail, the title; 11/24/2026).
  '**/everyWideBoardKnowsItsEventAndStages.spec.mjs',
  // Six viewports itself, phone to desktop, including iPad Safari landscape (nothing tappable is clipped, 11/24/2026).
  '**/nothingTappableIsClipped.spec.mjs',
  // Pins 390x844 (helper link, 11/15/2026): the host's phone and the helper's.
  '**/aHelperGetsTheirJobByLink.spec.mjs',
  // Pin 390x844 (guest questions, guest photos, hashtag; 11/16/2026): the
  // guest's phone and the host's, measured where layout matters.
  '**/aGuestAsksTheHost.spec.mjs',
  '**/theHostAnswersGuestQuestions.spec.mjs',
  '**/guestPhotosAfterTheEvent.spec.mjs',
  '**/theHostApprovesGuestPhotos.spec.mjs',
  '**/theHostTurnsOnAHashtag.spec.mjs',
  // Pins 390x844 in both tests (stage-4 N1, 11/11/2026): one geometry, run once.
  '**/aPlannedCountOutranksAShortRoster.spec.mjs',
  // Pins 390x844 (stage-4 N2, 11/11/2026).
  '**/qaFixturesAreDemoOnly.spec.mjs',
  // Pins 390x844 (reveal text legibility, 11/11/2026): the phone-first reveal.
  '**/revealTextLegible.spec.mjs',
  // Pins 390x844 in both tests (the reveal's status chip wears its state's color; owner 12/25/2026).
  '**/aRevealChipWearsItsState.spec.mjs',
  // Pins 390x664 in both tests (the reveal's pinned keys leave no strip of the card beside them).
  '**/theRevealsPinnedKeysCoverTheColumn.spec.mjs',
  // Pins 390x844 in all four tests (light-theme contrast, 11/11/2026): the
  // welcome and the steel-filled labels, measured as the phone meets them.
  '**/lightThemeContrast.spec.mjs',
  '**/heroVoid.spec.mjs',
  // Pins 1024x1366 in every test (menu hero, 11/21/2026): the owner's iPad.
  '**/theMenuHeroRollsToTheNextQuestion.spec.mjs',
  // Pins 1024x1366 in both tests (one allergy step, owner ruling 2, 11/21/2026).
  '**/oneAllergyStep.spec.mjs',
  // Each host pins its own viewport from its profile (hero-clears sweep, 11/20/2026).
  '**/fiftyHostsHeroClears.spec.mjs',
  // Pins 320x640 in its one test (run 2, R2-12).
  '**/theCountFitsAt320.spec.mjs',
  // Drives its own four geometries below 1280; the >=1280 command layout composes
  // a different fold and this rule does not govern it.
  '**/foldAtTheFoot.spec.mjs',
  '**/theStatColumnStandsBesideTheQuestion.spec.mjs',
  '**/aShortLandscapeFitsEveryAsk.spec.mjs',
  '**/aSheetFillsTheColumnAndTheScreen.spec.mjs',
  '**/theTouchFrameIsFullBleed.spec.mjs',
  '**/statColumnChips.spec.mjs',
  '**/lodgingSpendGuard.spec.mjs',
  '**/regimeBoundary.spec.mjs',
  '**/responsiveBaseline.spec.mjs',
  '**/tabletLandscapeSplit.spec.mjs',
  // Rotates an iPad itself (owner, 11/22/2026).
  '**/aTabletTurnsWithoutLosingItsPlace.spec.mjs',
  // Pins 11" and 13" iPad geometries itself (#236, 11/22/2026).
  '**/anIPadTurnedMidSessionReLaysOut.spec.mjs',
  // Opens its own context per tablet geometry (the welcome, 11/22/2026).
  '**/theWelcomeIsFullBleedOnATablet.spec.mjs',
  // Opens its own 11" and 13" portrait contexts and turns one (tall iPad, 11/22/2026).
  '**/aTallIPadGetsItsOwnBoard.spec.mjs',
  // Drives the phone, the 768 and 13" portrait iPads and two landscapes itself
  // (the navigation package, owner rulings 11/23/2026).
  '**/theNavigationPackage.spec.mjs',
  // Drives the phone, the 768 and 13" portrait iPads and a desktop itself
  // (the board package, owner-approved renders 11/24/2026).
  '**/theBoardPackage.spec.mjs',
  // Drives 1440x900, 1280x800 and the phone itself (the board package's
  // follow-ups, owner rulings 11/24/2026).
  '**/theBoardPackageFollowUps.spec.mjs',
  // Drives a 390 phone and a 1440 desktop itself (guest editor, 11/24/2026).
  '**/theGuestEditorReadsInGroups.spec.mjs',
  '**/tapTargets.spec.mjs',
  // Drives its own three geometries (one lit button per sheet, batch 4, 11/21/2026).
  '**/oneLitButtonPerSheet.spec.mjs',
  // Drives 390, 834, 1024 and 1440 itself (today's list first on the day,
  // owner-approved renders, cohesion batch A, 11/24/2026).
  '**/theDayShowsTodayFirst.spec.mjs',
  // Drives 390, 768 and 1280 in both themes (one-row sign-in, owner ruling 25, 11/21/2026).
  '**/theSignInIsOneRow.spec.mjs',
  // Drives 390x844 and 1024x1366 in both themes (the board's ask is steel in light, owner ruling 29, 11/21/2026).
  '**/theBoardAskIsSteelInLight.spec.mjs',
  '**/mobileTapFloor.spec.mjs',
  '**/spreadLinkTapFloor.spec.mjs',
  '**/driftCapture.spec.mjs',
  // Pins 390px in its own boot(): the dietary picker is the mobile-flagship
  // surface and that is the geometry its behaviour was driven at.
  '**/dietaryHoldsTwo.spec.mjs',
  '**/_boardCapture.spec.mjs',
  '**/_calendarEventDaySideBySide.spec.mjs',
  '**/_riskLaneCapture.spec.mjs',
  '**/_venueReaderCapture.spec.mjs',
  // Self-pinned to 390px: it drives the creation flow as a phone host meets it
  // and photographs it. Running the same capture at six geometries would write
  // six sets of screenshots to one path.
  '**/_eightiethAudit.spec.mjs',
  // Self-pinned to 393x852 (iPhone 14 Pro) in a file-level `test.use`, and
  // env-guarded on THRESHOLD_DEMO. Six geometries would write six sets of
  // screenshots into one dated folder.
  '**/_thresholdDemo.spec.mjs',
  '**/yourWordsStayWithTheirEvent.spec.mjs',
  // Pins 390x844 in both themes (the budget question wears T2, 11/27/2026).
  '**/theBudgetQuestionWearsT2.spec.mjs',
  // Pins 390x844 and 1440x900 (the header wears T2, 11/27/2026).
  '**/theHeaderWearsT2.spec.mjs',
  // Pins 390x844 and 1194x834 (the Guests kit opens in hostv2, 11/28/2026).
  '**/theGuestsKitOpensInHostv2.spec.mjs',
  // Pins 390x844 (the kit never sends her elsewhere, 11/28/2026).
  '**/theGuestsKitStaysInHostv2.spec.mjs',
  '**/theShareLinkAsksForSignInHere.spec.mjs',
  '**/theOneGuestSheetHasTheRest.spec.mjs',
  '**/theGuestListSaysWhoIsComing.spec.mjs',
  '**/theGuestListAsksTheRest.spec.mjs',
  '**/theKitImportsAList.spec.mjs',
  // Its own viewports, 390 and 1194 (every sheet has a grabber and Done, wave 1, 11/29/2026).
  '**/everySheetHasAGrabberAndDone.spec.mjs',
  // Its own viewports, 390 and 1194 (a page for each plan part, 11/29/2026).
  '**/eachPartHasItsPage.spec.mjs', '**/aContactReadsOneWayEverywhere.spec.mjs',
  // Its own viewports, 390 and 1194 (the old-path smoke spec, owner 12/3/2026).
  '**/theOldPathStillWorks.spec.mjs',
  '**/aTagTellsLinesApart.spec.mjs',
  '**/anOpenedItemSpeaksPlainly.spec.mjs',
  '**/whatsSpentHasOneSource.spec.mjs',
  '**/whatYouPaidHasOneEntry.spec.mjs',
  '**/thePaidPriceSavesAndMovesOn.spec.mjs',
  // Its own viewports, 390 and 1194 (the bundle hero answers its own question, owner 11/30/2026).
  '**/aBundleHeroAnswersItsQuestion.spec.mjs',
  // Its own viewports, 390 and 1194, both shells (Wave 2 group A pages, 11/30/2026).
  '**/groupAHasItsPages.spec.mjs',
  // Its own viewports, 1024, 1440 and 1920 (live check of #381, 11/30/2026).
  '**/aDockedCardReadsCleanly.spec.mjs',
  '**/theKitInviteKeepsItsWords.spec.mjs',
  '**/theKitUpdateIsWrittenFromThePlan.spec.mjs',
  '**/theKitDetailsAndPhotosAreInUpdates.spec.mjs',
  '**/thePaneButtonClearsTheBackLink.spec.mjs',
  '**/aKitSheetClosesBeforeItsPage.spec.mjs',
  '**/aKitSheetHoldsTheFocus.spec.mjs',
  '**/aGuestsFieldsFollowThePlan.spec.mjs',
  '**/theInviteNamesItsEvent.spec.mjs',
  '**/theKitAsksForTheCouplesSheSaid.spec.mjs',
  '**/theKitKeepsTheOwnersRulings.spec.mjs',
  // Its own viewports, 390x844 and 1194x834, dark and light (the budget numbers agree, owner-approved A–L, 12/5/2026).
  '**/theBudgetNumbersAgree.spec.mjs',
  // Its own viewports, 1194x834, 834x1194 and 390x844, dark and light (the month lists the picked day, owner option C, 12/6/2026).
  '**/theMonthListsThePickedDay.spec.mjs',
  // Its own viewport, 390x844, classic and ?neu=1 (the Dietary answer: meal types apart from allergies, "How many?", owner 12/12/2026).
  '**/theDietaryAnswerAsksHowMany.spec.mjs',
  // Its own viewports, 390x844, 820x1180, 1180x820 and 1440x900 (the Next step headline fits its card, owner 12/15/2026).
  '**/heroHeadlineFitsItsCard.spec.mjs',
  // Its own viewports, 360x740 to 1440x900, neu and default look (the headline fit after the independent score, owner 12/15/2026).
  '**/heroHeadlineScoreFixes.spec.mjs',
  // Its own viewports, 1440x900 and 390x844 (next-through: the shopping line at 1440, 820 and 390, a calendar step at 820 and 390, owner 12/15/2026).
  '**/nextThroughShopping.spec.mjs',
  '**/nextThroughCalendarStep.spec.mjs',
  // Its own viewports, 1440x900 and 390x844, dark (a click on an item lands on the item: the calm entry's rows, the board's Book the DJ, the Calendar's money rows and a step's sheet; owner 12/18/2026).
  '**/clicksLandOnTheItem.spec.mjs',
];

// VIEWPORT-INDEPENDENT specs — deliberately a separate list from SELF_PINNED,
// which they are not. Nothing here asserts layout; they exercise the data and
// sync layers, so running them across six geometries buys six identical results
// for six times the wall-clock. They run under `desktop` only, alongside the
// self-pinned ones, because a test has to run SOMEWHERE.
const VIEWPORT_INDEPENDENT = [
  // Its own fixed markup: the audit's R7 rule, no app, no layout of ours.
  '**/neuAuditScrolledAway.spec.mjs',
  // Reads the built stylesheets and the source ones from disk; opens no page (the minifier dropped selectors, 12/30/2026).
  '**/everySelectorSurvivesTheBuild.spec.mjs',
  '**/crossDeviceSync.spec.mjs',
  // Same 5244 harness: a plan from the account can be deleted on any device.
  '**/aSyncedPlanCanBeDeleted.spec.mjs',
  // Same 5244 harness: a second device's edits must not pin over later account copies.
  '**/anEditOnTheSecondDeviceStillSyncs.spec.mjs',
  '**/aHostCanTurnAnalyticsOff.spec.mjs',
  '**/a11yFloor.spec.mjs',
  // ── THE RSVP CASCADE (GOLD-07, 2026-10-18) ─────────────────────────────
  // Belongs here on both counts this list cares about. It asserts only TEXT
  // and payload fields — a headcount, a shopping-list length, a dollar total
  // compared against its own baseline, which job the ranked plan is showing —
  // and not one box. And it is the most expensive spec in the suite per run:
  // three full browser contexts, a driven invite form, and two complete host
  // boots so the before and after are measured on one bundle. Six more
  // geometries would buy six identical results for six times that.
  // It also addresses port 5255 directly, so it would measure the wrong
  // bundle on any project pointed at the shared preview.
  '**/gold07RsvpCascade.spec.mjs',
  // ── THE INVITE CREDIT (issue #100, D-10, 2026-11-05) ─────────────────
  // Text and stored state only, and it addresses port 5255 (the gold07 bundle,
  // the one build with an RSVP API configured) for the same reason gold07 does.
  '**/sharingTheInviteCreditsIt.spec.mjs',
  // ── A REPLY SURVIVES THE SIGN-IN PULL (issue #100, D-7, 2026-11-05) ──
  // Stored state and toast text only, on its own 5277 bundle.
  '**/aReplySurvivesTheSignInPull.spec.mjs',
  // The sign-in traps from the 11/7 live smoke test, same 5277 bundle: stored
  // state, request bodies and toast text, never layout.
  '**/theSignInTrapsAreClosed.spec.mjs',
  // ── REPLIES THAT CANNOT LOAD SAY SO (gold run GOLD-10, 2026-11-05) ────
  // Toast text only, on the gold07 bundle (5255) for its API base.
  '**/repliesThatCannotLoadSaySo.spec.mjs',
  // ── THE SEATING / RAIN PARITY BASELINES (P1-1, 2026-10-18) ─────────────
  // Characterisation of what both surfaces DO today, written so a redesign
  // that changes any of it fails on purpose. Every assertion is on text,
  // stored state, or which control exists — the tallies, the access
  // sentence, what a tap writes, which caveat the forecast offer carries.
  // Nothing measures a box, and nine tests across six more geometries would
  // buy fifty-four identical results.
  '**/seatingAndRainBaseline.spec.mjs',
  // ── THE WALKER ACCEPTANCE CASE (P1-2, 2026-10-18) ──────────────────────
  // Two tests, both on text: whether the house requirements carry a ticked
  // step-free line and the reason under it. No geometry.
  '**/theWalkerReachesThePlan.spec.mjs',
  // ── THE CLAUSE RESOLUTION LOOP (P1-3, 2026-10-18) ──────────────────────
  // Four tests on text and stored state: whether the list outlives creation,
  // whether a clause the app reads is wrongly listed, whether "Noted" sticks
  // across a reload. No geometry.
  '**/theClauseGetsAnAnswer.spec.mjs',
  // ── THE CONSEQUENCE PRIMITIVE (P1-5, 2026-10-18) ───────────────────────
  // Four tests on text and stored state, two of them negative controls. The
  // question, its stated reason, and whether an answer sticks. No geometry.
  '**/weNowNeedToKnow.spec.mjs',
  // ── THE PASS ENTITLEMENT (GOLD-09, 2026-11-02) ────────────────────────
  // Belongs here on both counts. It asserts only TEXT and request counts —
  // which sentence the pass sheet shows, and how many times the shell asked
  // the server — and not one box. And it is expensive: two of its seven
  // tests wait out a 2s + 4s retry ladder, so six more geometries would buy
  // six identical results for six times that. It also addresses port 5266
  // directly, so any project pointed at the shared preview would measure a
  // bundle with billing dormant and pass without executing the path.
  '**/thePassSurvivesTheWebhookRace.spec.mjs',
  // ── THE PASS SHEET'S COPY IS TRUE (audit items P4-P10, 12/14/2026) ────────
  // Sets its own viewports (360x780, 820x1180, 1440x900) and addresses 5266.
  '**/thePassCopyIsHonest.spec.mjs',
  // Its own viewport, 390x844, on its own 5288 bundle (a signed-out host is told before the tap, P7).
  '**/aSignedOutHostIsToldBeforeTheyTap.spec.mjs',
  // ── FAILURE INJECTION (GOLD-10, 2026-11-02) ───────────────────────────
  // Asserts only which sentence appeared and how many times, plus that an
  // unknown event id does not white-screen. No geometry, and three of its
  // four tests sit through a 9s boot-and-settle window, so six more
  // viewports would buy six identical results for six times the wall clock.
  '**/aFailedSaveIsNotSilent.spec.mjs',
  // ── WEATHER HONESTY (GOLD-06 + GOLD-10, 2026-11-02) ───────────────────
  // Asserts which sentence appeared and whether a provider was called. No
  // geometry. It also addresses 5233 AND 5266 directly — it is a
  // differential across two bundles — so any project pointed at one preview
  // would measure half of it.
  '**/noForecastBeatsAWrongOne.spec.mjs',
  // ── A REFUSED SAVE IS NOT CALLED SAVED (2026-11-02) ────────────────────
  // The shell half of the sync-conflict disclosure, on crossDeviceSync's
  // 5244 harness. Asserts the wire (a conditional UPDATE), a toast, a
  // settings-row label and localStorage — no geometry. Same reasoning as
  // crossDeviceSync: six viewports would buy six identical results.
  '**/aRefusedSaveIsNotCalledSaved.spec.mjs',
  // ── A CONTRACT LINK NEVER GOES STALE (H4, 11/12/2026) ──────────────────
  // Same 5244 harness (the one bundle with storage configured). Asserts the
  // sign request, the popup's URL and a toast — no geometry.
  '**/aContractLinkNeverGoesStale.spec.mjs',
  // ── LODGING REACHES THE ACCOUNT (G10, 11/12/2026) ──────────────────────
  // Same 5244 harness. Asserts the wire (which writes carried the shortlist),
  // the cockpit's save-state line and localStorage — no geometry.
  '**/lodgingReachesTheAccount.spec.mjs',
  // ── NOTHING IS LOST TO THE ACCOUNT REFRESH (G15–G18, 11/12/2026) ────────
  // Same 5244 harness, with a multi-studio stateful account. Asserts the wire
  // (which writes landed, and against which version), stored state and toast
  // text — no geometry.
  '**/nothingIsLostToTheAccountRefresh.spec.mjs',
  // Its own 5244 synctest bundle (a refused write is never a storm, production 12/3/2026).
  '**/aRefusedWriteIsNeverAStorm.spec.mjs',
  // ── THE PROFILE FOLLOWS THE ACCOUNT (G19, 11/13/2026) ──────────────────
  // Same 5244 harness. Asserts stored state, the account row and settings-row
  // labels; it opens Ask from the desktop rail, so it runs at desktop only.
  '**/theProfileFollowsTheAccount.spec.mjs',
  // ── TRY FIRST, SIGN IN TO KEEP (owner ruling, 11/12/2026) ──────────────
  // Same 5244 harness. Asserts the wire (which plans were upserted), stored
  // state and the sign-in ask's text — no geometry.
  '**/tryFirstSignInToKeep.spec.mjs',
  // ── THE PEOPLE ATTENDANCE ZONE (redesign step 3, 2026-10-20) ───────────
  // Six tests on text and stored state, including a paired fixture that
  // differs by ONE field (guestCountSource) and a negative control proving
  // the legacy body is untouched without ?people=1. Every assertion is a
  // sentence or a persisted value — the figure, whose number it is, whether
  // anyone is said to have replied, what a confirm writes. No geometry here;
  // the responsive composition gets its own captures in steps 9-11.
  '**/thePeopleZoneTellsTheTruth.spec.mjs',
  // ── THE FOUR THAT TIMED SHARD 3 OUT (2026-10-06) ────────────────────────
  // These landed the same day and each drives the REAL creation flow — clear
  // storage, type the 179-character seed, wait for the parse, assemble, open
  // the plan — once per test, eight times across the four files. On seven
  // projects that is fifty-six full creations, and shard 3 ran 30m19s against
  // `timeout-minutes: 30`. No test failed; the clock did. That is the failure
  // this file's own comment at :155 already recorded once before.
  //
  // They belong here on the merits, not as a timeout dodge. Every assertion in
  // all four is on TEXT — which exclusions the budget ask names, whether the
  // no-signal banner fired, whether the invite row carries its booking window,
  // whether the budget slot proposes or scolds. Not one of them measures a box.
  // Six more geometries buy six identical results, which is exactly the rule
  // this list exists for.
  //
  // WHAT THAT GIVES UP, stated rather than discovered later: the exclusions
  // sentence is now eight items in one run-on line, and at 390px nothing
  // checks what it does to the screen. That is a real gap and it is a LAYOUT
  // gap — it wants its own density spec on the mobile project, not these four
  // text assertions re-run at six widths to no effect.
  '**/theBudgetAskSaysWhoseMoney.spec.mjs',
  '**/theBudgetSlotIsNotScolding.spec.mjs',
  '**/theInviteSaysWhenToBook.spec.mjs',
  '**/theNoSignalBannerTellsTheTruth.spec.mjs',
  // ── AND THE TWO THAT TIMED IT OUT A SECOND TIME, SAME DAY ──────────────
  // Added 2026-10-06 after shard 3 hit `timeout-minutes: 30` AGAIN, at
  // 30m13s. Both drive the real creation flow — clear storage, type the
  // 179-character seed, wait for the parse, assemble — and both were written
  // the same evening as the four above, by the same hand, which had already
  // learned this lesson once and did not apply it to the next two files.
  // They belong here on the same merits: every assertion in both is on TEXT.
  // One checks that a pacing task's authored copy reaches the checklist, the
  // other that the creation screen names what to type. Neither measures a box.
  '**/theAltitudeReachesThePlan.spec.mjs',
  '**/theCreationScreenSaysWhatToType.spec.mjs',
  // ── THE DEMO BAR (2026-10-07) ──────────────────────────────────────────
  // Arms the bar, seeds, reseeds, removes, disarms. Every assertion is on
  // stored state or on text — the "Set your budget" beat, the fresh id, the
  // tombstone, the no-data toast. Nothing measures a box, and the bar is
  // fixed inline chrome that is identical at every width. Six geometries
  // would buy six identical results and tap Seed / reset twelve more times.
  '**/theDemoResetsToTheSamePlace.spec.mjs',
  // ── NO SILENT LEGACY BRIEF (S9-5, 11/11/2026) ─────────────────────────
  // Asserts which sentence appeared, whether a link was made, how many mint
  // requests went out, and which client event fired. No geometry, and it
  // addresses 5266 directly, so a project on the shared preview would measure
  // a bundle with billing dormant.
  '**/aFailedBriefMakesNoLink.spec.mjs',
  // ── DEVICE NOTIFICATIONS (owner decision "B", 11/20/2026) ─────────────
  // Whether a settings row exists, what the browser was asked, and what the
  // server was sent; no geometry. Sets its own user agent per test (desktop,
  // iPhone and iPad; a project's own UA would change which row is drawn) and
  // addresses 5277.
  '**/theDeviceNotificationsRow.spec.mjs',
  // Toast text and the sign-in sheet only, on its own 5277 bundle (an
  // unsaved plan's RSVP check asks to sign in, owner 11/24/2026).
  '**/anUnsavedPlanAsksToSignInForRsvps.spec.mjs',
  // Its own viewports, 390 and 1440, on its own 5277 bundle (a signed-in
  // welcome can sign out, real-delivery run 12/1/2026).
  '**/aSignedInWelcomeCanSignOut.spec.mjs',
  // Its own viewport, 390 (a phone reaches Date & time from the header date,
  // live check 12/1/2026).
  '**/aPhoneReachesDateAndTime.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (the invite
  // preview shows her photo, owner report 12/1/2026).
  '**/theInvitePreviewShowsHerPhoto.spec.mjs',
  // Its own viewport, 320×640, both shells (tab labels keep clear, 12/1/2026).
  '**/theTabLabelsKeepClearAt320.spec.mjs',
  // Its own viewport, 1440 with a card docked (the part bar's background, live check .16).
  '**/thePartBarHasThePageBehindIt.spec.mjs',
  // Its own viewports, 390 and 1194 (the ask says why prices rose, live check .16).
  '**/theAskSaysWhyThePricesRose.spec.mjs',
  // Its own viewport, 1440 (the Guests kit's bar background, live check .16).
  '**/theGuestsBarHasThePageBehindIt.spec.mjs',
  // Its own viewports, 390 and 1194 (the invite's copy sits on top of its paper; no fade over it in the preview frame, owner 12/2/2026).
  '**/theInviteCopySitsOnThePaper.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (one invite path under ?parts=new, owner report 12/2/2026).
  '**/theInviteHasOnePath.spec.mjs',
  // Its own viewports, 390 and 1194 (guest photos live in Updates and questions, Guests path audit 12/3/2026).
  '**/guestPhotosLiveInUpdates.spec.mjs',
  // Its own viewports, 390 and 1194 (Messages lives in Updates and questions, Guests path audit F-06, owner 12/3/2026).
  '**/messagesLiveInUpdates.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (a send waits for the save, owner report 12/2/2026).
  '**/aSendWaitsForTheSave.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (each guest gets one line, Guests path audit F-07/F-08/F-11/F-12).
  '**/eachGuestGetsOneLine.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (a reply through her own invite keeps her row, owner bug 12/4/2026).
  '**/aReplyKeepsTheInvitedGuest.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (a conflict says what each choice does, owner's iPad 12/3/2026).
  '**/aConflictSaysWhatEachChoiceDoes.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (Retry is this plan's own, owner's report 12/3/2026).
  '**/retryIsThisPlansOwn.spec.mjs',
  // Its own viewports, 390 and 1194, on its own 5277 bundle (a plan from another account says where it lives, owner's iPad 12/3/2026).
  '**/aPlanFromAnotherAccountSaysWhereItLives.spec.mjs',
];

const NON_RESPONSIVE = [...SELF_PINNED, ...VIEWPORT_INDEPENDENT];

// ─── WEBKIT PROJECTS: ONLY WHEN NAMED (12/15/2026) ───────────────────────────
// `webkit` (desktop Safari 1440x900) and `webkit-mobile` (an iPhone 14, 390x844,
// touch) exist to find what Chromium cannot (Safari-engine rendering). They are
// NOT part of the matrix and gate nothing: a bare `playwright test` has no
// project named and would run every project in the list, so these two are put
// in the list ONLY when the command line names one (`--project=webkit`,
// `--project webkit webkit-mobile`, `-p webkit`) or PW_WEBKIT=1 is set (a
// worker that re-reads this file does not see the runner's argv). Nothing about
// the seven existing projects changes either way:
// test/playwrightWebkitProjectsAreOptIn.test.mjs proves it.
// Not in any required list, shard or CI job (checks.yml names its projects).
export function webkitNamed(argv = process.argv, env = process.env) {
  if (env.PW_WEBKIT === '1') return true;
  let reading = false;
  for (const a of argv.slice(2)) {
    const eq = a.match(/^(?:--project|-p)=(.*)$/);
    if (eq) { reading = true; if (/(^|,)webkit(-mobile)?(,|$)/.test(eq[1])) return true; continue; }
    if (a === '--project' || a === '-p') { reading = true; continue; }
    if (a.startsWith('-')) { reading = false; continue; }
    if (reading && /^webkit(-mobile)?$/.test(a)) return true;
  }
  return false;
}
// Workers re-read this file without the runner's argv; the runner (this load) leaves the answer in the environment it forks them with.
if (webkitNamed()) process.env.PW_WEBKIT = '1';
const WEBKIT_PROJECTS = [
  { name: 'webkit', use: { browserName: 'webkit', viewport: { width: 1440, height: 900 } } },
  // devices['iPhone 14'] is 390x664 (Safari's chrome removed); the board's phone is 390x844, so the viewport is set back to it.
  { name: 'webkit-mobile', use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } } },
];

export default defineConfig({
  testDir: './e2e',
  // Stops the run, named, when the served bundle was not built with
  // `npm run e2e:build` (e2e/e2eBuildGuard.mjs says why).
  globalSetup: './e2e/e2eBuildGuard.mjs',
  timeout: 30_000,
  // ── THE GATE WAS A COIN FLIP (2026-08-06, board, production seat) ─────────
  // Two full runs at the same SHA on the same machine produced DISJOINT failure
  // sets — five failures then three, with not one individual case repeating.
  // tabletLandscapeSplit and decisionIdentity each failed once and passed once.
  // That is flake, not a broken build, and it matters more than it sounds:
  // pages-from-source.yml auto-publishes every push to main, so a green run was
  // proving the dice landed rather than that the UI was intact. It also means
  // every "e2e green" claimed today carried an unknown amount of luck.
  //
  // Two changes, both narrow. `retries: 1` distinguishes a flake from a real
  // failure instead of hiding it — a test that passes on retry is still
  // REPORTED as flaky, so the signal survives. `workers: 2` cuts the contention
  // between four browsers driving geometry-sensitive layout assertions on one
  // machine; the specs measure rendered boxes, which is exactly what starves
  // under parallel load. Slower, and honest.
  //
  // The real fix is upstream: several specs wait on page.waitForTimeout(2200)
  // rather than on a state. That is the actual flake source and it is named in
  // the path-to-9, not fixed here.
  retries: 1,
  // ── FOUR LOCALLY, TWO IN CI (2026-09-27, measured) ───────────────────────
  // `workers: 2` above is the 2026-08-06 anti-flake setting and it stays in
  // CI. Locally it was leaving a 14-core machine almost idle: the full matrix
  // ran 1.2 HOURS at 2 workers (matrix10, 2,327 passed) and 35.2 MINUTES at 4
  // (matrix12, 2,341 passed) — 2x, with ZERO failures and ZERO flaky in both.
  //
  // CI KEEPS 2 ON PURPOSE. Hosted runners are a fraction of this machine's
  // cores, and these specs measure rendered geometry — they degrade under CPU
  // starvation rather than failing cleanly, which is how the coin-flip gate
  // happened in the first place. checks.yml already parallelises with two
  // shards at 26m each and only 12% margin; raising workers inside a small
  // runner is the opposite of what that margin wants.
  //
  // AND ONE CLEAN RUN IS ONE SAMPLE. The finding this setting exists for was
  // precisely that a single green run proves the dice landed. 4 is adopted
  // locally because the downside is a rerun and the upside is half an hour a
  // cycle; it is NOT evidence that 8 would hold, and the honest next step if
  // anyone wants more is repetition, not optimism.
  //
  // The real fix is still upstream and still not done: 187 `waitForTimeout`
  // calls, 3.5 minutes of dead sleep per pass, waiting on the clock instead of
  // on a state. That is both the flake source and the wall-clock floor.
  workers: Number(process.env.PW_WORKERS) || (process.env.CI ? 2 : 4),
  // ── BLOB WHEN SHARDED, LIST OTHERWISE (2026-09-18) ───────────────────────
  // `blob` is the only reporter `merge-reports` can recombine, and CI now runs
  // two shards that have to produce ONE total. Gated on an env var rather than
  // on `process.env.CI` so a local `npx playwright test` still prints the list
  // it always did — and so the sandbox/self-hosted paths are unaffected.
  reporter: process.env.PW_BLOB ? [['blob']] : [['list']],
  use: {
    // vite preview serves dist under the build base.
    baseURL: previewUrl(BASE_PORT),
    // ── A PRE-INSTALLED BROWSER, WHERE ONE IS PROVIDED ─────────────────────
    // Sandboxed CI images ship Chromium at a fixed path and forbid
    // `playwright install`, so when @playwright/test's pinned build number
    // moves ahead of the image's, every spec fails at launch with "Executable
    // doesn't exist" — a browser-provisioning fact reported as ten red tests.
    // Opt-in and absent by default: unset, this is `undefined` and Playwright
    // resolves its own download exactly as before, so a developer machine is
    // untouched.  PW_CHROMIUM=/opt/pw-browsers/chromium npm run test:e2e
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  // Two real geometries (Up-Next #3): portrait phone + the wide-but-short
  // landscape that the min-height guards exist for. Every probe runs in both.
  // ── SPECS THAT PIN THEIR OWN GEOMETRY RUN ONCE, NOT SIX TIMES ──────────────
  // Measured 2026-08-15 on an 18.6-minute run: 440 executed tests over 6
  // projects, and a large share of them were the SAME test repeated at six
  // viewports it discards on its first line. `statColumnChips` is named
  // "1440x900" and ran in mobile, landscape, tablet, tablet-land, desktop AND
  // wide; `heroVoid` is named "768x1024" and does the same. Six identical runs
  // differing only in a viewport the test overrides before it asserts anything.
  //
  // THE TEST FOR INCLUSION IS PER-TEST, NOT PER-FILE, and that distinction is
  // the whole safety of this change. A file merely CONTAINING `setViewportSize`
  // does not qualify — `lodgingCockpit.spec.mjs` has 11 tests and pins in
  // exactly one of them (:319), so its other ten inherit the project viewport
  // and genuinely need the matrix. It is deliberately NOT in this list.
  //
  // Every file below sets the viewport in every test, or in a `boot()` helper
  // that every test calls (mobileTapFloor). Running them once therefore loses
  // no coverage at all: the five dropped executions were doing identical work.
  // The three `_*Capture` specs are env-guarded render tools that skip unless
  // their flag is set; they have no business running six times either.
  //
  // If you add a spec that pins its own geometry, add it here. If you add one
  // that does not, leave it out — the default is the full matrix, which is the
  // safe direction to be wrong in.
  projects: [
    // A PHONE, not a narrow desktop window (board, stage 4, 2026-11-02 —
    // Bach/Bolton: "a 430px desktop window checked as a phone is checking, not
    // testing"). isMobile makes Chromium honour the meta viewport and mobile
    // layout rules, hasTouch turns on touch events and (pointer: coarse),
    // deviceScaleFactor 3 is a current iPhone's density, and the UA is a
    // phone's — so a branch on any of those is exercised the way a host's
    // phone exercises it. Still Chromium, not WebKit: Safari-engine behaviour
    // is NOT covered here, and the gate page says so.
    { name: 'mobile',    use: { viewport: { width: 430, height: 860 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
      testIgnore: NON_RESPONSIVE },
    { name: 'landscape', use: { viewport: { width: 860, height: 430 } }, testIgnore: NON_RESPONSIVE },
    // Tablet joined the matrix with the first ported tablet ruling (T1,
    // 2026-07-22) — every probe now guards the full-bleed tablet layouts.
    { name: 'tablet',      use: { viewport: { width: 768,  height: 1024 } }, testIgnore: NON_RESPONSIVE },
    { name: 'tablet-land', use: { viewport: { width: 1024, height: 768 } }, testIgnore: NON_RESPONSIVE },
    // A 13-inch iPad in PORTRAIT is 1024 wide, so it resolves to tablet-land —
    // whose project above is 1024x768, short and wide. Tall-and-narrow was tested
    // at no size, and that is the geometry the fold defect lived in (host-reported
    // 2026-08-17: the handle sat 49% up a 1366px screen).
    { name: 'tablet-tall',  use: { viewport: { width: 1024, height: 1366 } }, testIgnore: NON_RESPONSIVE },
    // ── THE MATRIX STOPPED BELOW THE FEATURE IT SHOULD GUARD (2026-08-06) ───
    // Every project above is under 1280, and 1280 is exactly where the shell
    // stops being a phone silhouette and the responsive command / food / data
    // canvases switch on. So the largest CSS feature in the repo — the two-column
    // command grid, the data-tier reflow, the widescreen step — was structurally
    // unreachable by CI, and a design audit found real breakage there that no
    // test could have caught: 3- and 4-column nav rules laying out inside a
    // 393px phone, guests and vendors collapsing into one column with text
    // overlapping, panels refusing 340px of window height.
    // Adding the two geometries the rules are actually written for.
    // `desktop` is the one project that RUNS the self-pinning specs — they have
    // to run somewhere, and this is the geometry closest to what most of them
    // set for themselves, so a spec that ever loses its own setViewportSize
    // degrades to something sane rather than to a phone.
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'wide',    use: { viewport: { width: 1920, height: 1080 } }, testIgnore: NON_RESPONSIVE },
    ...(webkitNamed() ? WEBKIT_PROJECTS : []),
  ],
  webServer: [
    {
      // Serves the EXISTING dist — run `npm run e2e:build` first (CI chains
      // them). Keeping the build out of here makes the readiness probe
      // deterministic.
      // e2e:build, NOT build: this suite needs REACT_APP_API_BASE_URL baked,
      // and `npm run build` bakes no REACT_APP_* at all. fixtures.mjs's header
      // has the whole story and what following this line used to cost.
      // --host 127.0.0.1: under Node ≥17 'localhost' resolves IPv6-first, so a
      // bare preview binds ::1 and the IPv4 readiness probe refuses forever.
      command: `E2E_BASE=1 npx vite preview --port ${BASE_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(BASE_PORT),
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      // ── THE CROSS-DEVICE SYNC HARNESS ────────────────────────────────────
      // Its own bundle, because it needs a Supabase project configured (a fake
      // one) and the dev auth-bypass forced off. Wired here so it cannot quietly
      // stop running: it used to self-skip when this server was absent, and 24
      // silent skips are indistinguishable from 24 passes in a summary line.
      // A gate that can vanish without anyone noticing is not a gate.
      //
      // BUILDS FIRST, unlike the server above, and that difference is load-
      // bearing: dist-synctest is gitignored and is not produced by any other
      // command, so without the build this either serves a stale bundle (testing
      // code nobody has) or nothing at all. The main dist is built by the deploy
      // path; this one has no other author.
      //
      // AUTH_BYPASS must be inline — .env.local sets it true for dev and outranks
      // .env.[mode]. With the bypass on, currentStudioId() returns the non-uuid
      // 'dev-studio', loadEvents() bails before any cloud call, and every test in
      // that spec passes while measuring NOTHING. That is not hypothetical; it is
      // what happened on the first run.
      command: `REACT_APP_AUTH_BYPASS=false npx vite build --mode synctest --outDir dist-synctest && E2E_BASE=1 npx vite preview --outDir dist-synctest --port ${SYNCTEST_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(SYNCTEST_PORT),
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // ── THE GOLD-09 PASS ENTITLEMENT HARNESS ─────────────────────────────
      // Its own bundle, and the requirement is stricter than GOLD-07's.
      // passGate.js answers "allowed" at EVERY gate while isBillingLive() is
      // false, and that needs BOTH a truthy REACT_APP_API_BASE_URL and an
      // explicit REACT_APP_BILLING_LIVE === '1'. The shared e2e bundle carries
      // neither, so against it the refresh effect returns on its first line and
      // a spec would pass having executed none of the entitlement path. That is
      // how GOLD-09 stayed open while passGate.test.js and
      // passEntitlement.test.js were both green: the unit suites drive the
      // modules, and nothing drove the shell.
      //
      // NOT baked into the shared bundle, and this one is not just noisy:
      // REACT_APP_BILLING_LIVE=1 is the live-money switch. It belongs to a
      // throwaway harness whose API host cannot resolve, or to production
      // after D-2's five preconditions — never to the suite every spec runs on.
      //
      // BUILDS FIRST, like the two harnesses below: dist-passgate is gitignored
      // and no other command produces it, so without the build this serves a
      // stale bundle or nothing at all.
      command: `npx vite build --mode passgate --outDir dist-passgate && E2E_BASE=1 npx vite preview --outDir dist-passgate --port ${PASSGATE_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(PASSGATE_PORT),
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // ── THE GOLD-07 RSVP CASCADE HARNESS ─────────────────────────────────
      // Its own bundle for the same reason the sync harness has one: it needs
      // an env the shared bundle deliberately does not carry. ⚠️ STALE SINCE
      // 2026-10-19, kept for its reasoning: `e2e:build` now bakes
      // REACT_APP_API_BASE_URL=https://e2e-mock.invalid, so the shared bundle
      // IS api-configured (re-measured from dist/ 2026-11-02; trusting this
      // sentence put a wrong arm in noForecastBeatsAWrongOne). Of the harness
      // bundles only dist-synctest bakes no API base. As written on 10-18: the ordinary e2e
      // build bakes NO REACT_APP_API_BASE_URL (measured 2026-10-18 — the built
      // index chunk's whole env object is `{NODE_ENV:"production"}`), so
      // isRsvpApiConfigured() is false and the entire backend leg of the RSVP
      // cascade is unreachable from the browser suite: submitRsvp throws before
      // it fetches, the read-back effect returns on its first line, and the
      // snake_case normalisation in HostShellV2 has never been executed by any
      // test in either suite.
      //
      // NOT baked into the shared bundle, deliberately. fixtures.mjs records
      // what happened the last time a truthy API base reached all 126 specs at
      // once: every surface that gates on it fired a request at a host that
      // cannot resolve, and two specs asserting "no console errors" went red
      // for a reason that had nothing to do with them.
      //
      // BUILDS FIRST, like the sync harness and for the same reason:
      // dist-gold07 is gitignored and no other command produces it, so without
      // the build this serves a stale bundle or nothing.
      command: `npx vite build --mode gold07 --outDir dist-gold07 && E2E_BASE=1 npx vite preview --outDir dist-gold07 --port ${GOLD07_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(GOLD07_PORT),
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // ── THE SIGNED-IN REPLY HARNESS (issue #100, D-7) ────────────────────
      // A guest's reply merged on the host's device and the sign-in pull then
      // overwrote it. That needs a signed-in Supabase session AND an RSVP API
      // base at once; synctest has one, gold07 the other, and neither may be
      // widened (see .env.gold07). Same shape as both: fake hosts, every
      // request intercepted, built first because dist-rsvpsync has no other
      // author. AUTH_BYPASS inline for the reason the sync harness gives.
      command: `REACT_APP_AUTH_BYPASS=false npx vite build --mode rsvpsync --outDir dist-rsvpsync && E2E_BASE=1 npx vite preview --outDir dist-rsvpsync --port ${RSVPSYNC_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(RSVPSYNC_PORT),
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // ── THE SIGNED-OUT PASS HARNESS (audit P7, 12/14/2026) ───────────────
      // An account configured AND billing live at once: rsvpsync has the first,
      // passgate the second, and neither may be widened (see .env.passsignin).
      // Fake hosts, every request intercepted, built first because
      // dist-passsignin has no other author. AUTH_BYPASS inline, as above.
      command: `REACT_APP_AUTH_BYPASS=false npx vite build --mode passsignin --outDir dist-passsignin && E2E_BASE=1 npx vite preview --outDir dist-passsignin --port ${PASSSIGNIN_PORT} --strictPort --host 127.0.0.1`,
      url: previewUrl(PASSSIGNIN_PORT),
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
