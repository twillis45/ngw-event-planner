# v2026.12.07.2 (62b7342b; #514 calendar, with #516 on top): live check, built 3:34 PM EST 12/7, checked 3:37–3:50 PM EST
(#514 was merged 1:27 PM EST at 5de030c, but its own deploy was skipped. A GitHub Actions outage then broke the re-run. This build is main's next head, 62b7342b = #516's merge, and carries #514.)

**Stamp:** hostv2 `ngw-build` reads 62b7342b (2026-12-07T20:34:01Z). Tag v2026.12.07.2 points at 62b7342b.

## Regressions
None.

## Expected change: #514, calendar. PASS (before = 753f88c7/b514-before)
Made-up plans, dark, 390 and 1194. 0 sends, 0 page errors.
| Measure | Before (753f88c7) | After (62b7342b) |
|---|---|---|
| Month cells holding item words | 4 | **0** (number and dots / +N only) |
| Cell heights | 390: 48; 1194: **72 and 74** | 390: 48; 1194: **60** (one height) |
| Elements with text-overflow: ellipsis in cells | 1194: **6** | **0** |
| Day numbers in line | spread 0 | spread 0 |
| Picked day listed in full | already | today picked, items in full, wrapped |
| Done steps, closed | inline, full weight | **folded under "2 done ›"** (aria-expanded=false), not shown |
| Done steps, opened | — | shown, **name struck through** (`line-through` on the name element), open steps not struck |
| Fold tap target | — | 59 x 44 px |
| Week view | same as Month | same: folded under "2 done", names struck once opened |
Screenshots: b514-after/M-busy-{390,1194}.png, M-done-picked-*.png, M-done-open-*.png, W-done-*.png, W-done-open-*.png.

## Sweep
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768 is still 29 / 31 against a limit of 32.
- #512 allergy regression (b512): PASS.
- What's New: the top entry is "The month shows dots, the day you tap lists everything, and finished steps fold away", Dec 7, 2026 · 3:34 PM EST, on Version 2026.12.07.2 (62b7342).
- #516 (database policies): no live check.

**Totals: PASS 5 groups, FAIL 0.**
