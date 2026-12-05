# v2026.12.04.17 (26967652: #482 a question's buttons stay together in the phone's bottom bar) live check, 12/4/2026 EST

Live on hostv2 at 10:30 PM EST (build 10:28 PM EST); tag v2026.12.04.17 points at 26967652. Read-only, 0 app sends.

## Regressions
None.

## #482 checklist (b482.cjs): PASS, 7/7
Plans (E2E_TEST_): the over-budget Friendsgiving (lit "Trim the shopping list" + partner "Change the budget") and a game night with a late step (lit + "Mark done"). A partner passes when it is the element on top at its centre and not covered by the bar; under touch it must also be at least 44 px.

| pass | partner | where | height | result |
|---|---|---|---|---|
| phone 390, touch | Change the budget | y 730–776, on top | 46 | ok (on .13: y 714–760, covered) |
| phone 390, touch | Mark done | y 730–776, on top | 46 | ok |
| iPad 1194, mouse | Change the budget / Mark done | in page, on top | 32 (intended mouse size) | ok |
| iPad 1194, touch | Change the budget / Mark done | in page, on top | 46 (.mini floor) | ok |

At 390, Trim and "Change the budget" sit stacked at full width in the bottom bar above the tabs (b482/OVER-390-touch.jpg). 0 console or page errors. The aborted writes were Sentry envelopes only.

## What's New at 390 and 1194
"Version 2026.12.04.17 (2696765)"; top "Buttons at the bottom of your phone stay together" (10:28 PM EST); 96 entries.

## New-shell flows at 390, 1194 and 1440 vs the .13 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
