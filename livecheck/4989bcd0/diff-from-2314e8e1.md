# 4989bcd0 vs 2314e8e1 (#342 shared kit Sheet), live 22:01 EST 2026-11-28

## Regressions
None. run.cjs 0 failing steps. Every probe identical to 2314e8e1 except the two below (expected).

## Expected change — #342 verified live, matches the pre-merge run on pull/342/merge exactly
- kit-keys: More and Add now take focus, keep Tab inside (0 escapes), and return focus to the opener (was page body).
- section-check on Guests: focus in 6/6, Tab stays 6/6, both apps, 390 and 1194; Escape keeps Guests 5/6 hostv2
  (6th = "Who sits where", probe noise), 6/6 hostv4. 0 page errors.
- sheets-esc failing rows 22 → 13: hostv4 Escape now closes only the sheet on all 5 sheets; left = hostv4 Back (shell,
  paused — expected) and the probe's guest-at-1194 limit.

Pre-merge predicted live: first full confirmation of the premerge.sh approach.
