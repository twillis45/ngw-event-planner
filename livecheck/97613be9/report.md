# v2026.12.04.19 (97613be9: #484 an iPad with a trackpad keeps the 44px touch floor) live check, 12/4/2026 EST

Live on hostv2 at 11:53 PM EST (build 11:51 PM EST); tag v2026.12.04.19 points at 97613be9. Read-only, 0 app sends.

## Regressions
None.

## #484 checklist (b484.cjs): PASS, 13/13
Three browsers; the media premise was checked first in each. Measured: the control's own box at 1194x834 and 1024x768, on the E2E_TEST_ over-budget plan ("Change the budget", [data-bop-change]) and a late-step plan ("Mark done", [data-mark-step-done]).

| browser | premise | Change the budget | Mark done |
|---|---|---|---|
| mouse (plain desktop) | (pointer: fine) and (hover: hover) | 32 | 32 |
| touch (isMobile + hasTouch) | (pointer: coarse) | 46 | 46 |
| trackpad iPad (Blink: fine primary, coarse available, hover) | (pointer: fine) and (hover: hover) and (any-pointer: coarse) | 46 | 46 |

All four plan × size cases match in each browser. The trackpad iPad was 32 before #484 (per the PR); the mouse stays compact by design. 0 console or page errors.

## What's New at 390 and 1194
"Version 2026.12.04.19 (97613be)"; top "Buttons on an iPad stay easy to tap with a keyboard attached" (11:51 PM EST); 98 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
