## December 15, 2026 (13:45): independent score of hero, seat door, nudge, Space/seats plate and seat drag (partial, pushed for the cloud session)

Branch `score-hero-seats`. Full record: `docs/audits/2026-12-15_SCORE_HERO_SEATS.md` (its top section, STATE AT PUSH, has the board map, provisional scores, pending runs and resume commands). Scored commit `bafab878a`; BEFORE `d4cd44ba4`.

- Owner method (13:21): BOARD | BUILT composites from the canvas boards (dark only; no light boards exist), BEFORE | AFTER secondary. Composites: `hostv2/review-artifacts/score-hero/` (73 files, 16 MB), made by `hostv2/scripts/score-hero-seats.mjs`.
- Provisional: seat door 8.0, nudge door 8.0, hero 7.5, Space/seats plate 6.5 (below the 8.0 bar), seat drag 8.5 (AFTER only). Safari NOT VERIFIED (c). No board exists for the seat door, nudge, calm-vs-late or dead controls.
- Largest real findings so far: seat name tokens and dials are 34px (under 44) on every size; the seats page has no "Spread everyone across tables" key and at 390 its lit key says "Open seating" on the seating page; the floor plan lacks the board's Honoree, Door and Grill; 4px sideways scroll at 1440 and 1180 on the calm and seat heroes.
- Pending: over-seat and BEFORE drag runs, Playwright suites against the known-red list, pulse/bar spec, final scores and bless verdict.

FINAL (wrap-up ~15:55): scores seat door 8.0, nudge door 8.0, hero 7.5, Space/seats plate 6.5, seat drag 8.5 (Seats page, AFTER only); dead controls, calm over late, pulse/bar NOT SCORED; Safari NOT VERIFIED (c). Bless verdict at 8.0: FAIL (Space/seats plate 6.5, 34px seat tokens). No Playwright suites were run. Corrections table and ranked fix list are in the audit's "FINAL AT WRAP-UP" section. A fresh re-score on `rescore-hero` covers the rest.
