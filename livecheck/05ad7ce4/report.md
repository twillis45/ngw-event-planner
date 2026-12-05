# v2026.12.05.8 (05ad7ce4) — #492 per-item merge — live check, hostv2

Live 8:32 AM EST; tag v2026.12.05.8 confirmed. Read-only.

| Check | Result |
|---|---|
| Build stamp | 05ad7ce, "Version 2026.12.05.8 (05ad7ce)" |
| b492 two devices' checks merge (390 + 1194) | PASS 7/7 |
| What's New | new top entry "Two phones on one plan keep both people’s changes" (Dec 5, 8:30 AM EST), 104 entries. (BAD line = placeholder expected title only.) |
| Flows 390/1194/1440 vs baseline-new-v2026.12.05.1 | NO CHANGE, 30/30 same |

b492: mocked stateful account answered in the browser (nothing left; a conditional UPDATE lands only against the row's version). Device A checks one line first; this browser (B) taps "Check off all 5" on Drinks.
1. Premise: B's 5-check save refused (lte T1, lands=false); then a merged write at lte T2 landed with 6 checks.
2. Account has 6 checked incl. A's line; this device's copy matches.
3. Nothing asked: only toast "Drinks checked off — all 5. Undo"; no "changed somewhere else", no Keep mine, conflict hold empty.
E. 0 page errors; nothing written outside the browser.

Pre-fix record on .7: account kept only A; toast "This event changed somewhere else… saved on this device only"; hold set.

Also here: b468 pre-fix record (for .9 / #468) — no phone Search button, "Search your plan" field present, The Day has no title; iPad sidebar Search OK.

Regressions: none. Expected change: What's New entry for #492. PASS 9/9.
