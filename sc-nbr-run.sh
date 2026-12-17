#!/bin/zsh
cd /private/tmp/claude-501/s/510490168880/scratchpad/should-click/hostv2
OUT=$1; shift
for i in $(seq 1 40); do
  PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test "$@" --project=desktop --retries=0 --reporter=line > $OUT 2>&1
  grep -qE "[0-9]+ (passed|failed)" $OUT && break
  sleep 25
done
