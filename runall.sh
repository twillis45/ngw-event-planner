#!/bin/zsh
cd /private/tmp/claude-501/s/510490168880/scratchpad/accent-ink/hostv2
for t in 1 2 3 4 5 6 7 8; do
  ACCENT_PHASE=after ACCENT_CROPS=1 ACCENT_CANDS='{"today":"#1762B7","edge":"#1863B9","c42":"#1D68BE","c40":"#206BC2"}' PWSLOTS=3 PWWORKERS=2 scripts/pwslot.sh npx playwright test e2e/theSelectedTileIsOneBlue.spec.mjs e2e/_accentInkCrops.spec.mjs e2e/railSelectedIsClear.spec.mjs e2e/planListsMatch.spec.mjs e2e/thePlanLegendHasDots.spec.mjs e2e/everyStatusDotIsADome.spec.mjs e2e/nothingIsUnreadableInLight.spec.mjs e2e/aRaisedTileHasASmoothCorner.spec.mjs e2e/lightLipIsClear.spec.mjs --retries=0 --project=desktop > ../accent-all.log 2>&1
  grep -q "already in use" ../accent-all.log || break
  sleep 20
done
echo FINISHED >> ../accent-all.log
