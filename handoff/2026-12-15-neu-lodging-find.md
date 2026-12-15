## STATE AT PUSH (12/15/2026 13:40, mid-work, not green, not built-verified)

Branch `neu-lodging-find`, from origin/neu-preview. Owner: "needs to be redesigned" (Lodging cockpit, step 2 of 5, Go look). Worktree was /private/tmp/claude-501/s/510490168880/scratchpad/lodging-find (hostv2/node_modules and node_modules symlinked from .../scratchpad/verify-money).

**Canvas board for this screen: YES, one exists.** Canvas `Xs2NMYKQ9LpKQv4iwF2nUv`, `project/LD1.dc.html` ("LD1 · Where everyone stays · go look"), dark and 390 wide only. There is NO light board and NO wide (1440/1180/820) board: flag to the owner that those need to be drawn in Claude Design. The board is saved at `hostv2/review-artifacts/lodging-find/board-LD1.dc.html`. LD2 (Weigh them), LD3 (On the books), TR2 (Add a place from a link) also exist and are not touched yet.

### Done
- BEFORE captured from an unmodified origin/neu-preview build, 5 steps x dark/light x 1440/390: `hostv2/review-artifacts/lodging-find/before/*.png` (find step has no prefix; others `town-`, `weigh-`, `pick-`, `booked-`). The find step at 1440 dark reproduces the owner's screenshot (wrapped "Go look 2 of 5", caps kicker, "The party", 60 percent empty).
- Composite BOARD | BUILT: `hostv2/review-artifacts/lodging-find/sidebyside-board-LD1-dark-390.png` (script: `hostv2/e2e/lodgingFindShots.spec.mjs`).
- Spec written, not yet watched red/green: `hostv2/e2e/theLodgingFindScreenIsRedesigned.spec.mjs` (4 sizes x 2 themes x 10 checks, project desktop only).
- Code written, NOT built or run: `hostv2/src/LodgingCockpit.jsx` (one-line step header on shared `.neu-light` dots in 44px keys; stayWords-driven venue line; calm venue notice card; `FindNeeds` (N of M, top 3, Show all N); `BroughtBack` panel with Remove + Put it back; shared `markRemoved/markRestored`), `hostv2/src/neu-lodging.css`, `src/lib/stayWords.js` (head/place/change/home), `src/lib/lodgingIntel.js` (parking reason no longer "the neighbors' problem").
- Tests updated to the new structure: `hostv2/test/whereEveryoneStaysInTheDepthLook.test.mjs` (dots test now reads `.neu-light`; the "scoped" test skips `@media`), `hostv2/e2e/theStayKnowsTheParty.spec.mjs` ("The party:" is now "The venue:" for a Birthday; still asserts the venue, the town and the Change the venue key).
- Pre-existing red (not mine): `whereEveryoneStaysInTheDepthLook.test.mjs` "on the books leads with the engine count" fails on origin/neu-preview too.

### Red / unfinished
- Red spec run in flight when this was pushed (against the OLD build, desktop project). Results go in docs/audits/2026-12-15_LODGING_FIND.md when it exists (not written yet).
- Not built: no `e2e:build` of the new code yet. Not done: AFTER captures and BUILT | REDESIGN composites, the other four steps' defect list, neighbors run, singleSourceRatchets run, the audit doc + INDEX.md row, Mobbin table (leaders scan was done: see "Leaders" below).
- The dome dot recipe (branch neu-dot-dome) is uncommitted in /private/tmp/claude-501/s/510490168880/scratchpad/dot-dome; dots here use `.neu-light.is-done|is-now|is-open`, which that recipe restyles, so nothing to merge yet. The spec compares dot structure hashes only if `e2e/everyStatusDotIsADome.spec.mjs` exists.
- Copy claims changed on purpose: "an hour away" and "most aren't refundable" had no backing in the app (no distance is computed, no refund data is held); now "can land far from the venue" and "some rates aren't refundable". `lodgingSpendGuard.spec.mjs` still asserts "venue address isn't set yet", "refundable", "hold".

### Leaders (Mobbin; the corpus returned none of Airbnb/Vrbo/Booking/Google Hotels/Hopper for these queries, so nearest leaders)
Upwork shortlist stage stepper with active-filter chips ([ee2030f5](https://mobbin.com/screens/ee2030f5-33a0-424a-82b1-5aab406136b9)), Klook hotel results with filter chips and one primary key ([flow](https://mobbin.com/flows/4bd78a36-4243-4649-965c-dfc478db5351)), Going saved filters ([0102d623](https://mobbin.com/screens/0102d623-c4b6-461a-a970-3b154af36619)), Fresha filter chips ([58000175](https://mobbin.com/screens/58000175-cdc6-488d-b28f-85ac34842327)). Properties: (1) criteria are one editable strip of chips with a count above the results; (2) one saturated primary key per view; (3) progress is a labeled stepper that never wraps; (4) saved items are a counted panel beside the results.

### Resume
```
cd <repo>/demo && git worktree add <path> neu-lodging-find   # then symlink node_modules + hostv2/node_modules from a checkout that has them
cd <path>/hostv2
uptime   # wait for 1-min load < 8
AUTH_BYPASS=false scripts/pwslot.sh npm run e2e:build
PWSLOTS=3 PWWORKERS=2 scripts/pwslot.sh npx playwright test e2e/theLodgingFindScreenIsRedesigned.spec.mjs --project=desktop --retries=0
LF_PHASE=after LF_STEPS=find,town,weigh,pick,booked PWSLOTS=3 PWWORKERS=2 scripts/pwslot.sh npx playwright test e2e/lodgingFindShots.spec.mjs --project=desktop --retries=0
```
(For the red proof, build origin/neu-preview first: `git stash`-free way is a second worktree at origin/neu-preview.) Then neighbors: e2e/*odging*, planListsMatch, theDesktopNextStep, `npx vitest run test/singleSourceRatchets.test.mjs`. Port 5233 was held by another agent's preview for a while; pwslot queues, do not set PW_*_PORT by hand.
