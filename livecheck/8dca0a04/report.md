# 8dca0a04 · v2026.12.26.3 (Sentry never gets a guest's personal link, capability links or API keys in query strings) — 7:33 AM EST 12/27
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp 8dca0a04, tag v2026.12.26.3 (13 commits since 03d31366; front-end change is src/lib/sentry.js plus package bumps; the rest is backend and tests).
- Regressions PASS: b481, b505-oldbar, b509, b512, b514 (errs 0, sends 0), b515, b517, b518, b519, b526, b527 (via b527-clock.cjs).
- Sentry reporting still posts as before (2-3 aborted Sentry POSTs per run, listed not counted); I did not inspect what the posts contain.
- Flag OFF unchanged; flag ON: calm cover, hold fills 0.52 and cancels with 0 writes, "Plan parts 4 of 7", one late light, no sideways scroll.
- What's new: 138 entries, no clipping, newest unchanged. STILL OPEN: receipt-photo entry says "through v2026.12.09.13" (no such release; it shipped in v2026.12.12.1).
- Not checked: that the scrub removes links from real Sentry payloads (aborted in my runs).
