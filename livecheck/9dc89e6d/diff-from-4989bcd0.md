# 9dc89e6d vs 4989bcd0 (#343 couples reach the kit's add box), live 23:31 EST 2026-11-28

## Regressions
None. 29/29 steps exit 0; run.cjs 0 FAIL. Every probe log identical to 4989bcd0 except print order in run.cjs and the
count of background writes the probe stopped in section-check (52–58, noise; 0 page errors).

## Expected change — #343 verified live, matches pre-merge (premerge/pr343-68b4f573) exactly
- couples-343 12/12, both apps, 390 + 1194: plan with 8 couples and an empty list shows "You said 8 couples. Type each
  pair on one line — “Denise & Ray” — …" at 14px; list already pairing → quiet; no pairing → quiet. No sideways scroll.
- Open from pre-merge: wording clash with "one name per line" just above (minor, unchanged).

## Unchanged known items
guests-e2e signed out: still "How many of your 1 are kids?", Send sheet has no "sent another way" (both in the to-build
list). Lock "Set it at 1 / Set it at 20".

## Also this window
- #347 per-guest link pre-merge 12/12 (re-run 39235f93, greeting fixed). Migration 036 applied in production (parent,
  owner ran it). Signed-in real send waits for #347 to deploy.
