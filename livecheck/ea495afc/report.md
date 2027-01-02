# ea495afc · v2027.01.02.1 (#639 keep every diet and allergy a host records) — 7:33 AM EST 1/2
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp ea495afc, tag v2027.01.02.1. Six files changed since 87fdd6bb: playbooks/index.js, babyShower.js, and four tests (front-end lib only, plus tests).
- Regressions PASS: b481, b505-oldbar, b509, b512 (dietary), b514 (errs 0, sends 0), b515, b517, b518, b519, b526, b527 (via b527-clock.cjs).
- Flag OFF unchanged; flag ON: calm cover, hold fills 0.50 and cancels with 0 writes, "Plan parts 4 of 7", one late light, no sideways scroll.
- What's new: 140 entries, no clipping, newest still "Drinks are counted once". The note for this fix ("every diet and allergy is kept", #640) is on main (6475a99a) but not live yet.
- Not checked: the fix itself (entering a second diet note and seeing the first kept: two saves in a plan, which are writes).
- STILL OPEN: receipt-photo entry says "through v2026.12.09.13" (no such release; shipped in v2026.12.12.1); nudge card has no nudge button (livecheck/8dca0a04/nudge-recheck.md).
