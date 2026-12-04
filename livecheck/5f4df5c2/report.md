# v2026.12.04.12 (5f4df5c2: #467 over-budget panel) live check, 12/4/2026 EST

Live on hostv2 at 6:25 PM EST (build 6:22 PM EST); tag v2026.12.04.12 points at 5f4df5c2 (the tag job lagged; confirmed before this report). Read-only, 0 sends. hostv4 is retired and not checked.

## Regressions
None.

## #467 checklist (b467.cjs, dark, E2E_TEST_ Friendsgiving for 15 at $200): PASS, 11/11 at 390 and 1194
- Hero: "The plan is expected to cost $268 (est.). Your budget is $200." under "Bring the plan inside your budget."
- One panel (data-bop=hero):
  - "$68 over, expected" and "Expected $268 / Budget $200" (268 − 200 = 68).
  - Legend: "$0 bought so far", plus the budget line.
  - Parts: Food · on the shopping list $93, Rentals $87, Supplies · on the shopping list $62, Drinks · on the shopping list $26 (sum $268). No Catering / Bar rows. Rows are 46 px.
- "Trim the shopping list" is the lit action (.cta) and opens the shopping list sheet with data-trim="1".
- "Change the budget" is quiet (no .cta) and opens "Change your budget". Nothing was saved.
- Your plan's Where you stand holds the panel (data-bop=stand) with the note "Expected = what the plan will cost when everything on it is bought, at the prices you chose."
- A plan inside its budget shows no panel and no ask.
- 0 console or page errors, 0 sends.

Pre-fix on .11 (livecheck/f9bf1c37/_b467-pre.log): the ask was shown, with no sentence, no panel and no Trim / Change.

## What's New at 390 and 1194
"Version 2026.12.04.12 (5f4df5c)"; top "When your plan runs over budget, you see by how much and where" (6:22 PM EST); 91 entries.

## New-shell flows at 390, 1194 and 1440 vs the .9 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.

## Nit
At 390 a second button's outline (probably "Change the budget") shows half under the sticky "Trim the shopping list" bar until you scroll (b467/panel-390.jpg).
