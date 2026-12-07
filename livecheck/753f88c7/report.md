# v2026.12.06.10 (753f88c7, #513): live check, built 2026-12-06 1:28 PM EST, checked 2026-12-07 5:30 AM EST
(This session was idle overnight, so the check ran about 16 h after the deploy.)

**Stamp:** hostv2 `ngw-build` reads 753f88c7 (2026-12-06T18:28:09Z). Tag v2026.12.06.10 points at 753f88c7.

## Regressions
None.

## Expected change: #513, choosing the hashtag finishes Make it yours and moves on. PASS 2/2 (before, on bec5ac5f: DONE-NO-MOVE at both sizes)
Repro: livecheck/meaning-hashtag.cjs. Who, why and the moment are seeded, so the hashtag is the last step. The host taps "An event hashtag", then "Use #GrandmasThanksgivingHosting".
| | Before (bec5ac5f) | After (753f88c7) |
|---|---|---|
| Row | done | done |
| Line | none (toast "#… is on your invite now") | **"✓ Make it yours is done. Undo"** |
| Where the app lands | stays in the sheet, then back on Make it yours | **Venue** |
Same at 390 and 1194. Screenshots: meaning-hashtag-after/3-after-*.png and 4-after-close-*.png.

## Sweep
- Smoke (b481): PASS.
- Old-layout bar: PASS 10/10. 768 is still 29 / 31 against a limit of 32.
- What's New: the top entry is "Choosing a hashtag finishes Make it yours and moves you on", Dec 6, 2026 · 1:28 PM EST, on Version 2026.12.06.10 (753f88c). The script's BAD line is its placeholder title.
- 0 sends, 0 page errors.

**Totals: PASS 15, FAIL 0** (hashtag 2, smoke 1, oldbar 10, What's New 2).
