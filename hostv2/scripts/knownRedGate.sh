#!/bin/sh
# THE KNOWN-RED MERGE-GATE STEP (12/17/2026). Run from hostv2/, after the build, before the push:
#   sh scripts/knownRedGate.sh [extra-report.json ...]
# Runs the whole vitest suite (about 2 minutes), then checks the result against test/knownRed.json:
#   - a failing test NOT on the list      -> its FILE is rerun ALONE, serially; red alone -> exit 1 (a new red; the merge stops)
#                                            green alone -> printed as a WARNING (load/flake), never silent, never a stop
#   - a listed test that now passes       -> exit 1 (stale; delete it from the list and run --lower-baseline)
#   - the list longer than the baseline   -> exit 1
# and PRINTS every known red it ignored, so "already red" is visible rather than silent.
# Extra reports (a Playwright or jest JSON report from a run you chose to make) are checked the same way.
# This step covers vitest by itself: Playwright and jest are in the list but are checked only when a report is passed.
# KNOWN_RED_TARGET narrows the full run (default: test); it exists to red-proof this gate on a few fake files.
# Output: $KNOWN_RED_OUT (default: a temp dir) holds vitest.json.
set -u
OUT=${KNOWN_RED_OUT:-$(mktemp -d)}
mkdir -p "$OUT"
# PREFLIGHT FIRST (item 16): the mechanical rules, on what this branch adds to the preview. PREFLIGHT_BASE names another
# starting commit; PREFLIGHT_ALLOW names the list of approved exceptions. GitHub's shallow checkout has no preview to
# compare with, so it says it skipped; a checkout on a person's machine with no preview stops.
BASE=${PREFLIGHT_BASE:-$(git merge-base HEAD origin/neu-preview 2>/dev/null)}
if [ -z "$BASE" ]; then
  if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "preflight skipped: this checkout has no preview to compare with"
  else echo "STOP: PREFLIGHT FAILED: no origin/neu-preview to compare with (fetch it, or set PREFLIGHT_BASE)"; exit 1; fi
elif [ -z "${PREFLIGHT_BASE:-}" ] && [ "$BASE" = "$(git rev-parse HEAD)" ]; then
  echo "preflight skipped: nothing here over the preview"
else
  node ../scripts/preflight.mjs --base "$BASE" ${PREFLIGHT_ALLOW:+--allow "$PREFLIGHT_ALLOW"} || { echo "STOP: PREFLIGHT FAILED (not pushed)"; exit 1; }
fi
npx vitest run ${KNOWN_RED_TARGET:-test} --reporter=json --outputFile="$OUT/vitest.json" > "$OUT/vitest.log" 2>&1
[ -s "$OUT/vitest.json" ] || { echo "STOP: KNOWN-RED STEP: vitest wrote no report (see $OUT/vitest.log)"; exit 1; }
# The solo rerun gets a 60 s test timeout: it asks "is it wrong?", not "is it fast?", and other work on a shared machine can still slow it.
# Under load a test can pass its 5000 ms timeout only because other work ate the CPU. Rerun each file with a new red ALONE, one at a time.
ALONE=""; i=0
for f in $(node scripts/checkKnownRed.mjs --new-files "$OUT/vitest.json"); do
  i=$((i+1)); echo "known-red step: rerunning $f alone"
  npx vitest run "$f" --testTimeout=60000 --reporter=json --outputFile="$OUT/alone-$i.json" > "$OUT/alone-$i.log" 2>&1
  [ -s "$OUT/alone-$i.json" ] && ALONE="$ALONE --alone=$OUT/alone-$i.json"
done
# shellcheck disable=SC2086
node scripts/checkKnownRed.mjs --show-ignored $ALONE "$OUT/vitest.json" "$@"; rc=$?
[ $rc -ne 0 ] && { echo "STOP: KNOWN-RED STEP FAILED (not pushed)"; exit 1; }
echo "known-red step: ok"
