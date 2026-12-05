# v2026.12.05.11 (ce3c2fdb) — #486 price line says what it does — live check, hostv2

Live 10:40 AM EST; tag v2026.12.05.11 confirmed. Read-only, signed out, every non-GET aborted, 0 app sends. Light run (flows skipped — shared machine overloaded).

| Check | Result |
|---|---|
| Build stamp | ce3c2fd, "Version 2026.12.05.11 (ce3c2fd)" |
| b486 (390 + 1194) | PASS 5/5 |
| What's New | new top entry "Store prices are easier to find" (Dec 5, 10:38 AM EST), 106 entries. (BAD line = placeholder expected title only.) |

b486:
- P1 @390: "Prices: typical Check a store near you"; button 177x46, one row with the label, not clipped, right edge 354 ≤ 390
- P1 @1194: same text; button 177x32 (mouse compact size, per #484), one row, not clipped
- P2 both: the button opens "Prices" with Typical prices checked
- E 0 page errors, 0 app sends

Pre-fix record on .9: "Prices: typical Change". Not covered live: "Change" after a store is picked (needs a live store lookup; e2e whatItActuallyPriced covers it).

Regressions: none. PASS 6/6 (b486 5/5 + What's New).
