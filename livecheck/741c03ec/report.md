# 741c03ec · v2026.12.30.2 (#634 OpenAI calls move to a new model; #635 photo uploads use far less server memory) — 7:33 AM EST 12/30
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp 741c03ec, tag v2026.12.30.2 (v2026.12.30.1 = c97f95b2). Front-end source touched: GuestPhotosV2.jsx, src/lib/api/guestPhotos.js, src/lib/receiptPhoto.js (a guest photo is shrunk before upload; same for a receipt photo). The rest is backend and tests.
- Regressions PASS: b481, b505-oldbar, b509, b512, b514 (errs 0, sends 0), b515, b517, b518, b519, b526, b527 (via b527-clock.cjs).
- Flag OFF unchanged; flag ON: calm cover, hold fills 0.50 and cancels with 0 writes, "Plan parts 4 of 7", one late light, no sideways scroll.
- What's new: 138 entries, no clipping, newest unchanged (no note for these two changes).
- Not checked: any photo upload (guest photos or receipt photo): both need a file sent to the server, so they are writes; and the OpenAI model change (server side).
- STILL OPEN: receipt-photo entry says "through v2026.12.09.13" (no such release; shipped in v2026.12.12.1); nudge card still has no nudge button (livecheck/8dca0a04/nudge-recheck.md).
