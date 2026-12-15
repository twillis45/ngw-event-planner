# Hero honesty: the three contradictions, fixed test-first

Branch `neu-hero-truth` (cut from `origin/neu-preview`). Fixes the three defects in `2026-12-14_HERO_HONESTY_AUDIT.md` (branch `neu-hero-honesty-audit`, `bf14cc534`). One commit per defect, each with its own test in `hostv2/e2e/heroTellsTheTruth.spec.mjs`. Expected values come from seeded data, never from the DOM. Per the 12/13 ruling the bar is 8/10; nothing here is scored by its builder.

Seeds: the cookout (12/18, 12 guests, 7 Yes, 5 Pending, "today" pinned to 12/14) plus the auditor's generated couples, wedding, birthday, elopement and group plans (`hostv2/e2e/heroTruthPlans.json`, "today" pinned to the plan date minus 4). Retreat is not seeded.

## Wording chosen (an assumption; the owner may reword)

- Say "nothing due today" only when nothing is late either.
- Otherwise the rail's today line and the "Today's session" tile count the late rows in the app's existing word: **"N late"**. With something due today and something late the tile reads "due today · N late".
- Late rows are counted the way the calendar counts them; when the calendar has none, the engine queue's late rows (`dueInDays < 0`) are counted. The two readers disagree on size (couples: the rail says 11 late, the queue holds 31), so the tile and rail now agree with each other (checked), not with the queue list.
- R1 ruling (owner): drop "Everything else can wait." whenever the aside lists a late row. Kept where the late row is the lead, or nothing is late.

## R2. "nothing due today" over a late row

| | before (live) | after |
|---|---|---|
| spec cells red | 15 of 21 (cookout, couples, wedding at D / IL / IP / PL; birthday, elopement, group at D) | 0 of 22 (21 cells plus "nothing late keeps the words") |

Example before: cookout rail "Nothing due today — next is Wednesday" and tile "0 nothing due today" above "Resolve 6 decisions 10 days late"; couples tile "0 nothing due today" beside a rail reading "11 late".
Change (commit `23ce64bb9`): `neuMode.calendarLate` (one reader, used by `railBeads` and the tile), `NeuCalendarRail` takes `lateAlso`, `NeuDeskNext` tile words, `HostShellV2` passes the queue's late count.
Red-proof: tile change reverted, 15 of 22 red again (the rail already showed "N late" there, so the tile was the failing part).
Note: the 390x844 phone-portrait cells have no rail or tile, so their R2 check is vacuous by construction (kept so a future tile there is covered).

## R1. "Everything else can wait." over a late row

| | before | after |
|---|---|---|
| cells showing the line over a listed late row | 5 (cookout 1440 and 1180 "Resolve 6 decisions 10 days late"; wedding 1440 and 1180 "6 key vendors are still not booked late"; birthday 1440 "Resolve 6 decisions 17 days late") | 0 of 12 |

Change (commit `5f7dc5d70`): `NeuCalmEntry` adds `has-late-then` when one of the first three "Then" rows is late; `neu.css` hides the line at 1024px and up, where the aside is drawn. The phone's calm entry is unchanged (no aside there). Lead-late and nothing-late cells stay unchanged (checked).
Red-proof: CSS rule removed, the same 5 of 12 red.

## R3. Budget key below the fold on a phone turned sideways

Machine check: `key.belowFold == 0`, uncovered (`elementFromPoint`, also for a disabled key), no clipping ancestor, tap target at least 44px, no sideways scroll. 6 ask types at 844x390, 740x360 and 667x375, plus the rotation itself (390x844 to 844x390 and back) for cookout, couples and wedding.

Key bottom edge before (px, against a 390 / 360 / 375 fold):

| type | 844x390 | 740x360 | 667x375 |
|---|---|---|---|
| cookout | 1177 | 1419 | 1419 |
| couples | 928 | 1061 | 1061 |
| wedding | 1030 | 1187 | 1187 |
| birthday | 966 | 1105 | 1105 |
| elopement | 934 | 1073 | 1073 |
| group | 934 | 1073 | 1073 |

Rotation sideways before: cookout 1132, couples 761, wedding 886. After: 21 of 21 pass; every key sits inside the fold.
(The audit's 628 and 371 were different states and selectors; these are measured from first paint with the spec's own seeds.)

Change (commit `a82f4b0bb`, `src/neu-vp-shell.css`, one block inside `@media (max-height:499px) and (max-width:1279px) and (orientation:landscape)`): the calendar rail steps aside, the question gets one column bounded to the screen (`100dvh` minus the chrome), the choices scroll inside it and the key is pinned at its foot; the dial's key sits beside the dial. The hint and grounding lines under the question are hidden there, the question is 20px.
Red-proof: CSS reverted, 21 of 21 red with the same numbers as live.

### Tradeoffs to know about

- At short heights the Calendar rail is hidden on the Next-step screen. It is the only way to give the question the width; the Calendar is still one tab away.
- The one-line hint under the question (for example "The date is close.") is not shown sideways.
- The dial is 104px sideways instead of 240px.
- Rotation: the picked answer and focus survive (checked for cookout and wedding; the couples dial key is disabled at $0 and cannot hold focus, so focus is asserted only for an enabled key). On the turn back to portrait the key lands within 16px of where it was (the scroller restores its own offset; 13 to 15px was observed either way), which is a scroll offset, not a layout change.

## Surfaces that must not change

Pixel diffs, before (R1 build, no R3 CSS) against after (R3 build), differing pixels:

| surface | cookout | couples |
|---|---|---|
| 390x844 portrait phone | 0 of 329160 | 0 |
| 820x1180 iPad portrait | 4308 of 967600 | 0 |
| 1180x820 iPad landscape | 458 of 967600 | 0 |
| 1440x900 desktop | 0 of 1296000 | 0 |

The cookout iPad differences are noise: two runs of the identical R3 build differ from each other by 5264 (820x1180) and 7 (1180x820) pixels, and 4308 at 1440x900 where the first pair showed 0. The R3 rules cannot reach those sizes (the media query needs a viewport under 500px tall). R2 and R1 intentionally change the tile and rail text at iPad and desktop widths, so the baseline is taken after them.

## Specs run

`heroTellsTheTruth.spec.mjs` (desktop project; self-pinned): 55 tests, 7 passed on live, all pass on the branch (R2 22, R1 12, R3 21). I added `'**/heroTellsTheTruth.spec.mjs'` to `SELF_PINNED` in `hostv2/playwright.config.mjs` (a deliberate product edit so the spec runs under its own viewports).

Regression set (desktop and mobile):

37 spec files (every spec reading the Next-step hero, calm entry, rail, Today's-session tile or budget ask, plus the sideways-phone and iPad-turn specs), desktop and mobile, run on the branch (486 tests, 66 failed) and on live `0f7849681` built in a separate worktree (431 tests, 62 failed). Comparing failing names:

- On live only: GA10 (flaky, mobile).
- On the branch only, 5, all explained and fixed in this branch:
  - `theDesktopNextStep` "Next step at 1180x820 / 1440x900 ... the waiting tile": the spec asserted "nothing due today" for a seed that has one late row, i.e. it encoded the contradiction. It now expects "1 late" and not "nothing due today". After the edit that spec passes except its known 1440 sidebar failure (`:221`, the 62px gap, left alone).
  - `R2 cookout / couples / wedding 844x390`: my own spec read the rail's text while R3 hides the rail (a hidden element's text read as "141 late"), and its non-vacuity precondition needed the Then list, which is below the fold sideways. The spec now ignores a hidden rail and accepts the tile's own late count. These are spec fixes, not product changes; 55 of 55 pass afterward (`heroTellsTheTruth` plus `theDesktopNextStep`'s other tests).
- The other 61 failures are identical on live and the branch (the known-failures list, `fiftyHostsHeroClears`, `railSelectedIsClear` mobile, and others).
- Not re-run after the two spec fixes: the other 35 spec files (the fixes touch only two spec files).

## After the independent score (12/15/2026)

An independent scorer gave the first push 7.0 of 10 (`origin/neu-hero-truth-score`, `docs/audits/2026-12-15_HERO_TRUTH_SCORE.md`). R1 and R2 held; five items did not. One commit per item, test first.

| Item | Before | After | Check |
|---|---|---|---|
| 1. Late count | tile and rail said "11 late", the checklist pill "31 late" (couples; wedding 4 vs 10, elopement 4 vs 14, group 8 vs 18; 49 of 127 cells) | one definition, `stepIsLate` in `src/lib/openSteps.js` (a step not done and past its window, the same test as `openSteps.past`). `planCalendar.js` flags `overdue` with it, so the Calendar's Past due, the rail, the tile and the checklist pill all read it. It replaced `taskIsOverdue`, which forgives snoozed and unreachable steps and so counted fewer. The cookout's late row is an engine decision and still comes from the queue (`lateAlso`). | R2b: couples, wedding, elopement, group x 1440x900 and 1180x820. Every visible "N late" leaf must equal the seed's N, and so must the Calendar's Past due group. Red 8 of 8 on the old code, green 8 of 8 after. Jest `planCalendar*` 31 of 31. |
| 2. Late lead keeps the wait line | "Everything else can wait." shown under a late lead (8 cells) | dropped whenever the lead, or any of the aside's next three rows, is late. This is the owner's ruling applied literally. `HostShellV2` passes `late` on the lead; `NeuCalmEntry` reads it. | R1 late-lead test was red, R1 block 12 of 12 green. |
| 3. R3 was one ask | The claim "6 ask types" was wrong: it was ONE ask, the budget, on six plan types. Every other ask was below the fold at 844x390 (keys at 404 to 1,366 px). | one landscape recipe for every ask the hero draws (below). | R3b: 8 asks x 3 viewports = 24 geometry cells, 9 keyboard cells, 3 dial cells. Red 33 of 36 before, 36 of 36 green after. |
| 4. Dial tap target 42px | `.neu-bd-mid` 42px high; number 22px (was 38px) | `min-height:44px; min-width:44px` on `.neu-bd-mid`. The number is 28px, not 22: the dial ring is 144px sideways, and 28px is the floor the owner set (the number is the dial's one reading and must stay legible); the spec checks it fits inside its ring. I did not test 5 or more digit budgets. | R3b dial x 3 viewports (height and width at least 44, number at least 28, number inside its ring). |
| 5. `1 late` assertion | `toContainText('1 late')` also passes "11 late" | `toHaveText(/^Today’s session\s*0\s*1 late\s*$/)` on the tile in `theDesktopNextStep.spec.mjs`. An unanchored word-boundary regex failed first: the tile's text is "Today’s session01 late", so the digit before the 1 is the tile's own 0. | Accepts "Today’s session01 late"; rejects "…011 late", "…0 11 late" and "…031 late" (checked in node). The two `Next step at` tests pass with it. |

### Item 3: the asks, and what was and was not measured

Read from `src/lib/heroAsk.js`: `ASK_KINDS`, `VENDOR_ASK_VERBS`, and `coi`.

Triggered by a seed and measured (primary control fully inside the fold, uncovered, at 844x390, 740x360 and 667x375): budget, over-budget, guest count, address, day, start time, food allergy, food calls. For guest count, address and the budget dial, the keyboard is simulated by setting the viewport to 60 percent of its height after typing; the field and its key (Save, or the field itself where there is no key) must stay in view, the typed value kept, and focus kept. Red 33 of 36 before; the `Save` was clipped and the field out of view, as the scorer measured.

NOT triggerable with the scorer's seeds, so NOT claimed: vendor-confirm, vendor-book, vendor-call, vendor-chase, vendor-pay, vendor-reconfirm (`vendorPending`, `vendorDeposit`, `twoVendorsSameSlot` and `catering` all draw a calm "See what's below" hero on the Next-step screen instead), rsvp (`rsvpOut`, same), conflict, catering-count, coi, decisions, and the other kinds in `ASK_KINDS` that no seed reaches. They use the same `.escreen` markup, so the recipe applies to them in principle; that is a hypothesis, not a result.

Not simulated: a real soft keyboard (Playwright resizes the viewport; iOS also scrolls and covers the page), so the 60 percent cells are a model.

**The one recipe** (`hostv2/src/neu-vp-shell.css`, one `@media (max-height:499px) and (max-width:1279px) and (orientation:landscape)` block, every rule `!important` under the 16x `[data-neu]` pile). Scope: `.escreen.on:has(.ask):has(.editor-slot)`, so every ask and nothing else. The rail steps aside; the ask is one column bounded to the screen (`height:calc(100dvh - var(--ht-pad))`); the answer row (`.hc-row`, or the `.editor-slot` when an ask has no row) scrolls inside it; its key (`.actions-row`, or any child holding a `.cta`) is `position:sticky; bottom:0`. Under 300px tall (the soft keyboard's remaining height) the progress strip and the kicker step aside and the dial shrinks to 72px, so the field and its key stay in view.

### Selectors for the `neu-hero-size` reconcile

The headline size is isolated in the last two rules of the block, under the comment "HEADLINE SIZE, ISOLATED": `--neu-ty-dnAskD:20px` and `--neu-ty-dnAskIL:20px`, both with `!important`, set on (a) `.escreen.on:has(.ask):has(.editor-slot)` and (b) the same selector `> .ecenter > .hzone`, under `[data-shell="side"][data-rail="1"] .board[data-shell-view="next"]`. Everything else here uses the shell's other tokens. If the other branch changes the headline's length-aware steps, edit those two rules only. All selectors in the block, all prefixed `[data-neu]` x16 `[data-shell="side"][data-rail="1"] .board[data-shell-view="next"]`: `> #neu-vp-rail`, the board itself (`grid-template-columns`), `.escreen.on:has(.ask):has(.editor-slot)` (height, padding, `--ht-ring`, `--ht-pad`), its `> .ecenter`, `> .ecenter > .neu-dn-keys`, `> .ecenter > .hzone`, `> .ecenter > .hzone > :not(.ask)`, `> .ecenter > .eanswer`, `:is(.card.hero-card, .card-head, .editor-slot)`, `.card-head > :not(.editor-slot)`, `:is(.hc-row, .editor-slot:not(:has(.hc-row)))` and its sticky `> :is(.actions-row, :has(> .cta), :has(> [data-budget-plan]))`, `.neu-bd-h`, `.neu-bd`, `.neu-bd-ring`, `.neu-bd-amt`, `.neu-bd-mid`, `.hc-row .neu-bd-save`, `.neu-bd-in`, `.neu-bd :is(.neu-bd-save, .neu-bd-cancel)`, and under `@media (max-height:299px)`: `> .neu-dn-prog` and `> .ecenter > .neu-dn-kicker`.

### Corrections to earlier claims in this record

- "R3 covers 6 ask types": wrong. It was the budget ask on 6 plan types.
- "the tile and rail agree with each other, not with the queue list": superseded; there is now one lateness function (item 1), and the Calendar reads it.
- "R3 puts the key within the fold": true of the budget key only, and only without the keyboard.

## Not verified

- A real phone sideways (Playwright emulation only), VoiceOver or TalkBack, WebKit (Chromium only), signed-in state, the retreat type.
- The iPad was tested at 820x1180 and 1180x820 with touch emulation; pixel diffs only for cookout and couples.

## Known failures left alone (not mine)

The moneyHasOneOwner selector, the 62px sidebar gap (`theDesktopNextStep:221`), and the other failures listed on live (noSmallCapitalsOnTheBoard:72, typeParity x5 desktop, theStoreHeaderAndTheCart:157, theDepthLookIsAccessible:21, theNavigationPackage x3, theSweepHoldsTheShell:128 x2, everySheetKeepsTheCohesionRules:160 mobile, the theHostChoosesTheInvite message variants, the everyCtaLandsOnItsFieldWithTheHalo OWNER ITEM lines, neuOpensAndAnswer GA10 flaky). The money headline wording is unchanged.

## Ten-plus gap (recorded, not chased)

R3 hides content sideways instead of reflowing a purpose-built landscape layout. A real landscape layout for the question screen would close that.
