## Re-score of the hero, doors, seat drag and Space/seats plate (rescore-hero, December 15, 2026)

Independent score of `6322a30bf` (preview has moved to `ac16b2098`; not rebuilt). Full record: `docs/audits/2026-12-15_RESCORE_HERO.md`. Composites and scripts: `hostv2/review-artifacts/rescore-hero/`, `hostv2/scripts/rescore-hero*.mjs`.

- Hero 7.5 FAIL (a false "9 of 9" next to "8 of 8" on the late screen; 4px sideways scroll at 1440 and 1180 on calm and seat screens, pre-existing). Seat door 8.0, nudge door 8.0, r3 fixes 8.0, calm over late 8.0, pulse 8.0, seat drag 8.5 on every surface (real mouse and touch). Space/seats plate 6.5 FAIL (no lit "Spread everyone across tables", no Honoree/Door/Grill, 34px tokens).
- Known-red seen: theDesktopNextStep sidebar x2, everySurfaceSaysTheSame S2 x3. Nothing new red in the hero groups.
- Safari not verified. Needs an owner call on "Nothing else is waiting." over a "5 replies" tile, and "Over by N" below 1100.

- Suites: hero groups 113+199 pass (known red only: sidebar x2, S2 x3); seat drag 38 pass; dead controls r2 252 pass; tap-target spec skips desktop and misses the 34px tokens. Hero honesty: the 'nothing due today over late' and 'wait line over late' contradictions no longer reproduce; R3 (844x390) not run; the audit's C3 check is wrong and needs a rewrite.
