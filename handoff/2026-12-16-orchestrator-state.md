## 2026-12-16 orchestrator state (rewritten at the freeze, 7:40 AM EST; read this first; the TODOS section below is the ranked list)

This is the one document a fresh session needs to take over the parity and fixes work on `hostv2/`. Everything it names is on `origin`. If this file and a builder's handoff disagree, the newer commit wins; if a number here disagrees with a run you did, yours wins and you fix this file.

### Standing rules (the owner's, do not re-litigate)

- US English everywhere. Month-first dates. Pronouns: they/them unless stated.
- Surgical changes. Reproduce first, write the failing test, fix, watch it pass, red-proof the guard. "Fixed" means a test says so.
- A builder never scores its own work. An independent reviewer does, with its own worktree.
- Preview first: a clean merge onto `origin/neu-preview`, ONE clean build, and the ratchet tests (`singleSourceRatchets`, `theStatusWordsHaveOneSource`) pass. Smoke, regression and scoring come after. Never applies to `main`; never push `main`; never force-push.
- Single source of truth: `hostv2/test/singleSourceRatchets.test.mjs`. Counts only fall. `singleSourceBaseline.json` is never raised. No new hex. One list, one label, one count, one next step, each derived once.
- 8.0 ships to preview, the gap to 10+ is recorded. Safety, correctness, dead controls and false claims are still fixed.
- Selected = pressed in + 3px blue bar. Amber dot `#F0A12E` and ring `#B06400` stay. Light amber tile LABEL is plain tile ink (bold black), no hairline (owner 12/16). Lodging: typed share/deposit only, no lodging lookup. Flights: licensed lookup only (Duffel), no Google scraping.
- Side by side composites go in `hostv2/review-artifacts/<slug>/` as BOARD | BUILT before | BUILT after; boards are dark only.
- Secrets: never print, read, save or ask for a key or token. The Duffel key lives only in Render env as `DUFFEL_API_KEY`. Never read an `sb-...-auth-token`. The EIN belongs in the password manager.
- Safety on the live site: never submit a payment, enter a card, create an account, or click a final purchase/confirm/send/delete control. End-to-end checks only on a LOCAL build with the project's own test keys. The owner's signed-in Chrome is read-only.
- Never touch locked worktrees under `demo/.claude/worktrees`. Never bare `git stash`. Stage by name. Trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

### Where things are

- Preview: `origin/neu-preview` deploys to `https://events.noguessworksystems.com/hostv2-next/?neu=1` (about 5 min after a push). `?neu=1&demo=1` shows the demo bar (Seed makes 3 `demoqa-` events; the user taps Seed).
- Design canvas: artifact `Xs2NMYKQ9LpKQv4iwF2nUv`. Read by targeted read only (limit), never bulk. Parity map: `docs/audits/2026-12-12_CANVAS_CODE_PARITY.json`.
- Scripts that were only on one machine are now in `scripts/orchestration/`:
  - `merge-ship.sh <worktree> <origin-branch>`: gated merge onto preview. Refuses under 10 GB free, stops on conflict or build failure, runs ONE build and the ratchet tests, then pushes. It is not the Playwright suite; say so in every merge report.
  - `checkpoint.sh <worktree>`: WIP-commit a builder worktree to its own branch and push (no force, never preview/main).
  - `sweep.sh`: read-only report of scratch folders: LIVE / SAFE / KEEP / LINKED. Never delete without telling the owner.
  - Their paths are hard-coded to the scratchpad of the session that wrote them; edit `S=` first.
- Playwright only through `hostv2/scripts/pwslot.sh` (strict first-come queue, `PWSLOTS` slots). Never set `PW_*_PORT` by hand. Kill only your own servers by exact PID. A "task completed" notice means the launcher exited, not that the test passed: read the log.

### Landed on preview (all gated; build ok, ratchet green; NOT the browser suite). Preview tip at the freeze: `7f1e2e4e6`

Tonight, newest first: `7f1e2e4e6` should-click, `a6197fe9d` Day morning, `d23a6bd6e` splash full bleed + scaled mark, `a5707b687` playbooks, `b809446f9` accent ink, `d6b444672` weather pill, `e4540785e` amber label, `bd8a57e6f` rail scroll, `3a620719c` done-check no gloss, `62ab5c1ab` motion. Earlier: `1c2141beb` done mark and the one dot recipe (phone variant of `theDoneMarkIsADome` unexplained), `07f3c7adc` invite round 1, `dd8731fed` next-through, `721b043c0` amber ink, `7e960b67c` wide-canvas edges, `d970fc67b` mic and haptics (Samsung unverified), `36ee39135` small slices, `7f2c2259d` dark bottom lip, `e06bb1993` demo trips, `3da78477b` money round 2.

### Branch states at the freeze (every tip is on `origin`; "behind" = commits behind preview `7f1e2e4e6`)

MERGED (on preview; the branches are done, do not re-merge): `neu-motion-r1` 62ab5c1ab, `neu-done-no-gloss` 6bb75dd7e, `neu-rail-scroll` ed0b361ab, `neu-amber-icon` e4540785e (label only; the ICON is an open owner pick, A-F), `neu-wx-pill` ec8ff65b5, `neu-accent-ink` b809446f9, `neu-playbooks-r1` 7a6fb97ea, `neu-splash-edges` d23a6bd6e, `neu-day-morning` 480038123, `neu-should-click` a839872a0.

NOT MERGED (each has its own `handoff/2026-12-*-neu-*.md` on its branch):

| Branch | Tip | Behind | State | Before merging |
|---|---|---|---|---|
| `neu-key-names-work` | b5d9fc528 | 0 (preview merged in) | rule + classification + zero guard, 46 vitest pass; full census DONE on the first-fix build, not the zero change: container keys with work open 82 to 0, pages with two lit keys 21 to 2; NOT neighbor-clean | rebuild on the final code and rerun the census; explain 15 rows with work open and no lit key (11 Guests, Food at 1440, Vendors at 1440, retreat Budget at 390); neighbors `deskAfterMoneyAndPlan:199`, `eachPartHasItsPage:414` (venue, 7 viewports), `planListsMatch:435` (dark done check) not compared to a clean preview; open the crops; 5 owner calls |
| `neu-helpers-page` | fa18b57c1 | 78 | code + 15 unit tests; old build red 91 of 105 | browser green, neighbors, crops |
| `neu-hero-copy-fit` | 9b76c8000 | 78 | static only; 186 headlines cut at a word | read 30+ rendered headlines, browser run |
| `neu-compact-options` | 810bf2d8b | 78 | census test 4/4; no browser | measure old card height, 35% guard, crops |
| `neu-row-words` | ac1bab6b1 | 82 | unit red 2/3 then 3/3; no Playwright ever ran | run both specs |
| `neu-one-selected` | ddbb1a1ec | 82 | census test 3/3; no browser | selected-state spec red then green, crops |
| `neu-guests-r1` | 602543310 | 96 | `theGuestPanelIsInPlace` Seats x4 / Food x2 red | portal fix run, neighbors; do not merge until green |
| `neu-known-red` | a4facbe12 | 82 | docs + tests only; 271 entries from 28 of 772 spec files | wire into the gate; one full run to complete the list |
| `neu-venue-find` | 5dc02ed4c | 106 | HELD, NOT deployed; 90 neighbor failures unclassified | owner decides any deploy; independent re-audit |
| `neu-grp-money` | 9119526ea | 509 | abandoned | owner: drop |

Merge order matters where files overlap: `neuTokens.json`, `theme.js`, `neu-dot.css` (amber, accent, dots). Keep both sides; JSON must stay one line per theme, no duplicate keys.

### Known red (not new; do not claim a regression for these)

The owned list is `hostv2/test/knownRed.json` on `neu-known-red` (271 entries: 157 Playwright, 67 vitest, 47 jest, from 28 of 772 spec files at preview `07f3c7adc`), with `knownRedBaseline.json` and `scripts/checkKnownRed.mjs`. It is INCOMPLETE (744 spec files never ran) and is not wired into the merge gate. Largest causes: 26 vitest source-text pins, 25 one "Your plan" tile locator (inferred), 24 `aFinishedSectionGoesToTheNext` (may be a real defect: "risks part page not found"), 21 parts-vs-sections count, 17 vitest stylesheet doctrine.

Corrections to the older list: now PASSING, do not call them known red: `theHostChoosesTheInvite`, `theGuestsKitStaysInHostv2:49`, `planListsMatch`, `lightLipIsClear`. Red but missing from the older list: `theRegionSaysWhatItAsks:120`, `tripCopyLeak`, `theCalmHeroCountsWhatIsLate`, `everyCtaLandsOnItsFieldWithTheHalo`. Also red: `theDesktopNextStep:301`, `noSmallCapitalsOnTheBoard:72`, `typeParity`, `railSelectedIsClear`, `nothingIsUnreadableInLight`, `theSweepHoldsTheShell:128`, `theNewShellKeepsEveryFeature:191`, `seatingAndRainBaseline` (2, believed pre-existing, unconfirmed), `neuFoodParity` at 1024 and 390 (red on a clean preview too), `theShellAtIpadAndDesktopWidths:88`, `auditsIndexCheck` (duplicate rows), `theDoneMarkIsADome` phone variants (4, undiagnosed). Splash: `theSplashFitsWideScreens` is fixed by the scale (green).

### Owner decisions still open

Parts vs sections "N of M done"; Messages/Split status word; two-pane welcome; one word for amber; calendar Done placement; splash mark size and centering at 1920+; pulse 2.4 s (build) vs 2.8 s (canvas); Money split people list; returning visitors' splash; accent ink 4.2 vs 4.0 vs bar color; amber icon treatment (A-F); haptic durations about 3x the canvas FL1 `[8,40,8]`; photo viewer wrap vs stop; "Mark done" advance vs close; vendor focus view; blue/grey/green status ink on or off; all-inclusive trips keep exceptions-only food plan; 14 service styles at 390 (trim?); seven event types with no playbook (Product Launch, Town Hall, Training/Workshop, Award Ceremony, Networking Event, Wellness Retreat, Other); eyebrow "Open" vs key "Open" on one card; venue deploy (Render `ngw-events-api`, autoDeploy true; NOT deployed); whether to merge `neu-grp-money`.

### Not verified (say so, do not assert)

Samsung mic and haptics on a real device; the phone variant of the done-mark spec; the independent re-score after all the merges; Safari/WebKit; the Python 3.12 timing for the venue CPU-denial fix; unrendered small-slice graphics (ring, money bar, headcount bar); the BEFORE contact sheet for motion; 2-line `hostv2/playwright.config.mjs` change that arrived with the splash merge was never inspected.

### Machine traps (this Mac, arm64)

Shared `node_modules` may be x64: run `npm ci` in a worktree or link a known-good copy. Homebrew node can break (`libsimdjson`): use the default PATH node. No `timeout` binary. No `git grep \b`. Prefix production builds with `AUTH_BYPASS=false` and an empty OWM key. A deleted folder can break every worktree that links into it: check links before deleting. Disk went to 1 GB free once: `merge-ship.sh` now refuses under 10 GB.

### First moves for a fresh session

1. `git fetch origin`; confirm the preview tip equals the last landed commit above.
2. For each NOT MERGED branch in the table: read its own `handoff/2026-12-*-neu-*.md`, then run its named specs once through `pwslot.sh`, then gate-merge with `merge-ship.sh` only if neighbor-clean.
3. Do not start new builders until the queue is short; parallel Playwright is the bottleneck, not ideas.

---

## TODOS (added 7:00 AM 12/16; the single ranked list; the branch table above is older: where they disagree, this section and git win)

Tags: **(a)** code a builder can do now. **(b)** the owner decides. **(c)** needs a real device or a fresh independent scorer. Each item names its branch and the check that closes it.

### Landed on preview tonight (10 gated merges; gate = clean merge + ONE build + ratchet tests, NOT the browser suite)

`62ab5c1ab` motion, `3a620719c` done-check no gloss, `bd8a57e6f` rail scroll + whole-word tile labels, `e4540785e` amber label = tile ink, `d6b444672` weather pill in flow, `b809446f9` accent ink, `a5707b687` playbooks (stay types, service styles), `d23a6bd6e` splash full bleed + scaled mark, `a6197fe9d` Day morning rebuild, `7f1e2e4e6` should-click doors. Browser evidence exists per branch in its own handoff; none was re-run on the merged result.

### A. Finish what is in flight or parked (all (a))

1. **Lit key** (`neu-key-names-work`, b5d9fc528, pushed; NOT merged; the full census finished at the freeze: before 82 container keys and 21 two-lit pages, after 0 and 2, on the first-fix build only). DONE (unit level only): the 110 container-verb literals are classified in `docs/audits/2026-12-16_LIT_KEY_ZERO.md` (16 reachable as a lit key, routed through `partPath`/`litKeyFor`/`heroWorkKey` and deleted; 6 named exceptions in `hostv2/test/litKeyExceptions.json`; 89 not a key); the guard is now zero outside the exception list (baseline file deleted), red-proofed twice; 46 vitest tests pass. NOT RUN: a rebuild with the zero change, the AFTER browser census on that build (101 of 233 pages ran on the first-fix build: 0 container keys, 0 multi-lit pages; BEFORE had 82 and 21), neighbor specs (hero specs that pin "Open the list" need new expectations), the crops (never opened). Open: Guests page (couples and group, 1440) and the retreat Budget row (390) have work open and no lit key. Owner calls: rename "Open your invite" to "Send your invite" (six specs pin the old label); the calm-screen key (leave lit, show unlit, or say what is next); the Day builder's "Open the day" / "Open the day plan"; over-budget "Open the list" to "Trim the list"?; "Open your money" and "Open your rain plan" come from a ternary the census cannot see. Resume commands: `handoff/2026-12-16-neu-key-names-work.md` on that branch.
2. **Helpers page** (`neu-helpers-page`, fa18b57c1): code and 15 unit tests done; browser green run, neighbors, side-by-side crops not run. Check: `e2e/theHelpersPageMakesSense.spec.mjs` green; open the 1440 dark crop against the red capture.
3. **Hero copy** (`neu-hero-copy-fit`, 9b76c8000): `heroHeadline()` caps at 60 chars; 186 headlines are cut at a word with an ellipsis and nobody has read a sample: read 30+ rendered ones before merging. Browser steps unrun. Not built: centered card with left-aligned option rows; one lit key per card.
4. **Compact options** (`neu-compact-options`, 810bf2d8b): measure the old traveler card height, set `BEFORE_CARD_H` in `e2e/compactOptions.spec.mjs`, run the guard (>=35% shorter), crops, neighbors; apply the selected-state bar after `neu-one-selected` lands.
5. **Selected states** (`neu-one-selected`, ddbb1a1ec): run `e2e/everySelectedIsOneRecipe.spec.mjs` (red on preview, then green); crops; check the 19 deleted rules and round pucks (`.neu-bx-puck`, `.neu-dial-dot`) in a browser.
6. **Row words** (`neu-row-words`, ac1bab6b1): run `anUnansweredRowAsksItsQuestion.spec.mjs` and `makeItYoursHasItsPage.spec.mjs`; census still 57 placeholder literals (Date, Money, Food, Hiring, Guests, Venue, invite rules, vendor questions untouched): extend the shared `emptyLine` rule to them.
7. **Guests** (`neu-guests-r1`, 602543310): `theGuestPanelIsInPlace` (Seats x4, Food x2) is red (panel under the dialog layer; portal fix never run); neighbor regression was 326 passed / 9 failed before the merge; `theBoardPackageFollowUps:128` unclassified.
8. **Venue** (`neu-venue-find`, 5dc02ed4c): HELD, NOT deployed. 90 neighbor failures unclassified (`handlingTheVenueMyself` 49, `theVenueIsAskedOnce` 28, `aPlaceTypedOnTheInviteSavesLikeTheVenueSheet` 7, `tripCopyLeak` 4, own spec 2); own spec selector (`.ev-venue` is the old masthead); composites; independent security re-audit; Python 3.12 timing of the CPU-DoS fix unmeasured; branch is far behind preview.

### B. Gaps found tonight, not built (all (a))

9. **Couples meals** (from `docs/audits/2026-12-16_COUPLES_FOOD_WALK.md`): hotel shows "How it's sourced: Grocery · one-stop" with no kitchen; the budget sheet's "Food across the trip $0 / Meals on the trip, plan them" card ignores the stay (all-inclusive and cruise offer to plan included meals; touches the money graph); couples trips read "group dinner", "group meal", "at the house"; stay card intro says "hotel or room block" while the list says "hotel or resort".
10. **`tripCopyLeak`**: Couples and Group, 1440 and 390 (Couples 1440 also red on the base; "your vendors" in calendar, risks, help).
11. **Close transition**: closing a sheet or part is a hard cut; `motionContinuity` ("a sheet rises from the row that opened it") failed when it was in; the two `test.fixme` checks in `e2e/pageTransitionsAreOneRecipe.spec.mjs` are the bar. Also: BEFORE motion contact sheet never captured; 259 motion literals left; two `--ease-out` answers; no canvas rule for page transitions or haptics.
12. **Click scan** (`neu-should-click`): 5 high unlabeled icon controls unchanged; open: the 390 part-page step rows need a per-part target map, the 1440 venue address is inside a step value string, the header date door opens the events switcher by mouse only; scan comparison is approximate (8 of 9 cells, shallow).
13. **`theDoneMarkIsADome` on the phone** fails in both themes (the spec does not reach a part list on the phone); never diagnosed.
14. **`aFinishedSectionGoesToTheNext`**: 24 known-red entries ("risks" part page not found); may be a real product defect, not a stale test.
15. **Known-red checker** (`neu-known-red`, a4facbe12): not wired into the merge gate; only 28 of 772 spec files were run, so the 271-entry list is incomplete; run the full suite through `hostv2/scripts/checkKnownRed.mjs` once and extend the list by one reviewed edit.
16. **"Mark done" on a recorded budget** (the $6,500 is recorded but the step's row is still open).
17. **Reduced-motion tests** for the lit key and working dot had no red run and no red-proof; the green came from one pre-merge run.
18. **Splash**: the 700 to 1023 wide mouse case still has the 48px corner (recorded, unchanged); plain look at 1024+ without `?neu=1` unmeasured.

### C. Owner decisions (all (b))

19. **Icon on amber tiles**: C (dark glyph on an amber dome; reads amber, adds a second bead, 32px) or F (tile ink; neutral). Comparison: `hostv2/review-artifacts/amber-icon/comparison.png`. F undoes the owner's first request that the icon match the dot.
20. **Dot gloss**: do the blue, amber and grey dots lose their specular like the done check? Right now the check is the only flat one.
21. **One word**: "rain plan" vs "rain backup" across seven surfaces; should the phone line wear the amber light?
22. **Splash**: should a returning host in the main shell ever see it (the calm entry paints over it); the splash mark growth is now ruled: scale to >=45%.
23. **Two blacks for tile copy**: open tile `#16181C`, done tile `#2E3238`; one token?
24. **Carried from earlier**: parts vs sections "N of M done"; Messages/Split status word; two-pane welcome; one word for amber; calendar Done placement; Money split people list; returning visitors' splash; accent ink 4.2 vs 4.0 vs bar color; haptic durations (about 3x the canvas FL1 `[8,40,8]`); photo viewer wrap vs stop; "Mark done" advance vs close; vendor focus view; blue/grey/green status ink on or off; tabs and the bottom bar stay pressed-in with no bar?; round pucks take the bar or an exception?; 14 service styles at 390 (trim?); 7 event types with no playbook; eyebrow "Open" vs the key "Open" on part cards (the row-words builder recommends keeping "Open" as the state and renaming the key; earlier I recommended the reverse); venue deploy (Render `ngw-events-api`, autoDeploy true); merge `neu-grp-money` (3 days old, 427 behind) or drop it; all-inclusive couples keep an exceptions-only food plan; restaurant picks (typed list is the ceiling?); per-person food budget for cruise and all-inclusive; "Space" sheet says "Covered" while the helpers page says "Confirmed" (one word); day-before key "7 to ask" counts jobs, not people; same-named people with no guest record merge into one helper (confirm).
25. **Update the canvas**: pulse 2.4 s (owner ruling 12/16, canvas says 2.8), "Not yet" on rows (board MK3), the helpers strip and list (BX-space), the weather pill (no board draws it), reduced-motion lit key `animation:none`.

### D. Real devices and independent scoring (all (c))

26. **Samsung** mic and haptics (`?micdebug=1`); mid-range Android frame times; Safari 18, iOS back-swipe, WebKit project (not run on any branch tonight).
27. **Fresh independent re-score** of everything merged tonight: a scorer with its own worktree, never the builders. A builder never scores its own work.

### E. Process notes for the next session

- Playwright only through `hostv2/scripts/pwslot.sh`. Tonight's lost hours: a run that holds ports 5233-5288 without holding a slot makes every other run exit 98 and leave the queue; never kill a runner inside a slot (it orphans its vite preview servers); six orphaned preview servers from a finished worktree blocked slot 1 for 7 hours (check `lsof -iTCP:5333`).
- `PWSLOTS=3` (default) works; load stayed about 5 to 8 with three runs.
- Disk fell about 2 GB per 10 minutes while gating (each gate builds in a fresh worktree, about 690 MB); remove gate worktrees after each landing (clean, contained in preview, no links into them).
- A "task completed" notice means the launcher exited, not that tests passed: read the log, then confirm a merge by fetching the preview tip.
