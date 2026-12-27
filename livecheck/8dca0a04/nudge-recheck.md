# Nudge-card re-check on v2026.12.26.3 (8dca0a04) — 8:35 AM EST 12/27
Repro: livecheck/nudge-cta.cjs (made-up E2E_TEST_ Thanksgiving plan, 7 @example.com guests invited, 4 unanswered, reply-by today; signed out, read-only, 0 sends). Shots: nudge-cta/.
- STILL BROKEN at 1194, 1366, 834 and 390 wide. The lead card reads "Nudge the 4 who haven't replied." / "4 haven't replied — replies due today", but its only controls are the guest-count stepper (− 10 +, chips 6/12/24). There is no nudge button.
- Same shape as the owner report (iPad, 12/6/2026 10:08 AM EST) and as the earlier run in livecheck/cfdea387/nudge-cta.
- Caveat: my repro is signed out ("Not saved yet"); the owner's report was signed in. I have not confirmed it signed in.
- No fix or PR exists that I know of. I do not edit app code.

## Re-run with the depth look (?neu=1) — 8:42 AM EST 12/27
The first run above was the OLD UI (no flag). Re-run: QS='&neu=1' node livecheck/nudge-cta.cjs (script now takes QS and taps "Open the plan"). Shots: nudge-cta-neu/.
- STILL BROKEN in the new UI too, at 1194, 1366, 834 and 390 wide. Same card: headline "Nudge the 4 who haven't replied.", body "4 haven't replied — replies due today / 3 of 7 invited have answered", controls are only the guest-count stepper (− 10 +) and chips 6/12/24. No nudge button. Sent writes: 0.
- Seen in passing at 1194 (flag on): the round pencil (rename) key beside the plan name touches the "Thanksgiving Hosting" line under it. Minor; not investigated.
- Same signed-out caveat.
