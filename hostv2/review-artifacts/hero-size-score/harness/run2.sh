#!/bin/zsh
S=/private/tmp/claude-501/s/510490168880/scratchpad
export HS_SEL=$S/herosize-sel.json PWSLOTS=2 PWWORKERS=2
SH=$S/herosize-score-size/hostv2/review-artifacts/hero-size-score
mkdir -p $SH
run() { # worktree build spec outfile logname args...
  w=$1; b=$2; shift 2
  cd $S/herosize-score-$w/hostv2 && HS_BUILD=$b HS_OUT=$S/hs-extra.jsonl HS_SHOTS=$SH scripts/pwslot.sh npx playwright test "$@" --retries=0 > $S/hs-run2-$b-$LOGN.log 2>&1
  echo "done $b $LOGN" >> $S/hs-run2-progress.log
}
rm -f $S/hs-run2-progress.log $S/hs-extra.jsonl
LOGN=real; HS_OUT=$S/hs-real.jsonl run size size e2e/zzHeroSizeReal.spec.mjs --project=desktop
LOGN=shots; run live live e2e/zzHeroShots.spec.mjs --project=desktop
LOGN=shots; run size size e2e/zzHeroShots.spec.mjs --project=desktop
LOGN=shots; run both both e2e/zzHeroShots.spec.mjs --project=desktop -g "844x390"
