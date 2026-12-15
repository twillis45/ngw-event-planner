## FINAL STATE (12/15 evening): F-R4-1 fixed and GREEN (139 passed, only the 3 known S2 red); 110 of 110 accounted (66 measured, 36 recipe not run, 8 reasoned); G3 crawls OPEN; F-R4-2 open. Full table: docs/audits/2026-12-15_DEAD_ENDS_AUDIT_R4.md. The sections below are the earlier state at the first push.

## STATE AT PUSH (12/15 13:40, branch neu-dead-ends-r4, from origin/neu-preview 33d439c95)

**Done**
- G6 baseline on the unchanged build: 69 of 69 `everyAskHasADoor` ask cases pass (seat, seat-one, rsvp-nudge x4 looks; parts strip x3). `everySurfaceSaysTheSame` S2 count x3 is the known owner call. The calm-over-late test SKIPPED (seed no longer reaches calm at +10), so it is NOT verified; the spec now reads +10/+20/+60 and fails if none is calm.
- G2 seeds in `hostv2/review-artifacts/dead-ends-audit-r4/scripts/zzR4Seeds.mjs`; matrix results in `data/matrix/`. Reached as the hero: lodging, diet, rain, flights (`r4-flights-late`: "<guest> lands after the event starts."), vendor-confirm (Contracted caterer, "Confirm your caterer."), reconfirm (same seed at +3, "Reconfirm your caterer."). NOT the hero on the current build: conflict ("Untangle your vendors.") and catering-count ("Fix the catering count."), see below.
- G1: `scripts/r4coverage.mjs` machine count: **66 of 110 accounted for** (58 by crawl, 8 by recipe = the 8 settings screens), 44 unaccounted, 0 reasoned. `data/reasons.json` not yet written.
- G4: `e2e/everyDragAndHoldHasATap.spec.mjs` written (inventory guard, scanner red-proof, hold key-path source checks). NOT RUN yet. One (b) in it: HoldToConfirm swallows a bare assistive click; AllSectionsSheet long-press hand-off has no tap alternative.
- G5: `everyAskHasADoor.spec.mjs` has the declared-answer allow-list, a red-proof test, and 44px target cases. NOT RUN after the edit.

**Red / unfinished**
- FINDING F-R4-1 (def 6/7, class (a)): the engine ranks conflict and catering-count FIRST (`eventPlan().nextActions[0]`), but `HostShellV2.jsx` ~6109 `isVendorConfirmAction` matches on route shape (vendorId and no vendorSection), so `queueRanked` (~6177) drops them. Screen then says "All quiet" / "Plan parts 9 of 9" over a critical conflict. The RED run for the new `vendor-conflict` and `catering-count` cases is QUEUED, not read.
- HELD FIX (not applied; apply only after RED is recorded): in `HostShellV2.jsx` line ~6109 change to `const isVendorConfirmAction = (a) => !!(a && a.route && a.route.vendorId && !a.route.vendorSection && !['conflict', 'catering-count'].includes(a.askKind));` Check the 15932/15950 uses (settle card copy) still behave. Then rebuild and re-run for GREEN.
- (b) owner: `r4-vendor-confirm` with an Inquired (not booked) caterer shows Plan parts 8 of 9 with a calm hero; this is the ruled 2026-07-18 demotion.
- Not started: G3 crawls (`scripts/crawlchain.sh`, 12 configs), the remaining 44 screens' recipes or reasons, tap-target CSS fix (only if the 44px cases are red), the R4 audit doc, the INDEX.md row.

**Resume (from the worktree; copy scripts into e2e first, they are not committed there)**
```
cd hostv2
cp review-artifacts/dead-ends-audit-r4/scripts/zzR4{Seeds,Kit,Matrix,Walk,CrawlKit,Crawl,Probe}*.mjs e2e/ 2>/dev/null; cp review-artifacts/dead-ends-audit-r4/scripts/zzR3Seeds.mjs e2e/
# uptime must be < 8, then ONE build:
AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
# the queued RED run (conflict, catering-count, confirm, reconfirm, flights, gesture guard, 44px, calm):
PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/everyAskHasADoor.spec.mjs e2e/everyDragAndHoldHasATap.spec.mjs --retries=0 --project=desktop --reporter=line -g "vendor-conflict|catering-count|vendor-confirm|vendor-reconfirm|flights|PART|stepper|44px|calm hero"
# coverage count:
node review-artifacts/dead-ends-audit-r4/scripts/r4coverage.mjs
# crawls (one config at a time): scripts/crawlchain.sh (edit the S= path inside run4.sh and crawlchain.sh to your scratchpad)
```
`scripts/run4.sh` retries while another agent's server holds a slot's ports. Safety rules unchanged: never press pay, send, delete or sign-out; holds are counted by label only.
