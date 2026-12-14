#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
W=$1; TAG=$2; shift 2
cd $S/routeline-$W/hostv2
$S/pwlock.sh env OUT=$S/rls/out SHOTS=$S/routeline-after/hostv2/review-artifacts/flights-routeline-score TAG=$TAG PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/$TAG-measure.json npx playwright test e2e/zzScoreRL.spec.mjs --project=desktop --workers=3 --retries=0 --reporter=json "$@" > $S/rls/$TAG-measure.log 2>&1
echo done >> $S/rls/$TAG-measure.done
