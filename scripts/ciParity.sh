#!/bin/sh
# CI PARITY (12/23/2026): "would CI's pre-shard jobs pass on THIS commit?", answered locally, in CI's conditions.
#   sh scripts/ciParity.sh [--only=gate,cra,jest,tz,build]     (no other args; default: gate,cra,jest,build)
# Three faults reached CI on 12/23 that local runs missed: a test needing HEAD~1 (CI checks out ONE commit, no tags),
# a CRA lint/warning-baseline failure (cra-build), and one new failing jest suite. All three are conditions of the
# ENVIRONMENT, not of your working tree, so this runs the commit, not the tree: a fresh `git clone --depth 1` of HEAD
# (refuses a dirty tree), node_modules symlinked from here, then the `run:` lines of the CI jobs, read FROM
# .github/workflows/checks.yml IN THE CLONE (one source: it cannot drift; test/ciParityMatchesChecks pins the mapping).
#   gate  = job fast (minus npm ci and the steps that need GitHub: plan/stamp/flag) | jest = job jest's plain run
#   tz    = job jest's TZ=... runs (slow; opt-in) | cra = job cra-build | build = job hostv2-build
# NOT run: Playwright (e2e-shard, webkit-critical), backend, rls-postgres. Not `verify:push` (main/release, seam step differs).
# CI_PARITY_LOGS=<dir> keeps each row's full log. Exit 0 = every selected row passed; 1 = a row failed; 2 = refused.
set -u
ONLY=gate,cra,jest,build
for a in "$@"; do case $a in --only=*) ONLY=${a#--only=} ;; --plan) PLAN=1 ;; *) echo "usage: sh scripts/ciParity.sh [--only=gate,cra,jest,tz,build]"; exit 2 ;; esac; done
# The plan: group <TAB> working-directory <TAB> command, read from checks.yml. Steps it will NOT run print as group "skip".
plan() { node -e '
const y = require("js-yaml").load(require("fs").readFileSync(".github/workflows/checks.yml", "utf8")).jobs;
const GROUP = { fast: "gate", jest: "jest", "cra-build": "cra", "hostv2-build": "build" };
for (const [job, g] of Object.entries(GROUP)) for (const s of y[job].steps) {
  const r = s.run && String(s.run).trim();
  if (!r) continue;
  const skip = r === "npm ci" || r.includes("\n") || s.id;   // install, multi-line verdicts, and the id: steps (plan/stamp/flag: shard planning and GitHub, no verdict of their own)
  console.log([skip ? "skip" : /^TZ=/.test(r) ? "tz" : g, s["working-directory"] || ".", r.split("\n")[0]].join("\t"));
}'; }
SRC=$(git rev-parse --show-toplevel) || exit 2
cd "$SRC" || exit 2
[ -z "${PLAN:-}" ] || { plan; exit; }   # --plan: print what would run (the guard test reads this)
[ -z "$(git status --porcelain)" ] || { echo "REFUSED: dirty tree. CI sees the commit, not your files; commit (or stash) first."; exit 2; }
TREE=$(git rev-parse 'HEAD^{tree}'); HEADSHA=$(git rev-parse HEAD)
TMP=$(mktemp -d)
trap '[ -n "${CI_PARITY_LOGS:-}" ] && mkdir -p "$CI_PARITY_LOGS" && cp "$TMP"/log-* "$CI_PARITY_LOGS"/ 2>/dev/null; rm -rf "$TMP"' EXIT INT TERM
# actions/checkout@v4 defaults: one commit deep, no tags.
git -c advice.detachedHead=false clone -q --no-local --no-tags --depth 1 "file://$SRC" "$TMP/c" || exit 2
C=$TMP/c
[ "$(git -C "$C" rev-parse HEAD)" = "$HEADSHA" ] || { echo "REFUSED: clone is not at HEAD"; exit 2; }
ln -s "$SRC/node_modules" "$C/node_modules"; ln -s "$SRC/hostv2/node_modules" "$C/hostv2/node_modules"
echo "ci-parity: commit $HEADSHA  tree $TREE  (depth $(git -C "$C" rev-list --count HEAD), tags $(git -C "$C" tag | wc -l | tr -d ' '))"
(cd "$C" && plan) > "$TMP/plan" || { echo "REFUSED: could not read checks.yml"; exit 2; }
unset WHATS_NEW_PLACEHOLDER_OK; export CI=true   # CI sets CI=true on every step; the placeholder is PR-only, a push to main/preview has it unset
N=0; FAIL=0
while IFS='	' read -r G D CMD; do
  case ",$ONLY," in *",$G,"*) ;; *) continue ;; esac
  N=$((N+1)); T0=$(date +%s)
  (cd "$C/$D" && sh -c "$CMD") < /dev/null > "$TMP/log-$N-$G.txt" 2>&1; RC=$?
  S=$(( $(date +%s) - T0 ))
  [ $RC -eq 0 ] && R=pass || { R=FAIL; FAIL=1; echo "--- $G: $CMD (exit $RC), last 25 lines:"; tail -25 "$TMP/log-$N-$G.txt"
    # jest is red on the base itself (29 suites at 99fb6b360, as in CI): name the suites so a NEW one can be told from the old ones
    grep -h '^FAIL ' "$TMP/log-$N-$G.txt" | sed 's/^FAIL //; s/ (.*//' | sort -u > "$TMP/failing-$N-$G.txt"
    [ ! -s "$TMP/failing-$N-$G.txt" ] || { echo "failing suites ($(wc -l < "$TMP/failing-$N-$G.txt")):"; cat "$TMP/failing-$N-$G.txt"; }; }
  printf '%s\t%s\t%s\t%ss\t%s\n' "$G" "$R" "$D" "$S" "$CMD" >> "$TMP/rows"
done < "$TMP/plan"
[ "$N" -gt 0 ] || { echo "REFUSED: --only=$ONLY selected no rows"; exit 2; }
echo; echo "job    result  dir      secs  command"
awk -F'\t' '{printf "%-6s %-7s %-8s %-5s %s\n",$1,$2,$3,$4,$5}' "$TMP/rows"
echo "tree $TREE"
[ $FAIL -eq 0 ] && echo "ci-parity: PASS" || echo "ci-parity: FAIL"
exit $FAIL
