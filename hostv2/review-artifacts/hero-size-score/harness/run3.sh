#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
export PWSLOTS=2 PWWORKERS=2
C="theDesktopNextStep typeParity neuOpensAndAnswer nextStepIsTheQuestionAndAPanel theWrappedNextStep theNextStepKeepsItsWordBudget noHeroDeadEnds heroAsksSomething measureFoodParity theCalmTopInTheDepthLook noSmallCapitalsOnTheBoard theDepthLookIsAccessible theNavigationPackage"
rm -f $S/hs-run3-progress.log
for b in live size both; do
  X="$C"; [ $b != live ] && X="$X heroHeadlineFitsItsCard"; [ $b = both ] && X="$X heroTellsTheTruth"
  F=(); for n in ${=X}; do F+=("e2e/$n.spec.mjs"); done
  cd $S/herosize-score-$b/hostv2 && scripts/pwslot.sh npx playwright test $F --project=desktop --project=mobile --retries=0 --reporter=list > $S/hs-specs-$b.log 2>&1
  echo "done $b" >> $S/hs-run3-progress.log
done
cd $S/herosize-score-both/hostv2 && HS_SEL=$S/herosize-sel.json HS_OUT=$S/hs-extra2.jsonl HS_BUILD=both HS_SHOTS=$S/herosize-score-size/hostv2/review-artifacts/hero-size-score scripts/pwslot.sh npx playwright test e2e/zzHeroShots.spec.mjs --project=desktop --retries=0 -g "720x450|360x225" > $S/hs-run3-both-zoom.log 2>&1
echo "done zoom" >> $S/hs-run3-progress.log
