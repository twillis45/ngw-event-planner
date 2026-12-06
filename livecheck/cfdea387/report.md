# v2026.12.06.7 (cfdea387, #502): live check, built 9:38 AM EST, checked 9:41–9:55 AM EST

**Stamp:** hostv2 `ngw-build` reads cfdea387 (2026-12-06T14:38:05Z). Tag v2026.12.06.7 points at cfdea387.

## Regressions
None.

## Expected change: #502, a finished section moves you on. PASS 11/11 (before: 6 BAD)
Baseline: livecheck/95ea4907/b502-before. Fake E2E_TEST_ Thanksgiving plans with @example.com guests, at 390 and 1194, dark.
| Check | Before (95ea4907) | After (cfdea387) |
|---|---|---|
| A1 Calls to make, last call settled | stayed on Calls; "What are you pouring … — settled. Undo" | moves to What could go wrong; "✓ Calls to make is done. Undo" |
| A2 Undo | ok | returns to Calls to make, its action shows again |
| A3 Make it yours, last answer saved | stayed; "Saved. Your plan keeps this front and center." | wraps to Venue; "✓ Make it yours is done. Undo" |
| A4 an already-Done section | stays put | stays put (Date & time) |
| A5 The Day, last check before guests arrive | only a per-item "Confirmed: …" toast | stays on The Day; "✓ Before guests arrive is done. The rest of the day opens on the day. Undo" |
Same at both sizes. Screenshots: b502-after/A1–A5-{390,1194}.png.

## Sweep
- Smoke (b481): PASS.
- Old-layout bar (b505-oldbar): PASS 10/10. 768x1024 is still 29 (dark) / 31 (light) against a limit of 32.
- What's New: the top entry is "When you finish a section, the next one opens", Dec 6, 2026 · 9:38 AM EST, on Version 2026.12.06.7 (cfdea38). The script's BAD line is its placeholder title.
- 0 sends, 0 page errors. Sentry POSTs were aborted and are listed but not counted.

**Totals: PASS 24, FAIL 0** (b502 11, smoke 1, oldbar 10, What's New 2).
