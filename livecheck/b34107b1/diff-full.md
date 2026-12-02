# Main set: b34107b1 (v2026.12.02.9), complete (51/51), compared with the last log of each probe

Ran 9:50 AM–12:05 PM EST on **https://events.noguessworksystems.com**. Probes after about 10:52 AM ran on .10 (baad26a1), which only changes things behind `?parts=new` for The Day. Signed out, writes aborted. Each log is compared with its latest earlier run (.7, .6, .5 or .2), with the base URL normalized.

**Result: no regressions.** Four logs differ. All the differences are expected changes from batches 3–5, plus one probe route made stale by #429.

- **`_risks403` (44/44 PASS both times).**
  - #436/#437: What could go wrong shows "9 open" instead of 7 (the shared safety rows), and the tiers now include "Safety — plan this first".
  - #433: Jan 5 ask shows "Covers your plan" **once** (it was twice). Dec 23 ask shows "**Christmas week prices**" (premium true).
  - #441: the money figure moved from $947 to $946. That's a $1 rounding change from the new spent/expected sums; the budget, owed and steps are unchanged.
- **`_e2e`:** the Guests kit no longer shows the "Who's coming" eyebrow above "1 of 20 coming" (#421).
- **`_send401`:** 52/60. The 8 misses were all the `design` door. Since #429 (.7), `?parts=new` Make it yours is a part page, and the "Invite page message" row is under More → All five on one page. I updated the probe route (only the route, not the asserts). Rerun: **60/60** (`send401-rerun.log`, at 12:10 PM EST on .10).
- **`_wn`:** the What's New head is .9's entry.

Also expected, from the .7 partial: `_floors` shows design controls 20 → 23 (the 3 new palettes, #427). That's unchanged here.
