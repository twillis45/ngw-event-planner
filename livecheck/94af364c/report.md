# 94af364c · v2026.12.08.6 (#530 glyphs W0/W1 + #539 What's new) — 4:38 PM EST 12/8
Signed out, read-only, 0 sends. All PASS, no regressions.
- Stamp 94af364c, tag v2026.12.08.6. What's new header "Version 2026.12.08.6 (94af364)"; newest entry "The calendar shows done and late with a mark, not only a color" (no clipping at 390 or 1194).
- Expected change (#530), vs 847d5e37 b514 shots: done rows now show a ✓ ring instead of a solid green dot, the "Done" label carries a ✓, and the "2 done" fold uses a ^ chevron instead of ▾.
- Regressions PASS: b481, b505-oldbar, b509, b512, b515, b517, b518, b519, b526, b527; b514 errs 0, sends 0.
- Note: the wait script timed out, but the stamp had already changed; I re-curled before running anything.
- Not covered: the calendar's late marks on a late date (script only seeds the done case).
