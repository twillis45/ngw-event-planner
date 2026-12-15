## December 15, 2026 (midday update, 12:45 PM): where the 12/13 to 12/15 session stands, what is live, what is in flight, the process changes, and the traps (session entry; no branch of its own, docs only)

Written by the session that ran the flights, money, calendars, Pass, lodging, dead-end, hero-honesty, backup, bar/pulse and test-infrastructure work. Read this first, then the per-branch
entries and `docs/audits/INDEX.md`. Everything was checked against git and the live site on 12/15/2026 between 3 AM and 7 AM EST unless marked "not verified". It replaces the 3 AM version of this file.

### Process changes the owner ruled today (read before doing anything)
- **Preview before scoring (owner, 12/15 6:44 AM: "lets push some of the testing to after live preview I want to see it before all of the testing and 8 threshold work").**
  Flow for `neu-preview` only: the builder finishes with its own red-then-green checks; the orchestrator merges onto current preview, builds once, runs the builder's new specs plus
  neighbors, compares failing NAMES with the known list, and pushes fast-forward; the owner looks; THEN the independent score and the full regression run, and a low score reopens fixes
  on work that is already live. Never applies to `main` or production. Known-bad items (data loss, leaks, contrast failures, false claims) are not pushed even to preview. Say in the
  report what was not yet scored. (Memory: `feedback_preview_before_scoring`.)
- **"Do recommended" on open decisions (owner, 12/15):** my recommendations stand as decisions (listed under rulings). Memory: `project_decisions_12_15`.
- **Machine limits.** 14 cores, 36 GB, swap about 9 of 10 GB used. On 12/15 about 4 AM, load hit 297 (26 simultaneous vite builds, 18 Playwright runners) after agents were told to use more slots.
  Now: poll `uptime` in the foreground until the 1-minute load is below 8 before any build; ONE build at a time (a machine-wide build gate now exists in `hostv2/scripts/pwslot.sh`, but a bare
  `npm run e2e:build` bypasses it); Playwright only through `hostv2/scripts/pwslot.sh`; `PWSLOTS=4 PWWORKERS=2` while load is below 6, `PWSLOTS=2` above 8. Do not run more than about six agents at once.
- **Usage limit.** The owner's weekly limit was hit at about 3:53 AM (reset 5 AM) and stopped five agents mid-run; their worktrees were intact and they resumed with SendMessage. Push branches
  often so a stall never costs work.
- **Permission prompts.** Two agents had a tool call denied (owner declined by mistake). A session cannot approve a prompt for the owner; ask the agent to retry the same call.

### Live now
- **Preview (`origin/neu-preview`)**: see the last line of this section for the head at the time of the final edit. Deployed to https://events.noguessworksystems.com/hostv2-next/?neu=1 by GitHub Actions (about 4 to 5 minutes).
  Check a deploy by: the run for the pushed SHA (the first poll can return the PREVIOUS commit's run), read the live index, take `assets/index-*.js`, curl every hashed lazy file (`name-xxxxxxxx.js/.css`;
  use `while read -r f` in zsh), and grep the new code in the lazy chunk it lives in (the main script alone may not contain it).
- **Production (`main`) has none of this.** `main` is about 600+ commits behind preview. Render deploys from `main`.
- **Shipped 12/14 to 12/15, newest first:**
  - Hero headline size (`neu-hero-size`, merged `59940fb33`): the Next step headline steps down with its length by character tiers (`hostv2/src/askSize.js`; 20 px floor) so the hero card fits the first screen. Text unchanged.
    **Scored 7.4 AFTER shipping** (see in flight). Known gaps: 360 and 390 wide phones for the longest labels, tiers jump on desktop, "Mark done" 32 px, a 200-character URL overflows.
  - Test infrastructure (`neu-infra`, merged `58e3a189d`): baseline cache (`hostv2/scripts/baseline.sh`: runs specs on a clean build of an exact preview SHA, twice, stores failing NAMES, `compare` prints NEW/FIXED and exits non-zero on new),
    `.gitattributes` union merge for `docs/audits/INDEX.md` plus `npm run audits:index`, opt-in `webkit` and `webkit-mobile` Playwright projects (only when named), the machine-wide build gate. 34 tests. Doc `docs/audits/2026-12-15_TEST_INFRA.md`.
  - Lodging fixes (`neu-lodging-fixes`, merged `e8fcf2305`, independent score 8.0 after a 7.3 first pass): one booked total and per-person share, couple/rental/group guest notes carry no host-only values, a rented house is not a room block,
    typed deposit/pay-by validated with readable messages (4.5:1+), "No, it stays local" sticks, early steps spread over the runway, new yes/no "Is this a group room block guests book with?" (default No; guests see the block code/rate/book-by
    only on Yes; undo: change `lo.groupBlock === true` to `lo.groupBlock !== false` in `guestsBookTheBlock`, `src/lib/lodgingIntel.js`). Doc `docs/audits/2026-12-14_LODGING_FIXES.md`.
  - Light lip (`a4fa372ad`), backup cap (`ebeb32fc0`..`d4cd44ba4`: 5 copies, 1.5M characters, one per 60 s, one-time prune), parallel-safe Playwright (`13c374cb9`..`a705b109b`), flights route line in time order, guest invite date fix,
    money graph on the phone, flights first screen, 3px selected rail bar.

### Since the morning (12/15, about 7 AM to 12:45 PM): this section SUPERSEDES the "Live now" shipped list and the "In flight" table below where they differ
**Rules added by the owner today**
- **Preview-first, TIGHTENED (9:19 AM, "get these up as they come and do most of the testing after preview").** Pre-push gate for `neu-preview` is only a clean merge onto current preview plus ONE clean build. Smoke, regression and independent scoring run AFTER the push; a failure reopens a fix on live preview. Never for `main`. Known-bad (data loss, leaks, contrast failures, false claims) is not pushed. Memory `feedback_preview_before_scoring`.
- **SINGLE SOURCE OF TRUTH (9:55 AM, "we shouldn't be pulling the same answers from different places").** Every fact on screen (lists, labels, counts, next step, status, selection, colors) comes from ONE function or token that every surface reads. Memory `feedback_single_source_of_truth`. The sweep (below) measured the app at 2 of 15 fact classes single-sourced.
- **Selected rail/tile state (9:20 and 9:22 AM, 10:27 AM):** the selected bar is the accent in light too (owner exception: measures about 2.16:1; `railSelectedIsClear` floor is 2.0 in light, 3 in dark). Selected rail rows and tiles wear the accent ink on label and icon (dark `#4DA3FF`, light `#1762B7`, `--neu-c-accent-ink`). A selected tile is PRESSED IN (carved) plus the left bar; every other tile is RAISED, done ones included; DONE is the green dot only (this reverses what the owner was told earlier, "done = pressed in"; one-line revert: `--neu-tile-done-shadow` in `neu-vp-shell.css`). OPEN (where the host is) and NEXT-UP (what the plan says) are independent by design and can differ; the under-tile blue line stays for next-up (`PLAN_NEXT_MARK` false = no extra "Next" tag; owner said they do not clash). Doors, labels and order are different PER EVENT TYPE on purpose (Couples Trip: Going, Meals, Bookings, Days).
- **Splash:** if a behavior is only about coming into the app (e.g. the returning-visitor quick cut with no period drop), leave it (owner 12:42 PM).

**Shipped to preview since the 7 AM version (newest first; each deployed green, 27 of 27 hashed files 200):**
- `f93da7eda` calendar key: no new hex (`currentColor` for two legacy swatches); the single-source hex ratchet is green again. `5b5c74cb7` one status table (`hostv2/src/statusLegend.js` STATUS) read by the plan-tile legend and the calendar key; guard `theStatusWordsHaveOneSource.test.mjs`.
- `31351187c` calendar legend (`neu-calendar-legend`): one named key under the month grid (Late, Due, +N, Today, The day); the late ring now 3.46 to 3.69:1 in light (was 1.64); dark unchanged.
- `e9cf8ef39` door plates (`neu-door-plates`): every door opens in the right plate on wide layouts; the "Nothing to track here yet" filler is gone; the Pass tile follows its plate. Doors with no step path (Messages, Split, Family, Co-hosts, Ask, Stuck?, Settings, Pass, Your days, Calendar, lodging) show one line plus the Open key: owner call open (neutral kicker word or none).
- `ca5d7c315` plan list batch (`neu-one-plan-list` e3ffd42b4): sidebar tiles, Plan page and phone read ONE list per event type (`hostv2/src/planDoors.js`, 49 types); wide layouts show all doors with no More tile, narrow ones end with More/Fewer; selected tile pressed + bar + accent ink; stronger done check (disc, stroke 2.25); "1 of 5 replied"; the rail's tile grid scrolls inside the rail so Search is not below the fold. Four of its own press-in cells were still red at merge (spec baseline); fixes pending with the builder.
- `701c9f29b` splash on wide screens (`neu-splash-wide`): one centered column, tokens `--t-splash-mark`, `BRAND.tagline` one source; phone byte-identical. No desktop board exists (owner call); welcome screen after it is still a phone column.
- `bc50b7b82` plan list first piece plus single-source sweep phase 1 (scorecard, ratchet guard `singleSourceRatchets.test.mjs`, `oneValueEverySurface.spec`).
- `39a4e86cf` merge fixes (`neu-merge-fixes`): R3b sideways-phone location ask (reason line moved under the row; hidden in the sideways recipe but kept for assistive tech and the title) and the hand-opened-card spec seed date. `a0ddefb0a` seat door (`neu-seat-dead-end`: "Seat your guests" now has an "Open seating" key). `92a16f5e5` pulse tokens. `ab03c4e3f`, `e6520e84f`, `e990728c1` rail spec and accent label. `b542d4c93` dead-controls r2 plus Space rebuild. `4e87ca844` hero size round 2 (scored 8.3). `c13c30c49` hero truth (scored 8.5). `44303babd` Safari Enter.

**In flight now (branches pushed unless marked):**
| Branch | State |
|---|---|
| `neu-hero-r3-fixes` | Builder running: F-R3-1 RSVP nudge ask has no door, F-R3-3 calm hero over "14 late", F-R3-2 "Plan parts 8 of 8" over an open ask. Merges `neu-dead-ends-audit-r3` first (detector specs `everyAskHasADoor`, `everySurfaceSaysTheSame`). |
| `neu-seat-drag` (`a5e936e6c`, correction in progress) | Dragging a name onto a table: Seats page tray had no drag; the sheet's List view drop matched only floor pucks. One drop rule `data-seat-drop` in `hostv2/src/seatNameDrag.jsx`, one write `seatGuestAt`. Spec `draggingANameToATable` 32 of 32. The builder also made a full table refuse a guest, which was the orchestrator's mistaken instruction: the existing behavior seats past full and shows "Over by N"; it is being restored before merge. NOT on preview yet. |
| `neu-one-plan-list` | Builder may still push spec baseline fixes for four press-in cells (`planListsMatch` "selecting a tile presses it in and raises the rest"). |
| `neu-splash-wide` | Guard spec `theSplashPeriodDrops` (24 cells) pushed after the period "no longer dropping" report; could NOT reproduce on a first visit (24 of 24 drop); the returning-visitor quick cut (within 21 days of `ngw-v2-splash-seen`) has no drop and was not changed. Owner said leave it. Not merged. |
| `neu-single-source-sweep` | DONE. `docs/audits/2026-12-15_SINGLE_SOURCE_SWEEP.md`: 2 of 15 fact classes single (guests and RSVPs, money values); divergent today: plan doors, part labels, next step, late count (12 derivations; wedding seed tile/rail/hero/Calendar 10, checklist badges 3); 11-item ranked plan. Phase 1 on preview; the tip commit `2100c87af` (config) not merged. Owner question: parts or sections for "N of M done". |
| `neu-dead-ends-audit-r3` | DONE (docs plus two specs, not on preview; merged into `neu-hero-r3-fixes`). Defs 5 (no door forward), 6 (hero lies), 7 (two sources). 52 unreached screens still not reached by the crawl. |
| `neu-merge-fixes`, `neu-calendar-legend`, `neu-door-plates`, `neu-seat-dead-end`, `neu-bar-accent`, `neu-hero-size(-2)`, `neu-hero-truth`, `neu-safari-enter`, `neu-dead-controls-r2`, `neu-space-rebuild` | Merged to preview (see above). |

**Scores since the morning (independent):** hero truth 8.5 (clears), hero size round 2 8.3 (clears). NOT yet scored: bar and pulse, Safari fix, dead-controls r2, Space rebuild, seat door, plan list batch, door plates, calendar legend, splash. The bar for this go-round is 8.0, applied after preview.

**Open owner items added today:** (1) "N of M done": parts or sections (the screen shows both units, "Plan parts 8 of 8" versus "3 of 12 sections done"); (2) Messages and Split plates: a neutral kicker word or none; (3) welcome screen after the splash is a phone-width column on wide screens: two-pane?; (4) calendar: one word "Needs you" everywhere or "Late · needs you"; cell label "N items" counts done steps (proposal "N open"); (5) whether the lit key's lip itself should pulse; (6) F12; (7) calendar Done placement at 1024+ (recommendation: same line as the footer note, right-aligned; NOT applied); (8) is "seat your guests" the right Next step while the venue is unset (seating outranks venue; the orchestrator did not change priority order).

**Known gaps to check next:** the full regression has NOT been run on the live build since `bc50b7b82` (machine load stayed 9 to 13 while builders ran). `guestsKit:49` is red on a clean preview too (stale spec). `nothingIsUnreadableInLight` is red (label "Open where everyone stays" 1.01:1 on the plan screen in light): a real unreadable label, needs a fix. Queued and not started: apply the calendar Done placement; typed-budget digits clipping on a landscape phone; scroll cue and keyboard on the scrolling headline; the older queue under "Not built" below.

### In flight, MORNING VERSION (kept for history; superseded above where they differ)
| Branch | State |
|---|---|
| `neu-bar-accent` (`24a347cff`, SHIPPED to preview in `282221561`, not yet independently scored) | Owner request 12/15: the rail's vertical selected bar must be the accent (it was dark `#1762B7` in light, the strip's current segment was the light accent) and the lit key's glow "is no longer pulsing". Built: one `bar.color` token (`--neu-c-bar` = accent) used by 6 bars; pulse cause MEASURED (animation runs; light glow swung only .5 to 1, 29/255; now `lit.glow.opacityMin` per theme, light .1, swing 49-50/255); guard test, specs `litKeyPulses`, `everyBarIsTheAccent`; `hostv2/TOKENS.md` ("change the accent, the bars, the pulse in one place"). The light bar is 2.16:1 on the page (owner's accent ruling stands). The lip itself does not pulse (1.8:1 floor and the dark baseline pin it; owner ruling needed to change). |
| `neu-hero-size-2` (builder running) | Round 2 after the 7.4 score: continuous size from length and column width, `overflow-wrap`, headline at least 1.3x the rail's Today item, "Mark done" 44 px, phone 360/390 fit. Scorer record on `neu-hero-size-score` (`207b79bc8`). The 844x390 landscape phone is owned by hero-truth. |
| `neu-hero-truth` (`74e2372b6`, builder running) | Independent score 7.0. Fixed so far: late counts agree on every screen, a late lead drops "Everything else can wait.", R3 landscape recipe for budget/over-budget/guests/address/date/start time/allergy/food calls (35 of 36 green; the budget dial at 667x375 with the keyboard is the one red). Not started: exact "1 late" assertion. Vendor/RSVP/conflict/catering/COI asks could not be triggered and are NOT claimed. Scorer record on `neu-hero-truth-score` (`75e6a6727`). Re-score needed after the builder reports. |
| `neu-dead-controls` then `neu-dead-controls-r2` (builder running, 11+ local commits) | Independent score 7.5 (record on `neu-dead-controls-score`, `391ffb9e1`): all six builds held. Round 2: dead Done on hand-opened Checklist/Risks cards at 1180+, Tab trap in kit dialogs, stronger D3 test, a crawler for disabled controls with a visible reason, phone Done month row destination. Owner decision still open: where the calendar Done key goes at 1024+ (costs the plates 56 px). |
| `neu-space-rebuild` (builder running) | Owner 12/15 ("i believe this is a reskin"): the "Space, seats & helpers" sheet is the old screen with depth shadows. Rebuild to the canvas/leaders, with a measured hierarchy spec so "reskin" is a measured property. Canvas board existence not yet reported. |
| `neu-safari-enter` (SHIPPED to preview in `44303babd`; not independently scored; real Safari not tested) | Cause found: the haptic tap's hidden switch (`neuPress.js`) kept focus in WebKit; fixed there and in the Enter handler. | WebKit pass found Enter on a picked Next step answer does nothing in Safari's engine (probable cause: Safari does not focus a clicked button, so the budget input keeps focus and `NeuDeskNext.jsx` ignores Enter). Reproduce, fix, test under `--project=webkit`. |
| `neu-light-lights` | Amber A3 `#CD9041` scored 6.5, parked; amber stays live. |
| `neu-dead-ends-audit`, `neu-lodging-audit(-r2)`, `neu-hero-honesty-audit`, `neu-light-accent-measure`, `neu-backup-cap-review` | Audits and measurements (docs, scripts, screenshots). |
| `neu-stay-trip` | DO NOT MERGE: its behavior is already on preview in a newer form; merging would regress preview. |

### Scores (independent; bar was 8.0 this go-round, now applied AFTER preview)
Money graph phone 7.0, 7.5, 8.0 (shipped). Flights desktop 8.6, first screen 8.7, route line 8.2 (mirrored version; time order not re-scored). Photo receipts 8.0. Lodging 7.3 then 8.0 (shipped). Dead controls 7.5 (round 2 building).
Hero honesty 7.0 (fixes building). Hero size 7.4 (live, round 2 building). Calm/Next step 7.0, food price chain 6.5, calendars 6.0, Pass about 7.0 unproven, light lights 6.5 (parked). Backup cap: reviewer "ship after fixes", fixed, shipped.

### Owner rulings in force (do not re-litigate)
- **Bar:** 8.0 ships; gap to 10+ recorded, not chased; safety, correctness, dead controls and false claims still fixed. Now applied after preview (see process).
- **12/15 decisions ("do recommended"):** hero wording stays "N late" / "due today · N late", one definition of late everywhere; "Everything else can wait." drops whenever the aside lists a late row including a late lead; amber stays live
  (`#F0A12E`, ring `#B06400` on Next step); 60 s backup spacing stays. The three-way amber first-glance test page exists (https://claude.ai/artifact/QaX7vz6Q8DG9M38o1qNwDL, private, republished after a freeze bug; not verified on a phone or iPad) but nothing waits on it.
- **Lodging, 12/14:** ask "Is anyone traveling in?" once for bachelor, bachelorette, reunion (skip if a city was typed); per-person cost typed only, nothing collected or charged in-app, a plain line points to the host's own payment app with no service named;
  occasion note typed plus a copyable request text labeled "not guaranteed"; NO lodging lookup; NO co-host sync until real groups are asked.
- **Flights:** licensed Duffel lookup in scope, TEST mode until the cost question is answered; no Google scraping; nothing purchased in-app. The Duffel token lives ONLY in Render's env as `DUFFEL_API_KEY`; never print or save a key.
- **Return leg:** every leg in time order, planes point right, "+1" after the arrival time.
- **Hero honest, no dead ends.** **Selected rail state:** 3px left bar, no tint, now the accent via `--neu-c-bar`. **Light accent `#4DA3FF` in both themes** is the owner's 12/11 ruling.
- Pass: do not pause sales; leave the $49 price test off. Load-failure screen parked. "Fold only on flights" stands. Money headline: "$623 left of your $2,000 budget" / "$777 over your $600 budget".
- **Rebuild reskins by default** (owner standing rule): parity work rebuilds reskinned screens; only genuine exceptions go to the owner.

### Open owner items
- Where the calendar Done key goes at 1024+ (facts and one recommendation are in the dead-controls round-2 doc when it lands); F12 (Pass sheet does not reopen after sign-in); whether the lit key's lip itself should pulse (needs a ruling on the 1.8:1 lip floor and a dark baseline update).
- Real group room block: guests still see the group rate, code and book-by date when the host answers Yes (they book with that code). Flip the default via the undo line if the owner wants it hidden.
- Not built: S2 halo, S3 iPad doors, S6 plus P14, "See what's below" spec, phone chips after a fare pick, Duffel daily cap (backend), Choose-view route lines, the Keep bar (F36), F38, N3, quota coverage for the clients/profile/vendors writers, money desktop/iPad parity, L12d destination toggle after creation, L12e "Maui" on a Couples Trip, post-deploy empty-file automation, a sweep of every sheet for the reskin pattern.
- Known real bug from WebKit: Enter on a picked answer (above). Not reproduced on a real Safari.

### Traps (each cost hours)
- **Do NOT remap Playwright ports by hand**; the config reads every `PW_*_PORT` (slot k = default + 100k). A run that says "port 5233 is already in use" picked slot 0 while another process held it: use `PWSLOTS=5` so slots 1 to 4 are tried first. Use the REPO runner `hostv2/scripts/pwslot.sh`, not an older copy in a scratchpad.
- **Specs fail with "No tests found" if the spec list is one zsh variable.** A run with no summary line, "No tests found" or "already used" did not run. An empty JSON results file means it did not run.
- **Compare failing NAMES, not counts.** Known failing on preview (not new): `noSmallCapitalsOnTheBoard:72`, `typeParity` x4 or x5 desktop, `neuOpensAndAnswer` GA10 (44 vs 43.99999, flaky), `moneyHasOneOwner:90` x2, `theStoreHeaderAndTheCart:157`,
  `theDepthLookIsAccessible:21` (light focus ring, desktop), `theDesktopNextStep:221` (sidebar 1440x900), `theNavigationPackage`, `theSweepHoldsTheShell:128`, `theNewShellKeepsEveryFeature:191`, `everySheetKeepsTheCohesionRules:160` (mobile),
  `theHostChoosesTheInvite` x8 (replace-line and empty-message variants), `nothingIsUnreadableInLight` "every word clears AA" (light), `nothingIsLostToTheAccountRefresh` ("Put this back", "import with Replace matching events", desktop),
  `groupMoneyA` "RK4 rain on the day" (mobile), `aFinishedSectionGoesToTheNext` x5, `everyPartSaysWhy:57` x2, `venueSourceProof` (jest). Jest whole suite: 26 failing suites, 37 failing tests, identical on clean preview.
  `hostv2/scripts/baseline.sh` now caches this per preview SHA; use `compare` instead of eyeballing.
- **Agents end their turn on "waiting" notes while a run is queued.** Check `ListAgents` and the filesystem before saying anything is waiting; resume with a message that says to poll in the foreground and not end the turn.
  A background-command "failed" notice can be a harmless last `grep` returning 1: read the output file.
- **Agent ids and branches are the handles.** Subagents live only in the orchestrating session; another session cannot SendMessage them. Branch names above are the durable handle; each carries its doc and an `INDEX.md` row.
  The peer session "IAD to CUN fare search" is a separate interactive session (flights).
- **Never fold a branch's review into the builder:** the builder never scores its own work. Worktrees must not have "build" in the path (jest skips `/build/`).
- Before every push: `git merge-base --is-ancestor origin/neu-preview HEAD`, then `git push origin HEAD:refs/heads/neu-preview` fast-forward only. Stage by name; never bare `git stash`; never force-push; never touch locked worktrees under `demo/.claude/worktrees`.
- Test runs overwrite tracked screenshots under `hostv2/review-artifacts/` and `hostv2/review-shots/`; revert them (`git checkout -- <files>`), never commit them by accident. `verify-money` has such stray changes.
- Screenshots go in the project's `review-artifacts/`; the scratchpad is session-specific and may be cleared, so only committed images survive.
- `docs/audits/` needs an `INDEX.md` row for every new file (`npm run audits:index` checks; 65 older files are grandfathered by name). One handoff entry per branch in `handoff/YYYY-MM-DD-<slug>.md` starting with `## `; `HANDOFF.md` is not edited; `npm run handoff:entries` checks.

### Signed-in Chrome pass (12/14, read-only, owner's own session; nothing changed)
- localStorage was about 9.9 MB, 20 backup keys about 7.8 MB; this drove the backup cap (not yet re-checked in that browser after it deployed). The Cancun couples trip loaded signed in and the hero, rail and calendar agreed.
  The demo bar has "Seed / reset" and "Remove": never press them. Do not read or print any `sb-...-auth-token` value.

### Where things are
- **Tracker sheet** (Claude Docs): https://claude.ai/artifact/8tbJDDs4eWwk8f8xf65T4f (slug `3fe409fc-37ee-492d-b67b-f5d68dbc5f6c`). Its Scores and Live-now tabs are STALE (not updated for 12/14 to 12/15); this file and `docs/audits/INDEX.md` are current.
- **Memory** (`~/.claude/projects/-Users-toddwillis/memory/`): `project_decisions_12_15`, `feedback_preview_before_scoring`, `project_lodging_rulings_12_14`, `reference_dev_machine_traps`.
- **Coverage limits shared by every audit:** no signed-in host on a local build, no real iPad or phone, no screen readers, WebKit only through Playwright's engine (opt-in project), not a real Safari.
- **Preview head at the final edit of this file:** `f93da7eda` (calendar key, status table, door plates, plan list batch, splash, seat door, merge fixes all deployed green)
