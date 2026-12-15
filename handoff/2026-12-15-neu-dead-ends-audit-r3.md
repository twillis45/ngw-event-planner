## December 15, 2026: dead ends audit, round 3 (every ask has a door; one source per fact) (branch `neu-dead-ends-audit-r3`, audit only)

Owner rules: "I want no dead ends and the hero has to be honest with the rest of screen." and "remember single sources. we shouldn't be pulling the same answers from different places." Record: `docs/audits/2026-12-15_DEAD_ENDS_AUDIT_R3.md`. No product code changed; two new specs only.

**What moved.**
- Two new definitions of a dead end: def 5 (a hero or ask names a job and offers no control that goes where the job is done; a stepper, chips or Done do not count) and def 6 (hero text disagrees with the aside, rail or tiles, extended to counts and to "all quiet" over "N late"). Def 7 was added mid-audit: two sources for one fact.
- `hostv2/e2e/everyAskHasADoor.spec.mjs` presses every ask's controls and asserts one of them goes somewhere or advances the job. 16 asks at 4 viewport/look combos, plus def 6 checks and an in-spec red-proof (the detector flags a hero whose doors were removed, and one that offers only a button that does nothing).
- `hostv2/e2e/everySurfaceSaysTheSame.spec.mjs` reads door keys, the progress count and the next-up pointer from Next step and Your plan at 1440, 1180, 820 and 390 and asserts one value, plus a source check that nothing re-derives a key word after `keyWord()`.
- Red state measured on `e6520e84f`, green on `bc50b7b82` (origin/neu-preview with `neu-seat-dead-end`, `neu-one-plan-list` and `neu-single-source-sweep`). Results are in section 4 of the audit.

**Still open on origin/neu-preview (green build, measured).** The RSVP nudge ask ("Nudge the 8 who haven't replied.") still offers only the headcount stepper and chips at every viewport (F-R3-1). The Next step strip says "Plan parts 8 of 8" while Your plan says "3 of 12 sections done" (F-R3-5). The strip says all parts handled over an open seat or nudge ask (F-R3-2). A calm hero ("Quiet until Dec 17. All quiet") sits over a Calendar that says "14 late" and "Nothing else is waiting." (F-R3-3; the seed's late items are vendor timeline tasks).

**Traps.**
- The default look puts the ask's primary action (for example "Mark as paid", "Open seating") in the top bar, outside the hero card. A detector that scopes to the card misses it; a case can name its action (`cta`).
- A seed that sets `tables:[{guestIds}]` does not seat guests. Seating is `guest.table`. Rounds 1 and 2 never reached the seat ask because of this.
- A vendor seed without `coiStatus:'n/a'` raises "Ask X about insurance" over the ask you meant to reach.
- Not reached: vendor conflict, catering count, vendor confirm and reconfirm, flights. Food and shopping asks outrank them at 1 to 3 days, and the hero is calm at 10 and 20 days. Round 4 needs a seed that answers the food and shopping timeline first.
- The crawl reached 0 of the 52 screens round 2 left unreached by round 2's title rule (58 of 110 before and after). By hand two more were reached and pressed (the calm entry and "See what's below").
- pwslot waits for a slot behind other sessions; a run with no summary line did not run. One run found port 5233 taken by another session's preview; retry.

**QA.** Nothing run on a real iPad, phone or the live site. Chips and steppers were pressed in the detector, not asserted against the real guest count. The cause of F-R3-0 and F-R3-1 (`renderEditor` choosing the headcount editor for domain `guests`) was read from source, not proven.

**Files.** `hostv2/e2e/everyAskHasADoor.spec.mjs`, `hostv2/e2e/everySurfaceSaysTheSame.spec.mjs`, `docs/audits/2026-12-15_DEAD_ENDS_AUDIT_R3.md`, `docs/audits/INDEX.md` (one row), `hostv2/review-artifacts/dead-ends-audit-r3/` (seed library, matrix, crawl and coverage scripts, small JSON data, seven screenshots).
