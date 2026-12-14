#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
while [ ! -f $S/rls/run2.done ]; do sleep 5; done
cd $S/routeline-before/hostv2
$S/pwlock.sh env OUT=$S/rls/out SHOTS=$S/routeline-after/hostv2/review-artifacts/flights-routeline-score TAG=before PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/before-light.json npx playwright test e2e/zzScoreRL.spec.mjs --project=desktop --workers=3 --retries=0 --reporter=json -g " light " > $S/rls/before-light.log 2>&1
echo done > $S/rls/run3.done
