# dbd8e2ee · v2026.12.09.11 (depth look steps behind ?neu=1, #554-#568) — 3:34 PM EST 12/9
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp dbd8e2ee; What's new header "Version 2026.12.09.11 (dbd8e2e)". Newest entry unchanged ("Call, text, email, website and directions look the same everywhere", 137 entries, no clipping): no new user-facing notes, as expected for flag-only work.
- Regressions PASS: b481, b505-oldbar, b509, b512, b515, b517, b518, b519, b526, b527; b514 errs 0, sends 0.
- Flag OFF (390, 1194): unchanged (normal "Mark as paid" tap, 0 neu-* nodes).
- Flag ON: hold fills (0.52-0.54 at 0.6 s) and cancels on release with 0 writes; "Plan parts 4 of 7", one late (red) light; no horizontal scroll.
- Not checked: the new flag-only surfaces (The Day dial, calendar rail, Rename key, weather glyphs, part hand-over, hold-to-pay on money and The Day).
