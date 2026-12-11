## 2026-12-11 — neu-brought-not-bought: a line someone else brings is not a buy step

- Owner's phone 12/11 5:58: "Does the plan say that beer is missing because it was assigned to a helper".
- Cause: per-item buy steps (playbookTasks, nextUpcomingTask) only checked that a purchase was on the food list. A brought line stays on the list ($0, the bringer's name), so the host was still asked to buy it. That covered a named helper (foodOwner) and the Watch Party default "Host feeds, guests bring drinks".
- Fix: both builders skip lines hostBuysLine says are not hers, the same rule the left-to-buy count already reads. "I'll get it myself" (foodOwner false) puts the buy back.
- Pinned by src/lib/__tests__/aBroughtLineIsNotABuyStep.test.js (fails on the old code: helper case and default case).
