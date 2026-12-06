# v2026.12.06.3 (c12f8636, #507): live check, 5:20 AM EST build, checked 5:23 AM EST

**Stamp:** hostv2 `ngw-build` reads c12f8636 (2026-12-06T10:20:45Z). Tag v2026.12.06.3 points at c12f8636.

## Regressions
None.

## Expected change: #507, a helper message says each thing once (owner note D9)
Baseline: livecheck/57021e1c/b507-before. Fixture helper is "Sam Example"; names are masked as `<helper>`.

| Measure | Before (57021e1c) | After (c12f8636) |
|---|---|---|
| Event name count | 2 | **1** |
| "(copy)" count | 2 | **1** |
| Date count | 1 | 1 |
| Parentheses | 3/3 | 1/1 |
| Doubled ") (" | yes | **no** |
| Line 2 | Hi <helper> — quick check-in for E2E_TEST_ Mom's 80th (copy) (Thursday, December 17). | Hi <helper> — checking in before Thursday, December 17. |
| Sends / errors | 0 / 0 | 0 / 0 |

Result: PASS 2/2 (390 and 1194, dark). Screenshots: b507-after/D9-dark-390.png and D9-dark-1194.png.

## Old-layout bottom bar (b505-oldbar), watch item
PASS 10/10. At 768x1024 the fold sits 29px (dark) and 31px (light) past the bar, against a limit of 32. Unchanged from before.
Sends 0. The 12 aborted Sentry POSTs are listed but not counted.

## What's New
Top entry: "Helper messages say each thing once", Dec 6, 2026 · 5:20 AM EST, on Version 2026.12.06.3 (c12f863), at 390 and 1194. The script's BAD line is its placeholder title; the entry itself is correct.

**Totals: PASS 14, FAIL 0** (b507 2, oldbar 10, What's New 2).
