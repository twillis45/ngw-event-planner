# #450 batch 8 live check: v2026.12.02.14 / 16993c45

The build is stamped 00:33 UTC Dec 3 and was seen live at 7:35 PM EST, Dec 2. The check ran signed out, with made-up `E2E_TEST_` plans, every non-GET request aborted, and share, clipboard and window.open stubbed. "Plan for this" was only clicked to see where it goes; nothing was saved or sent.

**Version line:** "Version 2026.12.02.14 (16993c4) · What's new". **What's New:** the two .14 entries come first, "Fewer tags on your shopping list" and "What could go wrong takes you where the fix is, in fewer words". There are 57 entries, and nothing is clipped at 390 or 1194. The probe's BAD flag only reflects its old default headline.

| Check | Where | Result |
|---|---|---|
| Lone-line "essential" tag | Shopping list, `?parts=new&shell=new`, 390/1194/1440 | **3/3.** Dessert (1 line) has no tag. Supplies: none. Drinks: Soft drinks, Juice, Bottled water, Ice; not Beer/wine. Food: 2 of 4 (Pizza or grill proteins, Chips). No single-line group is tagged (`b450-tag.log`). |
| Plan for this opens the fix's page | Default What could go wrong sheet, birthday at home with beer & wine, 25 guests, at 1194 and 390 | All 8 risks have "Plan for this ›", and each one opens a page (same at both sizes): allergies → **Food, drinks & supplies, scrolled to "Dietary needs", focused**. Way home → **Getting around**. Food temperature → Food, drinks & supplies. Headcount → **Guest list**. Cake → People you're hiring. Ice/drinks → **Food, drinks & supplies**. Setup late and Cleanup → The Day's "Before the big day" list. No page errors. |
| A fix fits in two sentences | Same 8 risks | All 8 are 1–2 sentences and 49–190 characters, so none goes over 250. |

## Note for the owner (not a failure)
- **"A guest who has been drinking drives home" → Getting around.** The page it opens says "This is a local event — nobody's coordinating travel. If that changes, mark it as a destination event…". The route matches the spec (`rides`), but at a local party the page doesn't help with the fix (sober driver, rideshare, couch). The fix itself is the "Everyone has a sober way home" item on The Day's "Before the big day" list. Screenshot: `risk450/land-1194-A_guest_who_has_been.jpg`.

Probe: `livecheck/risk-route-450.cjs` (MODE=route); the tag check reuses `batch-442.cjs` CASES=list. The standard set on .14 is running and will be diffed against .12/.13.
