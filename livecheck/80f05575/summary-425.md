# #425 live check — v2026.12.02.1 / 80f05575 (batch of small fixes)

Live at 1:24 AM EST, Dec 2. Signed out, made-up past plan (`E2E_TEST_`), TZ America/New_York, every non-GET aborted. Probe: `livecheck/fix-425.cjs`.

**Result: 24/24** (390/1194/1440/1920 × default, `?shell=new`, `?shell=new&parts=new` × empty, real). No page errors and no POSTs.

| Check | Result |
|---|---|
| After → "How many came?" left empty → Record it | Toast "Add a count.", nothing recorded (no `reconciled` entry), no "Turnout recorded", field stays. 12/12 |
| Type 2 → Record it | Recorded ("Recorded — No Guesswork learns from the real number."), "Turnout recorded" shows. 12/12 |
| What's new | "Version 2026.12.02.1 (80f0557)", headed "Your note to guests says the time the same way your page does" (Dec 2 · 1:14 AM EST), 2 bullets. ok at 390 and 1194 |

Not checked live:
- **The note's time wording** ("2:00 PM, dinner at 3:00 PM"). In this app the host-visible spot is the trip "Getting here" card, which my made-up dinner plan doesn't reach. It is covered by `oneTimeLineEverywhere.test.js`.
- **The sourced budget's whenChoice gate** (Watch Party soda only with "Dry / family-friendly"). Unit-tested.

The full pass on 80f05575 is running.

## Follow-up (parent's focus list), 1:45 AM EST
- **Tag:** `v2026.12.02.1` → 80f05575 (GitHub tags API and the local fetch). The previous build e6dc1165 is tagged `v2026.12.01.17`, which matches the app's own label. It was called ".16" in the brief; 330764f3 is .16.
- **#413, the note's time wording, now checked live.** I used a Thanksgiving plan with startTime 15:00, startTimeMeans serve and arrivalLeadMin 60. Guests → Your invite → "The message they get" reads "Sunday, December 20 · 2:00 PM, dinner at 3:00 PM" in all five voices (As written, Tighter, Warmer, Playful, Formal). "The page they open" (the guest page iframe) reads the same line. No "(dinner at" appears anywhere. Checked at 390 and 1440 in the default shell, and at 1194 under `?shell=new&parts=new`. Screenshot: `note413/note-390.jpg`.
- **#420, sourcedBudget: not reachable live.** No shipped surface calls `sourcedBudget` at 80f05575. hostv2's money ask reads `budgetCopy`/spend, hostv4 doesn't import it, and `engineReachesTheShippingShell.test.js` lists it as "built for the next host shell, not wired yet". The change is covered by `theSourcedBudgetCountsWhatIsShown.test.js` only (103/103 per the PR).
- **#414 (one time per release).** What's new heads the new entry "Dec 2, 2026 · 1:14 AM EST", the build's own stamp. The Pages deploy went live at 1:24. Whether the time holds steady once the next release tags is a check for when #408 lands (see `wn`).
- **#418:** test-only.
