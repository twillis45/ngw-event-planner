## 2026-12-09 · neu-glyphs-move · Glyphs that move (canvas FL1, ?neu=1)

- Owner's list item 5. A step that turns done while its part page is open draws its tick once (PartPage `.just-done`, 280ms, haptic [8,40,8]); ticks already there when the page opens never move. The search lens sweeps once when pressed. Reduced motion: nothing moves.
- Built on #590. Not yet: the calendar page flip on a moved date, the hold ring (exists), the Day sun turning while live.
- Test: `hostv2/test/glyphsThatMove.test.mjs`.
