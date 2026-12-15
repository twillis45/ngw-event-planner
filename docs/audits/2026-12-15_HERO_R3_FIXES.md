# Hero fixes from dead ends audit round 3: F-R3-1, F-R3-2, F-R3-3

Branch `neu-hero-r3-fixes` (origin/neu-preview plus `neu-dead-ends-audit-r3`). Owner rules (12/15/2026): "I want no dead ends and the hero has to be honest with the rest of screen." and single sources: every fact the screen shows comes from one function every surface reads. Local e2e build only; nothing sent, paid or deleted.

## What was wrong and what changed

| Finding | Cause | Fix (one source) |
|---|---|---|
| F-R3-1 "Nudge the 8 who haven't replied." had only a stepper and chips | `editorKindFor` gave every `guests`-domain ask the headcount editor; the nudge ask is `guests`-domain (same cause as the seat fix `014ce185f`) | `isNudgeAsk` (route `focusField: 'rsvp-nudge'`) in `src/lib/heroEditor.js`; the ask has no editor, so its route key is the door. The key is the existing route: `onCta` calls `openNudge()`, the same function the rail and Guests part use. Label "Open the nudge" is `ctaLabelFor` / the `nudge` target in `src/lib/stepTarget.js`. Count text ("0 of 8 invited have answered") is unchanged and still comes from the Guests part's own reader. No third route. |
| F-R3-3 calm hero "Quiet until Dec 17. All quiet" over "14 late" | The calm gate (`calmVetoFor`) counted late rows by its own rule (`taskWindowClosed` over `event.timeline`); the tile, rail and Calendar read `calendarLate` | `lateItems()` in `hostv2/src/neuMode.js` is the list, `calendarLate()` its length, `queueLate()` the one place that counts late asks. The gate reads `lateRows` (the same list). A late row now vetoes calm, the hero says "N late" (owner ruling, was "N things are past due"), and the late rows are listed. Priority order untouched. |
| F-R3-2 "Plan parts 8 of 8" over an open seat or nudge ask | The Guests part (`headcount`) was handled once a count existed; the seating and reply-nudge raises never reached the ledger | `phaseProgress` reads the same two surface raisers the hero's queue reads (`SURFACES` `seating`, `rsvpchase`). An open raise keeps the part open (routed to the raise's own route, `raisedBy` set). `raisedBy` parts are skipped by `pickCue` and by `eventPlan`'s phase-row loop, so the ask is still raised once, by its surface, and ranking is unchanged (a first attempt without that skip made the hero say "Add who's coming." then "How much do you want to spend?": caught by the seat specs). The strip now reads 7 of 8 over the open ask. |

## Spec defects fixed (stated, per the rules)

1. `src/lib/__tests__/calmNeverOverOverdue.test.js`: one source ratchet pinned the gate to its own rule (`overdueCount: overdueShown`, `taskWindowClosed`). That pin is the divergent derivation, so it now pins `lateRows` over `lateItems(calendarItems(event).items)` and keeps its "not `upNext`" guard. The two label assertions changed from "N things are past due" to "N late" (owner ruling 12/15: "N late" wording).
2. `hostv2/e2e/everyAskHasADoor.spec.mjs`: the `rsvp-nudge` case had no `cta`, unlike the seat cases. In the default look the primary action sits in the top bar, outside the hero card, so the detector found no candidate. Added `cta: /open the nudge/i`. No assertion weakened.

No other assertion was edited. `[def 6] calm hero` skips when the hero is not calm (`test.skip(!calm)`): once fixed it skips, it does not go green. A new spec asserts the fix directly (below).

## Checks

New, each red then green:

- `src/lib/__tests__/heroEditorNudge.test.js` (3): 2 red before, 3 green after.
- `hostv2/test/theCalmGateReadsTheOneLateCount.test.mjs` (4): 3 red before, 4 green after.
- `src/lib/__tests__/partsLedgerReadsTheOpenGuestAsks.test.js` (5): 2 red before, 5 green after (the fifth guards the `pickCue` skip; it was added after the e2e regression and was not watched red on its own).
- `hostv2/e2e/theCalmHeroCountsWhatIsLate.spec.mjs` (2, 1440 and 390): the hero is not calm over late rows, says N, N equals the Calendar's N, "Everything else can wait." is absent. Red on the unfixed build 2 of 2, green 2 of 2.

Audit specs (Playwright `--project=desktop`, `--retries=0`, through `pwslot.sh`):

| Finding | Red (HEAD, unfixed build) | Green (this branch) |
|---|---|---|
| F-R3-1 rsvp-nudge cells | 4 of 4 | 0 of 4 |
| F-R3-2 `[def 6]` strip cells | 3 of 3 (seat, seat-one, rsvp-nudge) | 0 of 3 |
| F-R3-3 `[def 6]` calm hero | 1 red | skips (hero no longer calm); covered by the new spec, 2 of 2 green |

Run of everyAskHasADoor, everySurfaceSaysTheSame, theSeatAskHasADoor, heroTellsTheTruth, theDesktopNextStep, aShortLandscapeFitsEveryAsk and the new spec: 263 passed, 3 failed, 1 skipped. The 3 failures are `everySurfaceSaysTheSame` S2 count at 1440, 1180 and 820: "Next step says Plan parts 7 of 8, Your plan says 3 of 12 sections done". That is F-R3-5 (see below). None of the failing names is on the known-red list; the known-red specs that are in this run (theDesktopNextStep) passed here.

Unit: jest 26 failed suites / 37 failed tests before and after (the same 26 suites, measured on the pre-change commit), the passing count rose by 1 (19,749 vs 19,748; the new files are in the green count only from the second run). Vitest in hostv2: 148 failure lines before and after, same names, only timings differ.

## noHeroDeadEnds.spec.mjs

Not tightened. Line 46 counts any visible button in the hero card. Excluding steppers and chips is a one-line change, but it would also fail every ask whose answer IS a stepper (Add who's coming, Confirm final guest count, the budget options), which are legitimate in-place answers. Telling answer asks from go-there asks needs the `kind` declaration `everyAskHasADoor` already carries, so the right move is to retire the old spec into that one. Owner call.

## Seen, not changed

- F-R3-5 (parts vs sections, "7 of 8" vs "3 of 12 sections done"): units differ; needs an owner ruling. After F-R3-2 the strip reads 7 of 8, so the two numbers are still different units, as before.
- The aside under the nudge ask still says "Nothing else is waiting." while the "Waiting on others" tile says "8 replies". The tile is the ask itself, so it is arguably consistent; flagging it.
- `[def 6] calm hero` skipping instead of passing is a weakness of the audit spec (above).
- The old "N things are past due" wording was removed from `exhaleGate` (now "N late"); the tab title and the "next" bar read the same label.

## Screenshots opened

`hostv2/review-artifacts/hero-r3-fixes/`: `red-rsvp-nudge-D-neu-dark.png` (1440 dark, before: stepper, 20/40/80 chips, "8 of 8" strip, no door), `after-rsvp-nudge-D-neu-dark.png` (after: lit "Open the nudge", Guests key lit, strip "7 of 8" with one amber bead), `after-rsvp-nudge-P-neu-dark.png` (390 after: "Open the nudge" and "7 of 8"). The 390 before shot exists (`red-rsvp-nudge-P-neu-dark.png`) and was not opened. The calm hero with late rows was asserted by the new spec; no screenshot of it was opened.

## Not verified

- Seat and nudge keys on a real iPad or phone; the live site.
- The late-rows list in the hero (the `data-overdue-here` block) was not looked at on screen, only asserted for text and count. Rows from the Calendar that are not timeline tasks (vendor follow-ups, deposits, stay dates) open the Calendar sheet; timeline rows open the checklist step.
- Generalizing F-R3-2: only the Guests part reads its surface raises. Other parts (budget, food) that have raises were not changed; whether they can also say "handled" over an open ask was not measured.
- Playwright runs started at load 6.7 to 10 (rule: under 6); builds started under 8.

## Owner calls

1. F-R3-5 units (parts vs sections).
2. Retire or tighten `noHeroDeadEnds.spec.mjs`.
3. Confirm "N late" over the old "N things are past due" everywhere the calm veto speaks (applied per the 12/15 ruling).
4. Whether the aside should say "Nothing else is waiting." while a nudge ask is the hero.
