# 068e1344 · v2026.12.12.1 (receipt photo #580, calendar month cell, fares route) — 7:33 AM EST 12/13
Signed out, read-only, 0 sends, 0 page errors. No app regressions found.
- Stamp 068e1344, tag v2026.12.12.1 (the only tag; there is no v2026.12.09.13). What's new "Version 2026.12.12.1 (068e134)", 138 entries, no clipping at 390 or 1194; newest "Read a receipt from a photo, and keep it".
- FINDING (note wording): that entry's version stamp says "through v2026.12.09.13", a release that does not exist. The release that carries it is v2026.12.12.1. Commit 937a02b98 stamped it that way.
- Regressions PASS: b481, b505-oldbar, b509, b512, b514 (errs 0, sends 0), b515, b517, b518, b519, b526.
- b527 BAD 2 (T5 only): harness artifact. The script hardcodes From "2026-12-12", which is now in the past; the app saved ["2026-12-13", ""]. With the browser clock set to 12/8 (livecheck/b527-clock.cjs) all of b527 passes, T5 saves ["2026-12-12","2026-12-13"]. Not confirmed whether dropping a past From date is old behavior; flagged only.
- Flag OFF unchanged; flag ON: calm cover, then hold fills 0.51 and cancels with 0 writes, "Plan parts 4 of 7", one late light.
- Not checked: the receipt photo flow itself (needs a photo and sends it to the reader: a write), the calendar month cell fix, the fares route.
