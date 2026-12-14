#!/bin/zsh
# usage: runmine4.sh <worktree> <label> <tag> spec...
S=/private/tmp/claude-501/s/510490168880/scratchpad
W=$1; L=$2; T=$3; shift 3
cd $S/$W/hostv2
LABEL=$L OUTDIR=$S/mine-out PLAYWRIGHT_JSON_OUTPUT_NAME=$S/out/mine-$L$T.json $S/pwlock.sh npx playwright test -c playwright.mine.config.mjs "$@" --workers=3 --retries=0 --reporter=json > $S/out/mine-$L$T.log 2>&1
