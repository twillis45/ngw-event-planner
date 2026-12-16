#!/bin/zsh
# usage: merge-ship.sh <worktree-name> <origin-branch>
# Merge a branch onto current neu-preview, ONE clean build, ratchet gate, push. Stops on conflict, build failure or ANY guard failure.
set -u
FREE_GB=$(df -k /private/tmp | tail -1 | awk '{printf "%d", $4/1048576}'); [ "$FREE_GB" -lt 10 ] && { echo "STOP: DISK FLOOR ($FREE_GB GB free, need 10)"; exit 1; }
S=/private/tmp/claude-501/s/510490168880/scratchpad
W=$S/$1; B=$2
cd $S/verify-money && git fetch -q origin && git worktree remove --force $W 2>/dev/null
git worktree add -q --detach $W origin/neu-preview && cd $W || exit 1
git merge --no-edit origin/$B 2>&1 | grep -vE "create mode" | tail -3
if git status --short | grep -qE '^(UU|AA|DU|UD)'; then echo "STOP: CONFLICT"; git status --short | grep -E '^(UU|AA|DU|UD)'; exit 1; fi
echo "preview=$(git rev-parse --short origin/neu-preview) merged=$(git rev-parse --short HEAD)"; git diff --stat origin/neu-preview HEAD | tail -1
ln -s ../verify-money/node_modules node_modules 2>/dev/null; ln -s ../../verify-money/hostv2/node_modules hostv2/node_modules 2>/dev/null
cd hostv2
for i in $(seq 1 60); do L=$(uptime | sed 's/.*load averages*: //' | awk -F'[ ,]+' '{print $1}'); awk "BEGIN{exit !($L<8)}" && break; sleep 20; done; echo "load $L"
AUTH_BYPASS=false npm run e2e:build > $S/$1-build.log 2>&1; rc=$?; echo "build exit $rc"; [ $rc -ne 0 ] && { echo "STOP: BUILD FAILED"; exit 1; }
npx vitest run test/singleSourceRatchets.test.mjs test/theStatusWordsHaveOneSource.test.mjs > $S/$1-guard.log 2>&1; grc=$?; grep -E "Tests |FAIL" $S/$1-guard.log | head -4
[ $grc -ne 0 ] && { echo "STOP: GUARD FAILED (not pushed)"; exit 1; }
cd .. && git fetch -q origin && git merge-base --is-ancestor origin/neu-preview HEAD && echo ancestor-ok && git push origin HEAD:refs/heads/neu-preview 2>&1 | tail -1
