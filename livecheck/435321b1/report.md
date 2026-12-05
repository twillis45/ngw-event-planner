# v2026.12.04.13 (435321b1: #476 an open sheet holds on a turn) live check, 12/4/2026 EST

Live on hostv2 at 7:18 PM EST (build 7:15 PM EST); tag v2026.12.04.13 points at 435321b1. Read-only, 0 app sends.

## Regressions
None.

## #476 checklist (b476.cjs): PASS, 13/13
- Surfaces: the You & settings sheet, the Venue part page, the Guests kit invite, and the hiring card-by-card card.
- Sizes: 390x844, 1024x768 and 1194x834. Each is turned and turned back.
- Each frame is filmed for 900 ms. Every frame at the new size equals the turned layout's resting state, 0 moving frames everywhere (47–54 frames filmed per turn).

| surface | .12 (pre-fix) moving frames, turned / back | .13 |
|---|---|---|
| You & settings sheet @1024 | 20 / 16 | 0 / 0 |
| You & settings sheet @1194 | 20 / 17 | 0 / 0 |
| hiring card @1024 | 20 / 0 | 0 / 0 |
| hiring card @1194 | 19 / 0 | 0 / 0 |
| all surfaces @390, Venue and invite everywhere | 0 | 0 |

- 0 console or page errors.
- Aborted writes, all non-app, listed in results.json:
  - Sentry envelopes.
  - Cloudflare Turnstile's own background check on You & settings. It was never clicked.

## What's New at 390 and 1194
"Version 2026.12.04.13 (435321b)"; top "Turning your screen keeps your page still" (7:15 PM EST); 92 entries. The log says BAD only because it was run without WANT_HEAD.

## New-shell flows at 390, 1194 and 1440 vs the .9 baseline
28 of 30 the same. invite@1194 and invite@1440 differ only in the date: the run crossed midnight UTC.
- The seeded plan (date = today + 20) moved from Thursday to Friday.
- The date-relative "Resolve "Seated dinner or buffet / family-style" 1 day late" line is no longer late.

That's a fixture artifact, not a build change. 0 errors, no sideways scroll.
