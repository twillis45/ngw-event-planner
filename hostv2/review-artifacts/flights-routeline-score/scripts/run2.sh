#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
for W in before after; do
 cd $S/routeline-$W/hostv2
 $S/pwlock.sh env OUT=$S/rls/out TAG=$W PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/$W-logos.json npx playwright test e2e/zzScoreLogos.spec.mjs --project=desktop --workers=1 --retries=0 --reporter=json > $S/rls/$W-logos.log 2>&1
done
for W in after fix; do
 cd $S/routeline-$W/hostv2
 $S/pwlock.sh env PLAYWRIGHT_JSON_OUTPUT_NAME=$S/rls/$W-order.json npx playwright test e2e/zzScoreReadOrder.spec.mjs --project=desktop --workers=2 --retries=0 --reporter=json > $S/rls/$W-order.log 2>&1
done
echo done > $S/rls/run2.done
