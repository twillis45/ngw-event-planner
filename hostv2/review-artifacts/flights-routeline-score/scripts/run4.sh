#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
cd $S/routeline-after/hostv2
$S/pwlock.sh env PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/after-specs.json npx playwright test e2e/airlineMarksEverywhere.spec.mjs e2e/compareSort.spec.mjs e2e/flightsCompareRows.spec.mjs e2e/flightsDraftsKeep.spec.mjs e2e/flightsLogoTile.spec.mjs e2e/flightsMeasures.spec.mjs e2e/flightsPhoneUnchanged.spec.mjs e2e/flightsRotation.spec.mjs e2e/flightsRouteLine.spec.mjs e2e/flightsShortAndSplit.spec.mjs e2e/flightsStages.spec.mjs e2e/flightsTopOfScreen.spec.mjs e2e/pasteResults.spec.mjs e2e/theIpadPartsFollowTheirBoards.spec.mjs e2e/tripBookings.spec.mjs e2e/lodgingCockpit.spec.mjs e2e/lodgingReachesTheAccount.spec.mjs e2e/lodgingSpendGuard.spec.mjs e2e/lodgingWearsTheAppFrame.spec.mjs --project=desktop --project=mobile --workers=3 --retries=0 --reporter=json > $S/rls/after-specs.log 2>&1
echo done > $S/rls/run4.done
