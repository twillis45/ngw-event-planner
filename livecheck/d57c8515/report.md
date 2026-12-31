# d57c8515 · v2026.12.30.3 (#636 calendar feed: the day's timed tasks ride the subscription, each with its alert) — 7:33 AM EST 12/31
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp d57c8515 (build line "Version 2026.12.30.3"). Change since 741c03ec: backend only (backend/app/routers/calendar_feed.py plus a test); no front-end source changed.
- Regressions PASS: b481, b505-oldbar, b509, b512, b514 (errs 0, sends 0), b515, b517, b518, b519, b526, b527 (via b527-clock.cjs).
- Flag OFF unchanged; flag ON: calm cover, hold fills 0.50 and cancels with 0 writes, "Plan parts 4 of 7", one late line, no sideways scroll.
- What's new: 138 entries, no clipping, newest unchanged (no note for this change).
- Not checked: the calendar feed itself (a subscription link needs a signed-in host; the alerts live in the feed file).
- STILL OPEN: receipt-photo entry says "through v2026.12.09.13" (no such release; shipped in v2026.12.12.1); nudge card has no nudge button (livecheck/8dca0a04/nudge-recheck.md).
