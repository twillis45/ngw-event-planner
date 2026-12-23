## Addendum, 12/23/2026: one-time changed-error exception, 4 timeout cells

Owner (Todd Willis) decision, 12/23/2026 about 12:50 PM EST, answering the question "Clear the guard for those 4 timeout cells?" (recommendation: clear): "Go with recommendations".

Applies only to CI run 51365323024 at 70d0569d2, compared with runs 51288738467 (c2c37cf97) and 51201121967 (6f59b21e3).

IDs:
- `aGuestWithNoMealEatsStandard.spec.mjs::the guest sheet reads Standard for no pick, offers no "not answered", and keeps an explicit pick::mobile`
- the same title `::tablet`
- the same title `::landscape` (differs from 51201121967 only)
- `aRailPressKeepsItsPlace.spec.mjs::no plan tile label overflows its box: Brunch::desktop`

| Cells | First error (unchanged) | Added line |
|---|---|---|
| meal, 3 | Test timeout of 30000ms exceeded. | Error: locator.click: Test timeout of 30000ms exceeded. |
| Brunch, 1 | Test timeout of 420000ms exceeded. | Error: page.waitForTimeout: Target page, context or browser has been closed |

Evidence (Opus, from raw merged reports of 6 runs): all 4 failed on both attempts in the baseline, 51102615674, 51201121967, 51240248673, 51288738467 and 51365323024. Each cell showed its added line in at least one earlier run. Neither spec nor any product file changed between c2c37cf97 and 70d0569d2.

Class: open findings, cause not established. In the meal call logs, the first guest's open sheet covers the next guest's row. Not ruled stale specs or flakes.

Terms:
1. One-time. Sets no precedent and does not add to the 90 IDs. This list is remove-only.
2. In the next full run each cell must show its first error above, with or without its added line, or pass. Anything else, or a missing cell, stops landings. A cell that passes is removed.
3. Any other ID or error stops landings.
4. Not a main pass: these 4 block any release candidate.
5. Expires 1/15/2027. Any cell still red then counts as a failure.
6. Fix owner: Todd Willis.
