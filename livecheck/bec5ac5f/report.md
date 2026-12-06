# v2026.12.06.8 (bec5ac5f, #511): live check, built 11:03 AM EST, checked 11:06 AM EST

**Stamp:** hostv2 `ngw-build` reads bec5ac5f (2026-12-06T16:03:34Z). Tag v2026.12.06.8 points at bec5ac5f.

## Regressions
None.

## Expected change: #511, a guest's yes says each thing once. PASS 7/7 (before: 5 BAD)
Baseline: livecheck/cfdea387/b511-before. Fake invite "E2E_TEST_ Supper" (goingCount 1), answered inside the test browser. The reply POST is answered inside the test browser too, so it never reached the server.
| Check | Before (cfdea387) | After (bec5ac5f) |
|---|---|---|
| Y1 event name on the card after yes (390 / 1032) | 2 / 2 | **1 / 1** |
| Y2 "have said yes" line (390 / 1032) | 1 / 1 | **0 / 0**; "You + 1 other going" is still there |
| Y3 countdown font size, before → after reply, at 390 | 117 → **11px** | 117 → **117px** |
| Y3 countdown at 1032 | 64 → 64 | 64 → 64 |
Writes: the invite "…/opened" ping was aborted (2) and is listed, not counted. 0 real sends, 0 errors. Screenshots: b511-after/before-*.png and after-yes-*.png.

## Sweep
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768x1024 is still 29 / 31 against a limit of 32.
- What's New: the top entry is "A guest’s yes says each thing once", Dec 6, 2026 · 11:03 AM EST, on Version 2026.12.06.8 (bec5ac5). The script's BAD line is its placeholder title.

**Totals: PASS 20, FAIL 0** (b511 7, smoke 1, oldbar 10, What's New 2).
