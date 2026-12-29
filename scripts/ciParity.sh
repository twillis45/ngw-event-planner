#!/bin/sh
# CI PARITY (12/23/2026): "would CI's pre-shard jobs pass on THIS commit?", answered locally, in CI's conditions.
#   sh scripts/ciParity.sh [--only=gate,cra,jest,tz,build]     (no other args; default: gate,cra,jest,build)
# Three faults reached CI on 12/23 that local runs missed: a test needing HEAD~1 (CI checks out ONE commit, no tags),
# a CRA lint/warning-baseline failure (cra-build), and one new failing jest suite. All three are conditions of the
# ENVIRONMENT, not of your working tree, so this runs the commit, not the tree: a fresh `git clone --depth 1` of HEAD
# (refuses a dirty tree), node_modules symlinked from here, then the `run:` lines of the CI jobs, read FROM
# .github/workflows/checks.yml IN THE CLONE, so there is no second list to drift. What can still slip is a NEW step or job the
# rules below do not run: --plan prints every one (group skip / job), and hostv2/test/ciParityRunsWhatCiRuns.test.mjs fails until it is named.
#   gate  = job fast (minus `npm ci`, the id: steps plan/stamp/flag, and any step with its own env: (printed as a skip row)) | jest = job jest's plain run
#   tz    = job jest's TZ=... runs (slow; opt-in) | cra = job cra-build | build = job hostv2-build
# NOT run (printed as `job` rows by --plan): every other job: Playwright (e2e, e2e-shard, webkit-critical), backend, rls-postgres. Not `verify:push` (main/release, seam step differs).
# NOT COVERED, and not printed: the steps of the jobs it does not read; job-level env/defaults/matrix/container; a changed node-version or
# fetch-depth (checkout and setup-node are accepted unseen); a step-level if: or shell:. Any of these can make CI differ from this run.
# CI_PARITY_LOGS=<dir> keeps each row's full log. Exit 0 = every selected row passed; 1 = a row failed; 2 = refused.
set -u
ONLY=gate,cra,jest,build
USAGE="usage: sh scripts/ciParity.sh [--only=gate,cra,jest,tz,build] | --plan"
for a in "$@"; do case $a in --only=*) ONLY=${a#--only=} ;; --plan) PLAN=1 ;; *) echo "$USAGE"; exit 2 ;; esac; done
for n in $(echo "$ONLY" | tr ',' ' '); do case $n in gate|cra|jest|tz|build) ;; *) echo "unknown row '$n'. $USAGE"; exit 2 ;; esac; done
[ -n "$ONLY" ] || { echo "$USAGE"; exit 2; }
# The plan: group <TAB> working-directory <TAB> command, read from checks.yml. Steps it will NOT run print as group "skip", jobs it does not read as group "job".
plan() { node -e '
const y = require("js-yaml").load(require("fs").readFileSync(".github/workflows/checks.yml", "utf8")).jobs;
const GROUP = { fast: "gate", jest: "jest", "cra-build": "cra", "hostv2-build": "build" };
for (const job of Object.keys(y)) if (!GROUP[job]) console.log(["job", "-", job].join("\t"));   // never invisible: Playwright, backend, rls...
for (const [job, g] of Object.entries(GROUP)) for (const s of y[job].steps) {
  if (!s.run) { if (!/^actions\/(checkout|setup-node)@/.test(s.uses)) console.log(["skip", "-", "uses: " + s.uses].join("\t")); continue; }   // a new uses: step is printed
  const r = String(s.run).trim().replace(/\s*\n\s*/g, " ; ");   // the WHOLE command, so `npm ci` + a new gate cannot hide behind a skip
  const skip = /\bnpm ci\b/.test(r) || r.includes(" ; ") || s.id || s.env;   // anything with npm ci (it would wipe the real node_modules through the symlink), multi-line verdicts, id: steps (plan/stamp/flag), a step with its own env: (loud, not guessed)
  console.log([skip ? "skip" : /^TZ=/.test(r) ? "tz" : g, s["working-directory"] || ".", (s.env && !s.id ? "env: " : "") + r].join("\t"));
}'; }
SRC=$(git rev-parse --show-toplevel) || exit 2
cd "$SRC" || exit 2
[ -z "${PLAN:-}" ] || { plan; exit; }   # --plan: print what would run (the guard test reads this)
[ -z "$(git status --porcelain)" ] || { echo "REFUSED: dirty tree. CI sees the commit, not your files; commit (or stash) first."; exit 2; }
TREE=$(git rev-parse 'HEAD^{tree}'); HEADSHA=$(git rev-parse HEAD)
TMP=$(mktemp -d)
trap '[ -n "${CI_PARITY_LOGS:-}" ] && mkdir -p "$CI_PARITY_LOGS" && cp "$TMP"/log-* "$CI_PARITY_LOGS"/ 2>/dev/null; rm -rf "$TMP"' EXIT INT TERM HUP
# actions/checkout@v4 defaults: one commit deep, no tags.
git -c advice.detachedHead=false clone -q --no-local --no-tags --depth 1 "file://$SRC" "$TMP/c" || exit 2
C=$TMP/c
[ "$(git -C "$C" rev-parse HEAD)" = "$HEADSHA" ] || { echo "REFUSED: clone is not at HEAD"; exit 2; }
ln -s "$SRC/node_modules" "$C/node_modules"; ln -s "$SRC/hostv2/node_modules" "$C/hostv2/node_modules"
echo "ci-parity: commit $HEADSHA  tree $TREE  (depth $(git -C "$C" rev-list --count HEAD), tags $(git -C "$C" tag | wc -l | tr -d ' '))"
(cd "$C" && plan) > "$TMP/plan" || { echo "REFUSED: could not read checks.yml"; exit 2; }
unset WHATS_NEW_PLACEHOLDER_OK; export CI=true GITHUB_ACTIONS=true   # CI sets CI=true on every step; the placeholder is PR-only, a push to main/preview has it unset
N=0; FAIL=0
while IFS='	' read -r G D CMD; do
  case ",$ONLY," in *",$G,"*) ;; *) continue ;; esac
  N=$((N+1)); T0=$(date +%s)
  (cd "$C/$D" && sh -c "$CMD") < /dev/null > "$TMP/log-$N-$G.txt" 2>&1; RC=$?
  S=$(( $(date +%s) - T0 ))
  [ $RC -eq 0 ] && R=pass || { R=FAIL; FAIL=1; echo "--- $G: $CMD (exit $RC), last 25 lines:"; tail -25 "$TMP/log-$N-$G.txt"
    # jest can be red on the base itself (CI's jest step is a bare run): name the suites so a NEW one can be told from the old ones
    grep -h '^FAIL ' "$TMP/log-$N-$G.txt" | sed 's/^FAIL //; s/ (.*//' | sort -u > "$TMP/failing-$N-$G.txt"
    [ ! -s "$TMP/failing-$N-$G.txt" ] || { echo "failing suites ($(wc -l < "$TMP/failing-$N-$G.txt")):"; cat "$TMP/failing-$N-$G.txt"
      echo "BASELINE: not stored. Check out the base commit, run \`sh scripts/ciParity.sh --only=jest\` there, and compare these names; any name only here is yours."; }; }
  printf '%s\t%s\t%s\t%ss\t%s\n' "$G" "$R" "$D" "$S" "$CMD" >> "$TMP/rows"
done < "$TMP/plan"
[ "$N" -gt 0 ] || { echo "REFUSED: --only=$ONLY selected no rows"; exit 2; }
echo; echo "job    result  dir      secs  command"
awk -F'\t' '{printf "%-6s %-7s %-8s %-5s %s\n",$1,$2,$3,$4,$5}' "$TMP/rows"
echo "tree $TREE"
[ $FAIL -eq 0 ] && echo "ci-parity: PASS" || echo "ci-parity: FAIL"
exit $FAIL
