#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
cd $S/verify-money/hostv2
npx playwright test e2e/zzScoreFlights2a.spec.mjs e2e/zzScoreFlights2b.spec.mjs e2e/zzScoreFlights2c.spec.mjs e2e/zzScoreFlights2d.spec.mjs e2e/zzScoreFlights2e.spec.mjs e2e/flightsCompareRows.spec.mjs e2e/flightsDraftsKeep.spec.mjs e2e/flightsMeasures.spec.mjs e2e/flightsRotation.spec.mjs e2e/flightsShortAndSplit.spec.mjs e2e/flightsPhoneUnchanged.spec.mjs e2e/flightsStages.spec.mjs --project=desktop --workers=3 --retries=0 --reporter=list > $S/score2-main.log 2>&1
echo MAIN_DONE >> $S/score2-main.log
cd $S/score-flights-scratch2/hostv2
npx playwright test e2e/flightsCompareRows.spec.mjs e2e/flightsDraftsKeep.spec.mjs e2e/flightsMeasures.spec.mjs e2e/flightsShortAndSplit.spec.mjs --project=desktop --workers=3 --retries=0 --reporter=list > $S/score2-fault.log 2>&1
echo FAULT_DONE >> $S/score2-fault.log
