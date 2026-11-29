#!/usr/bin/env bash
# Pre-merge live check: build a branch/PR/commit exactly like the Pages deploy (hostv2 + hostv4), serve it locally at the
# same paths as production, and run the live-check probes against it. Read-only: probes abort every write, sign nothing in.
#   livecheck/premerge.sh <ref> [probe-set]
#     <ref>        branch name, pull/<N>/head, or a commit sha
#     [probe-set]  full (default) | quick | import | sheets | lock | default338 | perguest | couples | rulings | pane | friends | e2e | section:<regex>[,<regex>...]
# Results: livecheck/premerge/<label>/  (label = PR number or short sha)
set -euo pipefail
REPO=$(git -C "$(dirname "$0")/.." rev-parse --show-toplevel)
WT=${PREMERGE_WT:-/tmp/claude-0/-home-user-ngw-event-planner/9b16df4a-0e09-5877-b2be-59563b3f6747/scratchpad/prwt}
SERVE=${WT}-serve; PORT=${PREMERGE_PORT:-4319}
REF=${1:?ref required}; SET=${2:-full}
[ -d "$WT/.git" ] || [ -f "$WT/.git" ] || git -C "$REPO" worktree add -f --detach "$WT" origin/main -q
cd "$WT"; git fetch -q origin "$REF"; git checkout -q --detach FETCH_HEAD
SHA=$(git rev-parse --short=8 HEAD); LABEL=$(echo "$REF" | sed -E 's#pull/([0-9]+)/head#pr\1#; s#[^A-Za-z0-9._-]#_#g')-$SHA
OUT=$REPO/livecheck/premerge/$LABEL; mkdir -p "$OUT"; echo "ref $REF -> $SHA ; results in livecheck/premerge/$LABEL"
# Dependencies: reinstall only when a lockfile changed since the last install.
for d in . hostv2 hostv4; do h=$(sha1sum "$d/package-lock.json" | cut -c1-12); if [ "$(cat "$d/.premerge-lock" 2>/dev/null)" != "$h" ]; then (cd "$d" && npm ci --no-audit --no-fund --loglevel=error --ignore-scripts >/dev/null) && echo "$h" > "$d/.premerge-lock"; echo "installed $d"; fi; done
# Build like the deploy (signed-out profile: public API for reads, no auth keys).
export REACT_APP_API_BASE_URL=${REACT_APP_API_BASE_URL:-https://ngw-events-api.onrender.com}
(cd hostv2 && npx vite build --logLevel error) > "$OUT/_build-v2.log" 2>&1 || { echo "hostv2 BUILD FAILED"; tail -5 "$OUT/_build-v2.log"; exit 1; }
(cd hostv4 && npx vite build --logLevel error) > "$OUT/_build-v4.log" 2>&1 || { echo "hostv4 BUILD FAILED"; tail -5 "$OUT/_build-v4.log"; exit 1; }
rm -rf "$SERVE"; mkdir -p "$SERVE/ngw-event-planner"; cp -r hostv2/dist "$SERVE/ngw-event-planner/hostv2"; cp -r hostv4/dist "$SERVE/ngw-event-planner/hostv4"
[ -d public ] && cp -rn public/* "$SERVE/ngw-event-planner/" 2>/dev/null || true
(cd "$SERVE" && exec python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -sf "http://127.0.0.1:$PORT/ngw-event-planner/hostv2/" >/dev/null && break; sleep 0.5; done
export BASE="http://127.0.0.1:$PORT/ngw-event-planner/"
cd "$REPO"; run() { local n=$1; shift; echo "== $n"; "$@" > "$OUT/_$n.log" 2>&1 || echo "   ($n exited $?)"; tail -2 "$OUT/_$n.log" | cut -c1-200; }
case "$SET" in
  quick) run v2kit node livecheck/v2kit-f3b6.cjs "$OUT/v2kit"; run esc node livecheck/sheets-esc-0068.cjs "$OUT/sheets-esc"; run floors node livecheck/kit-floors-0068.cjs "$OUT/kit-floors";;
  pane) for sh in hostv2 hostv4; do run "pane-$sh" env SHELL_APP=$sh node livecheck/pane-346.cjs "$OUT/pane-$sh"; done; run if node livecheck/import-flow-0068.cjs "$OUT/import-flow"; run gs node livecheck/guest-sheet-fe7b.cjs "$OUT/guest-sheet";;
  friends) run friends node livecheck/friends-345.cjs "$OUT/friends"; run e2e node livecheck/guests-e2e.cjs "$OUT/guests-e2e"; run e2e4 env SHELL_APP=hostv4 node livecheck/guests-e2e.cjs "$OUT/guests-e2e-v4"; run keys node livecheck/kit-keys-0068.cjs "$OUT/kit-keys"; run esc node livecheck/sheets-esc-0068.cjs "$OUT/sheets-esc";;
  rulings) for sh in hostv2 hostv4; do run "rulings-$sh" env SHELL_APP=$sh node livecheck/rulings-344.cjs "$OUT/rulings-$sh"; run "couples-$sh" env SHELL_APP=$sh node livecheck/couples-343.cjs "$OUT/couples-$sh"; run "lock-$sh" env SHELL_APP=$sh node livecheck/lock-341.cjs "$OUT/lock-$sh"; done
    run e2e node livecheck/guests-e2e.cjs "$OUT/guests-e2e"; run swipe node livecheck/hostv4-swipe.cjs "$OUT/hostv4-swipe"; run tags node livecheck/list-tags-d41e.cjs "$OUT/list-tags";;
  default338) run v2kit node livecheck/v2kit-f3b6.cjs "$OUT/v2kit"; run wn node livecheck/whatsnew-338.cjs "$OUT/whatsnew"; run gk node livecheck/guests-kit-44ae.cjs "$OUT/guests-kit"; run keys node livecheck/kit-keys-0068.cjs "$OUT/kit-keys"; run floors node livecheck/kit-floors-0068.cjs "$OUT/kit-floors"; run esc node livecheck/sheets-esc-0068.cjs "$OUT/sheets-esc"
    for sh in hostv2 hostv4; do run "sc-$sh" env SECTION=Guests SHELL_APP=$sh SIZES=390,1194 MAXOPEN=6 node livecheck/section-check.cjs "$OUT/sc-$sh"; run "wf-$sh" env SECTION=Guests SHELL_APP=$sh node livecheck/workflow-check.cjs "$OUT/wf-$sh"; run "rulings-$sh" env SHELL_APP=$sh node livecheck/rulings-344.cjs "$OUT/rulings-$sh"; done
    run e2e node livecheck/guests-e2e.cjs "$OUT/guests-e2e"; run gs node livecheck/guest-sheet-fe7b.cjs "$OUT/guest-sheet"; run imp node livecheck/import-esc-1d8a.cjs "$OUT/import-esc";;
  e2e) run e2e node livecheck/guests-e2e.cjs "$OUT/guests-e2e"; run e2e4 env SHELL_APP=hostv4 node livecheck/guests-e2e.cjs "$OUT/guests-e2e-v4"; run signedout node livecheck/signedout-kit-f3b6.cjs "$OUT/signedout"; run gk node livecheck/guests-kit-44ae.cjs "$OUT/guests-kit"; run replies node livecheck/replies-3d03.cjs "$OUT/replies";;
  perguest) run pg node livecheck/perguest-347.cjs "$OUT/perguest"; run fr node livecheck/friends-345.cjs "$OUT/friends"; run inv2 node livecheck/invite-332.cjs "$OUT/invite-v2";;
  couples) for sh in hostv2 hostv4; do run "couples-$sh" env SHELL_APP=$sh node livecheck/couples-343.cjs "$OUT/couples-$sh"; done; run keys node livecheck/kit-keys-0068.cjs "$OUT/kit-keys"; run tags node livecheck/list-tags-d41e.cjs "$OUT/list-tags";;
  lock) for sh in hostv2 hostv4; do run "lock-$sh" env SHELL_APP=$sh node livecheck/lock-341.cjs "$OUT/lock-$sh"; done; run v2kit node livecheck/v2kit-f3b6.cjs "$OUT/v2kit"; run l2 node livecheck/list2-27e9.cjs "$OUT/list2";;
  import) run if node livecheck/import-flow-0068.cjs "$OUT/import-flow"; run imp node livecheck/import-esc-1d8a.cjs "$OUT/import-esc"; run tags node livecheck/list-tags-d41e.cjs "$OUT/list-tags";;
  sheets) run esc node livecheck/sheets-esc-0068.cjs "$OUT/sheets-esc"; run keys node livecheck/kit-keys-0068.cjs "$OUT/kit-keys"; run floors node livecheck/kit-floors-0068.cjs "$OUT/kit-floors"
    for sh in hostv2 hostv4; do run "sc-$sh" env SECTION=Guests SHELL_APP=$sh EXTRA_QS='&guests=kit' SIZES=390,1194 MAXOPEN=6 node livecheck/section-check.cjs "$OUT/sc-$sh"; done
    run v2kit node livecheck/v2kit-f3b6.cjs "$OUT/v2kit"; run imp node livecheck/import-esc-1d8a.cjs "$OUT/import-esc"; run gs node livecheck/guest-sheet-fe7b.cjs "$OUT/guest-sheet";;
  section:*) IFS=',' read -ra S <<< "${SET#section:}"; for s in "${S[@]}"; do for sh in hostv2 hostv4; do run "sc-$sh-${s//[^A-Za-z]/}" env SECTION="$s" SHELL_APP=$sh node livecheck/section-check.cjs "$OUT/sc-$sh-${s//[^A-Za-z]/}"; run "wf-$sh-${s//[^A-Za-z]/}" env SECTION="$s" SHELL_APP=$sh node livecheck/workflow-check.cjs "$OUT/wf-$sh-${s//[^A-Za-z]/}"; done; done
    run e2e node livecheck/guests-e2e.cjs "$OUT/guests-e2e";;
  full)
    run run node livecheck/run.cjs; run hostv4 node livecheck/hostv4.cjs "$OUT/hostv4"; run gk node livecheck/guests-kit-44ae.cjs "$OUT/guests-kit"; run gs node livecheck/guest-sheet-fe7b.cjs "$OUT/guest-sheet"
    run ge node livecheck/hostv4-guests-e.cjs "$OUT/hostv4-guests-e"; run swipe node livecheck/hostv4-swipe.cjs "$OUT/hostv4-swipe"; run batch node livecheck/hostv4-batch-278.cjs "$OUT/hostv4-batch"; run reach node livecheck/hostv4-reach-289.cjs "$OUT/reach"
    run tags node livecheck/list-tags-d41e.cjs "$OUT/list-tags"; run replies node livecheck/replies-3d03.cjs "$OUT/replies"; run v2kit node livecheck/v2kit-f3b6.cjs "$OUT/v2kit"; run signedout node livecheck/signedout-kit-f3b6.cjs "$OUT/signedout"
    run imp node livecheck/import-esc-1d8a.cjs "$OUT/import-esc"; run header node livecheck/header-44ae.cjs "$OUT/header"; run l2 node livecheck/list2-27e9.cjs "$OUT/list2"; run if node livecheck/import-flow-0068.cjs "$OUT/import-flow"
    run esc node livecheck/sheets-esc-0068.cjs "$OUT/sheets-esc"; run floors node livecheck/kit-floors-0068.cjs "$OUT/kit-floors"; run keys node livecheck/kit-keys-0068.cjs "$OUT/kit-keys"; run inv2 node livecheck/invite-332.cjs "$OUT/invite-v2"; run inv4 env SHELL_APP=hostv4 node livecheck/invite-332.cjs "$OUT/invite-v4";;
esac
# run.cjs writes livecheck/<7-char sha>; fold it into the premerge folder.
[ -d "livecheck/${SHA:0:7}" ] && { cp -r "livecheck/${SHA:0:7}"/* "$OUT/" 2>/dev/null; rm -rf "livecheck/${SHA:0:7}"; }
echo "done: livecheck/premerge/$LABEL"
