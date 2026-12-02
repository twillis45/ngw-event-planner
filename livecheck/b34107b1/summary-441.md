# #441 live check (batch 5): v2026.12.02.9 / b34107b1

Live at 9:46 AM EST (build stamp). The watcher saw it at 9:48. Version line "Version 2026.12.02.9 (b34107b)", tag v2026.12.02.9 = b34107b1. Checked 9:49–10:05 AM EST on **https://events.noguessworksystems.com** (the probes moved after the domain change). Signed out, every non-GET aborted, share, clipboard and window.open stubbed, TZ America/New_York, `?parts=new&shell=new`, made-up `E2E_TEST_` plans. Ticking rows, typing what was paid and marking the deposit are local plan edits only. The payment form was measured, never submitted. Probe: `livecheck/batch-441.cjs`. Before: `f9fcb11f/batch441-before.log` (3/14 on .7). After: `b34107b1/batch441.log` plus `batch441-deposit.log`.

**Result: 14/14.** No page errors, and nothing was sent apart from Sentry and Cloudflare.

| Check (390 and 1194) | Before (.7) | After (.9) |
|---|---|---|
| Tick 3 Food items | List "$50 in the cart"; Money "$0 spent" | List "$98 in the cart"; Money "**$98 spent (est., from your shopping list)**" |
| Paid on the row | No field | "What you paid for Pizza or grill proteins" is on the row, 44px tall, with no row opened. 24 → the row shows $24 and **the box keeps 24**. 26 **replaces** it. Opened, the box holds 26, with **no Low end, High end or Back to the estimate**, and **one "Clear what I paid"**. Money: "**$26 spent**", no "est." |
| Priced with the soft drinks | "$0–$0 est." ×2 | "with the soft drinks" ×2; no "$0–$0" anywhere |
| Deposit paid | Money "$0 spent" | More → vendors → booking → "Deposit paid — …". `depositPaid` true, the "Mark deposit paid" chip is gone, and Money goes from "$0 spent · $200 booked" to "**$50 spent · $150 booked**" |
| Log a payment form | 1194: labels left of their fields | Each label sits above its field on one left edge, at 1194 (x 317) and 390 (x 36) |
| Shared safety (#437) | Watch Party had no rides row | Watch Party: "A guest who has been drinking drives home", "Food allergies not collected…" and "Food sits out too long…" all sit under **Safety — plan this first**. Thanksgiving keeps its own dietary risk under Safety and gets **no duplicate allergy row** (one row per hazard). The shared rides row is added there too |

Note: the first deposit run seeded `status: 'Deposit paid'` straight into the plan. The app reads `depositPaid`, so that was a probe miss. Redone through the UI, as the PR's spec does: 2/2.

## What's new
- The version line reads 2026.12.02.9 (b34107b). There are 47 entries.
- **Three entries, all `through` v2026.12.02.9**, all at 9:46 AM EST: "Change what you paid right on the row", "What you've spent, counted from your shopping list" and "What could go wrong now covers what your party involves".
- The .7 entry follows (8:07 AM). There's no .8 entry (quiet).
