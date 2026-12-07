# v2026.12.07.3 (6d63287e, #517 Venue moves on): live check, built 6:08 PM EST 12/7, checked 6:11–6:30 PM EST
**Stamp:** hostv2 `ngw-build` reads 6d63287e (2026-12-07T23:08:14Z). Tag v2026.12.07.3 points at 6d63287e.

## Regressions
None.

## Expected change: #517, Venue finished on the Space sheet moves on when that sheet closes. PASS 7/7 (before, on 753f88c7: BAD at both sizes)
Fixture: Thanksgiving, food calls settled, Make it yours answered, Venue confirmed, rain plan Indoors. Check the space → Add note for Parking & access → Save → Escape.
| | Before (753f88c7) | After (6d63287e) |
|---|---|---|
| Sheet after Save | stays open | stays open (unchanged) |
| After Escape | back on the Venue page | **lands on Guests** (next open section) |
| Line | "Parking & access saved. Undo" (no Venue line) | **"✓ Venue is done. Undo"** |
| Undo | only undoes the save | returns to Venue |
Same at 390 and 1194. Screenshots: b517-after/1-sheet-saved, 2-after-close, 3-after-undo at 390 and 1194.

## Sweep and regressions
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768 is still 29 / 31 against a limit of 32.
- #512 allergy check (b512): PASS. #514 calendar (b514): unchanged (month cells one height, no words, no ellipsis; done steps folded under "2 done" and struck when opened).
- What's New: the top entry is "Finishing Venue on the Space sheet moves you on when you close it", Dec 7, 2026 · 6:08 PM EST, on Version 2026.12.07.3 (6d63287).
- 0 sends, 0 page errors.

**Totals: PASS (b517 7, smoke, oldbar 10, b512 7, b514, What's New 2). FAIL 0.**
