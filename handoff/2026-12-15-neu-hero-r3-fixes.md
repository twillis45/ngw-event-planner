## December 15, 2026: hero fixes from dead ends round 3 (branch `neu-hero-r3-fixes`)

Owner rules: "I want no dead ends and the hero has to be honest with the rest of screen." and single sources. Record: `docs/audits/2026-12-15_HERO_R3_FIXES.md`.

**What moved.**
- F-R3-1: "Nudge the 8 who haven't replied." no longer draws a headcount editor (`isNudgeAsk` in `src/lib/heroEditor.js`); its lit key "Open the nudge" runs the same `openNudge()` the rail uses.
- F-R3-3: the calm gate counts late rows from one list, `lateItems()` in `hostv2/src/neuMode.js` (`calendarLate` is its length, `queueLate` counts late asks). A late row vetoes "All quiet" and the hero says "N late" (was "N things are past due").
- F-R3-2: the Guests part of the plan-parts ledger stays open while the seating or reply-nudge raise is open (`phaseProgress` reads the same `SURFACES` raisers as the hero). `raisedBy` keeps `pickCue` and `eventPlan` from adding a second row for it.
- Two spec defects fixed and stated in the doc (`calmNeverOverOverdue` source ratchet and wording; the `rsvp-nudge` case in `everyAskHasADoor` had no `cta`).
- New: `heroEditorNudge`, `partsLedgerReadsTheOpenGuestAsks`, `theCalmGateReadsTheOneLateCount`, `theCalmHeroCountsWhatIsLate.spec.mjs`.

**Measured.** Red (unfixed build) 10 cells; green 0 for the nudge, strip and calm cells. The six audit specs plus the new one: 263 passed, 3 failed (`everySurfaceSaysTheSame` S2, F-R3-5), 1 skipped (`[def 6] calm hero` skips once the hero is not calm). Jest and vitest failing sets unchanged from the base.

**Open.** F-R3-5 (parts vs sections units) needs an owner ruling. `noHeroDeadEnds.spec.mjs` not tightened (it would fail legitimate stepper answers). Seats and nudge on a real device not checked.
