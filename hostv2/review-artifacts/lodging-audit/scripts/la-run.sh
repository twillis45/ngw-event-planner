#!/bin/zsh
# usage: la-run.sh <json-out> <spec> [env...]  -- retries while another agent's server holds 5233
export PATH=/Users/toddwillis/.local/node20/bin:$PATH
cd /private/tmp/claude-501/s/510490168880/scratchpad/lodging-audit/hostv2
OUT=$1; SPEC=$2
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  ../../pwlock.sh env PLAYWRIGHT_JSON_OUTPUT_NAME=$OUT npx playwright test $SPEC --project=desktop --workers=3 --retries=0 --reporter=json > $OUT.log 2>&1
  if grep -q "already used" $OUT.log || [ ! -s $OUT ]; then echo "attempt $i did not run: $(head -c 200 $OUT.log)"; sleep 45; else echo ran; break; fi
done
