# e3d98fb3 · v2026.12.19.1 (backend branch #632: venue read, helper/RSVP/public payload routes, fares) — 7:33 AM EST 12/20
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp e3d98fb3, tag v2026.12.19.1. 9 commits since 068e1344; only two test files changed under src/, no front-end source: backend only.
- Regressions PASS: b481, b505-oldbar, b509, b512, b514 (errs 0, sends 0), b515, b517, b518, b519, b526, b527 (via b527-clock.cjs).
- Flag OFF unchanged; flag ON: calm cover, hold fills 0.51-0.56 and cancels with 0 writes, "Plan parts 4 of 7", one late light, no sideways scroll.
- What's new: 138 entries, no clipping; newest still "Read a receipt from a photo, and keep it".
- STILL OPEN from 068e1344: that entry still says "through v2026.12.09.13", a release that does not exist (it shipped in v2026.12.12.1).
- Not checked: the backend routes themselves (venue read now needs a signed-in host, helper/RSVP/public payload changes): signed-out public pages only exercised through the existing checks.
