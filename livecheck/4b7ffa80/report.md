# v2026.12.04.15 (4b7ffa80: #478 a phone on its side wears the new shell) live check, 12/4/2026 EST

Live on hostv2 at 9:03 PM EST (build 9:00 PM EST); tag v2026.12.04.15 points at 4b7ffa80. Read-only, 0 app sends.

## Regressions
None.

## #478 checklist (b478.cjs, isMobile + touch, dark, E2E_TEST_ dinner): PASS, 14/14
- At 860x430, 932x430, 740x360 and 667x375 the side list shows:
  - data-shell-side is visible with 19 rows.
  - There is no phone tab bar and no sideways scroll.
- At each size, "Your plan · 1 of 11 handled" matches the rows' statuses.
- With a left notch (safe-area inset 59 px), no side-list label, icon or status sits under it. The side list starts at x ≈ 67 (b478/notch-left-*.jpg).
- Guests open upright (390x844) → turned to 844x390 (side list shown, Guests still open) → turned back: still Guests.
- 0 console or page errors. The aborted writes were Sentry envelopes only.
- Info: targets under 44 px are listed in b478/results.json.

Pre-fix on .14 (livecheck/6b9fc8de/b478-pre): no side list at any sideways size (old layout).

## What's New at 390 and 1194
"Version 2026.12.04.15 (4b7ffa8)"; top "A phone on its side gets the new layout too" (9:00 PM EST); 94 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
