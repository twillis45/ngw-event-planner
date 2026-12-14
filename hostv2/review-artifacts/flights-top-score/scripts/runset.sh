#!/bin/zsh
# usage: runset.sh <worktree> <outjson>
W=/private/tmp/claude-501/s/510490168880/scratchpad/$1
cd $W/hostv2
E=e2e
PLAYWRIGHT_JSON_OUTPUT_NAME=$2 /private/tmp/claude-501/s/510490168880/scratchpad/pwlock.sh npx playwright test $E/flightsTopOfScreen.spec.mjs $E/flightsCompareRows.spec.mjs $E/flightsDraftsKeep.spec.mjs $E/flightsMeasures.spec.mjs $E/flightsShortAndSplit.spec.mjs $E/pasteResults.spec.mjs $E/compareSort.spec.mjs $E/flightsStages.spec.mjs $E/airlineMarksEverywhere.spec.mjs $E/flightsRotation.spec.mjs $E/flightsPhoneUnchanged.spec.mjs $E/tripBookings.spec.mjs $E/lodgingCockpit.spec.mjs $E/lodgingWearsTheAppFrame.spec.mjs $E/lodgingSpendGuard.spec.mjs $E/airlineLogoSlot.spec.mjs $E/readThisLink.spec.mjs $E/theHiringPageCountsConflicts.spec.mjs $E/deskAfterMoneyAndPlan.spec.mjs $E/moneyGraph.spec.mjs $E/theIpadPartsFollowTheirBoards.spec.mjs --project=desktop --project=mobile --workers=3 --retries=0 --reporter=json
