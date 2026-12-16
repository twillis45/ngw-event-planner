#!/bin/zsh
# Checkpoint a builder worktree to its OWN branch on origin. Never force, never preview/main, never stages artifacts/logs/node_modules/dist.
S=/private/tmp/claude-501/s/510490168880/scratchpad
d=$1; cd $S/$d || exit 1
br=$(git branch --show-current); case "$br" in neu-preview|main|"") echo "$d: SKIP branch=$br"; exit 0;; esac
git status --porcelain | grep -qE '^(UU|AA|DU|UD)' && { echo "$d: SKIP merge conflict in progress"; exit 0; }
[ -f .git ] && gd=$(git rev-parse --git-dir) || gd=.git
[ -e "$gd/MERGE_HEAD" ] && { echo "$d: SKIP merge in progress"; exit 0; }
git add -u -- . ':!hostv2/review-artifacts' ':!hostv2/review-shots' 2>/dev/null
git ls-files --others --exclude-standard | grep -vE '(^|/)(node_modules|dist[^/]*|test-results|kn-logs|review-artifacts|review-shots|playwright-report)(/|$)|\.(log|png|json\.bak)$|^accent-all' | grep -E '\.(mjs|js|jsx|css|md|py|json|sh)$' | xargs -I{} git add -- {} 2>/dev/null
if ! git diff --cached --quiet; then git commit -q -m "WIP checkpoint (orchestrator, not reviewed): in-progress state saved so it survives the session

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>" && echo "$d: committed $(git diff --stat HEAD~1 HEAD | tail -1)"; fi
git fetch -q origin
if git rev-parse -q --verify origin/$br >/dev/null && ! git merge-base --is-ancestor origin/$br HEAD; then echo "$d: NOT FAST-FORWARD, not pushed (remote has commits local lacks)"; exit 0; fi
out=$(git push -q origin HEAD:refs/heads/$br 2>&1 | tail -1); echo "$d: pushed $br $(git rev-parse --short HEAD) ${out}"
