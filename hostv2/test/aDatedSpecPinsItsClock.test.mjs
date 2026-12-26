// ─── A SPEC WITH A DATE STILL TO COME PINS ITS CLOCK (12/26/2026) ──────────────────────────────────────────────────────────────
// CI run 51891142144 went red with no code change: the Space sheet specs' made-up plan is dated 12/26/2026, and on that day the app
// shows the event day, which has no "Space, seats" sidebar row. A date written in a spec (or in a kit it imports) that was still to
// come when the spec was written will one day be "today", then "past", and the screen under test changes by itself.
//
// THE RULE: a spec holding a date after FLOOR, itself or through a local import, pins the browser's clock (pinToday in fixtures.mjs,
// or page.clock). LEFT lists the specs that already broke the rule when it was written; it only shrinks, so a NEW one fails here.
// The check does not read today's date. It cannot tell that a pin in a kit is actually called.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../e2e');
const FLOOR = '2026-12-26';
const DATE = /['"`](20\d\d-\d\d-\d\d)/g;
const PIN = /\bpinToday\(|clock\.(?:setFixedTime|install|setSystemTime|pauseAt)\(/;
const LOCAL = /from\s+['"]\.\/([\w.-]+\.(?:mjs|json))['"]|new URL\(\s*['"]\.\/([\w.-]+\.json)['"]/g;
const SHARED = 'fixtures.mjs';   // every spec imports it; it holds no plan

const read = (f) => readFileSync(path.join(E2E, f), 'utf8');
const dated = (src) => [...src.matchAll(DATE)].some((m) => m[1] >= FLOOR);
const breaks = (spec) => {
  const src = read(spec);
  const files = [src, ...[...src.matchAll(LOCAL)].map((m) => m[1] || m[2]).filter((f) => f !== SHARED).map(read)];
  return files.some(dated) && !files.some((s) => PIN.test(s));
};

const LEFT = `
aBareCityIsATownNotAPlace
aCohostSeesTheirOwnRole
aContractLinkNeverGoesStale
aCountSheClearedIsCleared
aGuestCanChangeOrDeleteHerReply
aGuestsReplyIsOnlyWhatSheSaid
aHiredVendorCardControlsWork
aNameAddedTwiceIsNamed
aPaperCardWearsItsFoil
aPaperCardWearsItsMonogram
aPaperWearsItsMetal
aPickedReplyShowsOnEveryInvite
aRateIsNotFree
aRefusedSaveIsNotCalledSaved
aRefusedWriteIsNeverAStorm
aReplyChangedOnTwoDevicesIsSaid
aReplySentOfflineSendsOnce
aSharedLinkHasNoLateGuests
aShortNameIsAskedNotAssumed
aSignInAskHasAButton
aStoreWithNoBar
aSyncedPlanCanBeDeleted
aTagWhereGuestsLook
aTownSuggestsItsMarket
addSeveralItemsAtOnce
airlineLogoSlot
airlineMarksEverywhere
anAlertOpensItsEvent
anEditOnTheSecondDeviceStillSyncs
anIPadTurnedMidSessionReLaysOut
anUnsavedPlanAsksToSignInForRsvps
closeItAndOpenItAgain
compactOptions
compactOptionsMeasure
compareSort
contactComesWithTheName
crossDeviceSync
deletingYourLastEvent
demoSeedMakesTrips
everyPlaceInputSavesItsZip
familySeesThePlanReadOnly
flightsCompareRows
flightsDraftsKeep
flightsLogoTile
flightsMeasures
flightsPhoneUnchanged
flightsRotation
flightsRouteLine
flightsShortAndSplit
flightsStages
flightsTopOfScreen
guestChipsSizedToTheEvent
healthDetailsSayWhoSeesThem
herLinkFillsHerContact
herOwnEventIsFirst
herOwnLinkKnowsHer
heroVoid
ignitionBudget
lightLipIsClear
litKeyPulses
lodgingCockpit
lodgingFixesR3TypedMoney
lodgingReachesTheAccount
lodgingSpendGuard
marketUnderTwoNames
measureFoodParity
mobileTapFloor
moneyHasOneOwner
neuFoodParity
noFriendsOnANoPlusOnesPlan
noKitchenNoShoppingList
noOvenNoBakeItButton
notForUsIsReversible
nothingIsLostToTheAccountRefresh
nothingIsUnreadableInLight
nothingPressableIsUnderTheFloor
onTheListMeansOnTheList
oneMomentAndADoor
oneTapForAShelf
oneWayOutOfASection
pasteResults
pinnedTotalCountsWhatItPrices
regimeBoundary
repastCommunityAttribution
rsvpCapability
runThreeScreensSaySo
sheKnowsItIsOld
smallTextReadsAndSmallTargetsTap
spreadLinkTapFloor
statColumnChips
tabletLandscapeSplit
tapTargets
theBarIsOnEveryFoodTab
theBudgetDropsTheGroceries
theBudgetSlotIsNotScolding
theContactLineNamesWhoSeesIt
theCouplesSheSaidReachTheList
theCspHoldsOnTheBuiltApp
theDatePollAsksOnTheInvite
theDayToldThemToCook
theDinnerStepsAreOneGroup
theFlightsHeaderControlsDoNotOverlap
theFoilCatchesTheLight
theGuestsPageKeepsItsOneButton
theHostCanTurnTheLightsOn
theInviteCopyIsSolidInk
theInviteReplyLeads
theInviteSitsBalanced
theLightsGoOnAndOff
theNoSignalBannerTellsTheTruth
thePreviewShowsWhatAGuestSees
theProfileFollowsTheAccount
theRegionSaysWhatItAsks
theReplyIsNeverCutOff
theRoomsReachTheBudgetScreen
theRsvpFooterFlowsBelow
theShellOpensWithoutSignal
theSignInIsOneRow
theSignInTrapsAreClosed
theSmallSheetsSayItPlainly
theSpanSurvivesACorrection
theSplashIsFullBleedOnDesktop
theStartTimeHasTwoEditorsAndOneStore
theStayKnowsTheParty
theTouchFrameIsFullBleed
theVendorPageLivesInTheNewApp
theVenueKindKeysHoldTheFloor
threeLayersOfPrice
totalSurvivesScroll
tryFirstSignInToKeep
twoDevicesChecksCombine
twoGroupsOneLetter
twoTabsLoseNothing
vendorRangesSayWhatTheyAre
whatItActuallyPriced
whichRegionalAnswer
whoseDayIsThisWrittenFor
wideCanvas
`.split(/\s+/).filter(Boolean);

const specs = readdirSync(E2E).filter((f) => f.endsWith('.spec.mjs') && !f.startsWith('_'));
const offenders = specs.filter(breaks).map((f) => f.replace('.spec.mjs', ''));

describe('a spec with a date still to come pins its clock', () => {
  it('no spec outside the list holds such a date with the real clock', () => {
    expect(offenders.filter((f) => !LEFT.includes(f)), 'pin the clock: pinToday(page, "YYYY-MM-DD") from e2e/fixtures.mjs').toEqual([]);
  });
  it('the list only shrinks: every name on it still breaks the rule', () => {
    expect(LEFT.filter((f) => !offenders.includes(f))).toEqual([]);
  });
});
