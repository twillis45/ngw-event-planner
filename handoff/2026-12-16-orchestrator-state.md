## 2026-12-16 orchestrator state (written 3:15 AM EST; read this first)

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

### Landed on preview (all gated; build ok, ratchet green)

`4e993290d` splash wide, `3da78477b` money round 2, `e06bb1993` demo trips, `7f2c2259d` dark bottom lip, `36ee39135` small slices (2% floor), `d970fc67b` mic and haptics (Samsung unverified), `7e960b67c` wide-canvas edges, `721b043c0` amber ink, `dd8731fed` next-through, `07f3c7adc` invite round 1, `1c2141beb` done mark and the one dot recipe (phone variant of `theDoneMarkIsADome` unexplained).

### Open branches (state at checkpoint; every one is pushed to `origin`)

| Branch | What | State | Before merging |
|---|---|---|---|
| `neu-amber-icon` | light amber label = tile ink, no hairline; icon candidates A-F | red proven on old build; label change committed; green run and crops not done | green run, `everyDotIsTheOneDot`, crop read; icon choice is the owner's |
| `neu-rail-scroll` | tile list jumps to top on open; "Messages" wraps mid-word; one focus helper + census | local fix written; specs written; no green run | green run, neighbors, crop |
| `neu-wx-pill` | weather pill in flow on desktop, amber needs-you, shorter copy | code and spec written, nothing run | red then green, composites |
| `neu-splash-edges` | splash square and edge to edge on desktop and widest | spec written, no CSS yet, nothing measured | measure first |
| `neu-day-morning` | rebuild The Day morning screen against TD4/TD3/TD5-D | audit and spec in progress | phase 1 pushed first |
| `neu-row-words` | one rule for empty-state row words ("Not yet") + ratchet | in progress | exhaustive census |
| `neu-helpers-page` | helpers grouped by person; headline cannot say "All covered" over unconfirmed helpers | code + 15 unit tests; no browser run | red run, crops |
| `neu-key-names-work` | lit key names the next work, not the container | 23 unit tests, ratchet 112 to 111; no browser run | browser census |
| `neu-one-selected` | one selected-state recipe + census | in progress | audit |
| `neu-compact-options` | long option lists compact (allergies/diets) | in progress | audit |
| `neu-hero-copy-fit` | hero headline length rule + census | in progress | audit |
| `neu-known-red` | one owned list of known-red tests that can only shrink | in progress | needs one clean full run on preview |
| `neu-accent-ink` | light selected ink `#1D68BE` (4.21:1, owner-accepted sub-4.5) | WIP pushed; merged with preview; green run not done | Playwright green run |
| `neu-motion-r1` | one page-transition recipe, tile press, census | 8 commits; the sheet-close transition breaks `motionContinuity` ("rises from the row that opened it"); revert it if still red | gate spec + neighbors |
| `neu-guests-r1` | guests deep dive, meal default Standard (default already on preview) | merging preview + next-through; neighbor specs not green | do not merge until green |
| `neu-should-click` | `<Ref>` recipe, doors for plate rows | not neighbor-clean; baseline classification queued | classify every red against a clean preview |
| `neu-playbooks-r1` | stay types (9), service styles (14), no-kitchen reader | selected stay not lit, hero key lie, picker unseen, no real BEFORE | see its handoff |
| `neu-venue-find` | venue by name or pasted site, worldwide | security fixes pushed; 90 neighbor failures unclassified | independent re-audit; owner decides any deploy; NOT deployed |
| `neu-grp-money` | half-done, 427 behind preview | abandoned? | owner decides |

Merge order matters where files overlap: `neuTokens.json`, `theme.js`, `neu-dot.css` (amber, accent, dots). Keep both sides; JSON must stay one line per theme, no duplicate keys.

### Known red (not new; do not claim a regression for these)

Playwright: `theDesktopNextStep:301`, `noSmallCapitalsOnTheBoard:72`, `typeParity`, `neuOpensAndAnswer` GA10, `moneyHasOneOwner:90`, `theStoreHeaderAndTheCart:157`, `theDepthLookIsAccessible:21`, `theNavigationPackage`, `theSweepHoldsTheShell:128`, `theNewShellKeepsEveryFeature:191`, `everySheetKeepsTheCohesionRules`, `nothingIsUnreadableInLight` (red on base too), `groupMoneyA` RK4, `aFinishedSectionGoesToTheNext`, `everyPartSaysWhy:57`, `theGuestsKitStaysInHostv2:49`, `seatingAndRainBaseline`, `doneLooksDone` D1/D3, `everyTapIsFortyFourSquare:272`, `everySurfaceSaysTheSame` S2, `railSelectedIsClear`, `everyCtaLandsOnItsFieldWithTheHalo` x29, `tripCopyLeak` (couples 1440 also fails on the base commit; the base build was not confirmed to match its source), `theCalmHeroCountsWhatIsLate`. Vitest: `gradientDoctrine` (2), `everyBarReadsTheBarToken` (1). `auditsIndexCheck` fails on the base for duplicate/missing index rows. Jest: 35 suites fail identically on preview. The owned list is being built in `neu-known-red`.

### Owner decisions still open

Parts vs sections "N of M done"; Messages/Split status word; two-pane welcome; one word for amber; calendar Done placement; splash mark size and centering at 1920+; pulse 2.4 s (build) vs 2.8 s (canvas); Money split people list; returning visitors' splash; accent ink 4.2 vs 4.0 vs bar color; amber icon treatment (A-F); haptic durations about 3x the canvas FL1 `[8,40,8]`; photo viewer wrap vs stop; "Mark done" advance vs close; vendor focus view; blue/grey/green status ink on or off; all-inclusive trips keep exceptions-only food plan; 14 service styles at 390 (trim?); seven event types with no playbook (Product Launch, Town Hall, Training/Workshop, Award Ceremony, Networking Event, Wellness Retreat, Other); eyebrow "Open" vs key "Open" on one card; venue deploy (Render `ngw-events-api`, autoDeploy true; NOT deployed); whether to merge `neu-grp-money`.

### Not verified (say so, do not assert)

Samsung mic and haptics on a real device; the phone variant of the done-mark spec; the independent re-score after all the merges; Safari/WebKit; the Python 3.12 timing for the venue CPU-denial fix; unrendered small-slice graphics (ring, money bar, headcount bar); the BEFORE contact sheet for motion; 2-line `hostv2/playwright.config.mjs` change that arrived with the splash merge was never inspected.

### Machine traps (this Mac, arm64)

Shared `node_modules` may be x64: run `npm ci` in a worktree or link a known-good copy. Homebrew node can break (`libsimdjson`): use the default PATH node. No `timeout` binary. No `git grep \b`. Prefix production builds with `AUTH_BYPASS=false` and an empty OWM key. A deleted folder can break every worktree that links into it: check links before deleting. Disk went to 1 GB free once: `merge-ship.sh` now refuses under 10 GB.

### First moves for a fresh session

1. `git fetch origin`; confirm the preview tip equals the last landed commit above.
2. For each open branch: read its own `handoff/2026-12-*-neu-*.md`, then run its named specs once through `pwslot.sh`, then gate-merge with `merge-ship.sh` only if neighbor-clean.
3. Do not start new builders until the queue is short; parallel Playwright is the bottleneck, not ideas.
