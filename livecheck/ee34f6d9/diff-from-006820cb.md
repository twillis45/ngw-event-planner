# ee34f6d9 vs 006820cb (#334 v2-pane-action-fits), live 17:35 EST 2026-11-28

## Regressions
None. Every probe's output matches 006820cb except the #334 change below (run.cjs: same 0 failing steps,
same PASS set, only parallel ordering differs).

## Expected change — #334 verified
"Nudge the 2 who haven't replied" no longer covers "‹ Your plan".
| Size | 006820cb overlap | ee34f6d9 overlap |
|---|---|---|
| 834×1194 | 0 | 0 |
| 1024×1366 | 46px | 0 |
| 1194×834 | 46px | 0 |
| 1440×900 | 46px | 0 |
hostv2 (guest-sheet probe) and hostv4 (screenshot v4-1440-list/dark-list.jpg): button wraps to two lines beside the
back link; back link fully visible.

## Unchanged open findings
- Escape/Back on kit sheets (40/40 rows, same as before).
- Import preview says "1 updated" but adds a duplicate when the existing guest has no email (import-flow identical).
- Kit sheets don't take, hold or return keyboard focus (kit-keys identical).
- hostv4 1440: grey secondary text on selected rows 4.23 / 3.93 contrast.
