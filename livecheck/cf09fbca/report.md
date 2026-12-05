# v2026.12.05.13 (cf09fbca) — #495 long name clears the bar + Search in the small title — live check, hostv2

Live 2:42 PM EST; tag v2026.12.05.13 confirmed. Read-only, signed out, every non-GET aborted, 0 app sends. Light run (flows skipped).

| Check | Result |
|---|---|
| Build stamp | cf09fbc, "Version 2026.12.05.13 (cf09fbc)" |
| b495 (390 + 1194) | PASS 5/5 |
| What's New | new top entry "Long event names no longer push the question under the bottom bar" (Dec 5, 2:39 PM EST), 107 entries. (BAD line = placeholder expected title only.) |

b495:
- L1 @390, 3-line name, budget question: opens scrolled 176px; lowest answer "A different amount" bottom 608 ≤ bar top 722 (was 784 on .12); small title on, 44px; no line straddles it. Shot rest-long-390.jpg: one-line "E2E_TEST_ Game Night at Le…" title, every answer and "Plan with $300" clear.
- L2 @390: Search is inside [data-shell-ctitle][data-on] at 326–370 × 0–44, glyph only (transparent), nothing under it, centre hits it; tapping opens Search.
- L3 @390 signed out: Search y = 20 on Next step, Your plan, The Day, After (was 25/25/20/20 on .9–.12) — **closes the .9 nit**. Sign-in row 54px, whole, not cut, on Next step / Your plan.
- L4 @1194: 0 phone buttons; sidebar Search present.
- E: 0 page errors, 0 app sends.

Pre-fix record on .12: L1 784 > 722 at scrollTop 0 with no small title; L2 no small title; L3 25/25/20/20.

Regressions: none. PASS 6/6 (b495 5/5 + What's New).
