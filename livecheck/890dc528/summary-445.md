# #445 batch 7 live check: v2026.12.02.12 / 890dc528

The build is stamped 2:13 PM EST (19:13 UTC). It was found live at 2:16 PM EST, Dec 2, and checked from 2:25 to 3:20 PM EST. Signed out, with made-up `E2E_TEST_` plans. Every non-GET request was aborted, and share, clipboard and window.open were stubbed. Ticks, typed amounts and the receipt split changed only the plan in local storage. The payment form was opened but never submitted. Probe: `livecheck/batch-445.cjs`.

**Version line:** "Version 2026.12.02.12 (890dc52) · What's new". **What's New:** five .12 entries come first ("On the day, the Next bar says what your button says too", "Common problems read the same in every plan", "The invite's colors sit by its preview", "Add what you paid in one place", "The day before is calmer"). Nothing was clipped at 390 or 1194.

**Result: 60/60** after three probe fixes (see below). There were no page errors and no requests apart from Sentry and Cloudflare.

| Check | Where | Result |
|---|---|---|
| Next bar on the day (Game Night sample moved to today) | elegant=1 and =0 × 860×430 / 390 / 1194 × default and new shell | 9 compared, 9 equal. elegant=1 shows "Run the day" for both the bar and the button. elegant=0 shows "Open the list" for both. At 860×430 with elegant=0, a bar tap opens a sheet and does not go to The Day. 3 runs were n/a: new shell at 390/1194 (elegant=1) and 1194 (elegant=0) has no hero button and draws no bar. |
| Common risks, one copy each | Indoor dinner / backyard BBQ / dinner with a contracted DJ × 390, 1194, 1440 × with and without `?parts=new` | 18/18. Headcount appears once. Weather appears only for the backyard plan. "A vendor you booked cancels…" appears only with the DJ booked. No shared row appears twice. With `?parts=new`, ice / setup late / cleanup show once each, where the plan qualifies: 9, 13 and 10 open. |
| Invite colors by the preview | 1194×834, 834×1194, 1024×1366 × default, `?parts=new`, new shell | 9/9. Colors are fully on screen and the preview is 100% on screen. Wide sizes: beside, 32px apart. Portrait 834: under, 74–91px apart. From 1024 wide, the preview stays on screen at the end of the page. |
| Group header money and receipt split | `?parts=new&shell=new` × 390, 1194, 1440 | 3/3. The header goes "0 of 4 bought · $47–$123 est." → "1 of 4 bought · est. $11 so far" → "3 of 4 bought · $50 paid". The receipt box appears only once 2+ estimated lines exist. "Split across 3 items" with $50 comes to exactly 5000 cents. The bar reads "$50 paid · $386 still to buy", and the row reads "$11 from your receipt". |
| "Add what you paid" | What's spent step and Log a payment × 3 sizes | 6/6. The heading is "Add what you paid". From What's spent: Chips and Salad boxes, a receipt split showing "from your receipt", then typing 8 gives "you paid". Every entry has "Something else" and Payment amount. Nothing was submitted. |
| The day before (plan tomorrow) | No flag, `?parts=new` (all ticked), new shell, both × 390, 1194, 1440 | 12/12. "Next moment ›" steps from "Set up the tables." to "Guests arrive.". There is no "Done — next" and nothing is lit. The spine caption "Setup" is neutral: rgb(90,83,74) against amber rgb(90,54,6). |

## Probe fixes (not app faults)
- Group header: my first selector was scoped wrong and read blank. Fixed; 3/3.
- Log a payment: the money page's button reads "Log a payment" only while nothing is ticked. My first run ticked items first, so it found no such button. On an untouched plan it opens "Add what you paid": 3/3.
- New shell, Next bar: there's no hero card button at those sizes and no bar, so there's nothing to compare. Recorded as n/a, as in #428.

## Notes
- At 1194×834, scrolled to the end of Design this page, the preview stays pinned but the colors scroll away. The spec only pins the preview.
- The .11 standard set was stopped when .12 landed. 25 logs finished on .11, all identical to .9. 6 logs that straddled the switch are in `61157f4e/straddled/` and are not counted.
