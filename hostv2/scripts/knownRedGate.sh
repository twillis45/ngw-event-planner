#!/bin/sh
# THE KNOWN-RED MERGE-GATE STEP (12/17/2026). Run from hostv2/, after the build, before the push:
#   sh scripts/knownRedGate.sh [extra-report.json ...]
# Runs the whole vitest suite (about 2 minutes), then checks the result against test/knownRed.json:
#   - a failing test NOT on the list      -> exit 1 (a new red; the merge stops)
#   - a listed test that now passes       -> exit 1 (stale; delete it from the list and run --lower-baseline)
#   - the list longer than the baseline   -> exit 1
# and PRINTS every known red it ignored, so "already red" is visible rather than silent.
# Extra reports (a Playwright or jest JSON report from a run you chose to make) are checked the same way.
# This step covers vitest by itself: Playwright and jest are in the list but are checked only when a report is passed.
# Output: $KNOWN_RED_OUT (default: a temp dir) holds vitest.json.
set -u
OUT=${KNOWN_RED_OUT:-$(mktemp -d)}
mkdir -p "$OUT"
npx vitest run test --reporter=json --outputFile="$OUT/vitest.json" > "$OUT/vitest.log" 2>&1
[ -s "$OUT/vitest.json" ] || { echo "STOP: KNOWN-RED STEP: vitest wrote no report (see $OUT/vitest.log)"; exit 1; }
node scripts/checkKnownRed.mjs --show-ignored "$OUT/vitest.json" "$@"; rc=$?
[ $rc -ne 0 ] && { echo "STOP: KNOWN-RED STEP FAILED (not pushed)"; exit 1; }
echo "known-red step: ok"
