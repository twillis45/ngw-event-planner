#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
while [ ! -f $S/rls/run4.done ]; do sleep 5; done
cd $S/routeline-after/hostv2
$S/pwlock.sh env OUT=$S/rls/out SHOTS=$S/routeline-after/hostv2/review-artifacts/flights-routeline-score PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/misc.json npx playwright test e2e/zzScoreMisc.spec.mjs --project=desktop --workers=2 --retries=0 --reporter=json > $S/rls/misc.log 2>&1
echo done > $S/rls/run5.done
