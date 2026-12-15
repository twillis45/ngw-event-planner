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

## Not verified

- A real phone sideways (Playwright emulation only), VoiceOver or TalkBack, WebKit (Chromium only), signed-in state, the retreat type.
- The iPad was tested at 820x1180 and 1180x820 with touch emulation; pixel diffs only for cookout and couples.

## Known failures left alone (not mine)

The moneyHasOneOwner selector, the 62px sidebar gap (`theDesktopNextStep:221`), and the other failures listed on live (noSmallCapitalsOnTheBoard:72, typeParity x5 desktop, theStoreHeaderAndTheCart:157, theDepthLookIsAccessible:21, theNavigationPackage x3, theSweepHoldsTheShell:128 x2, everySheetKeepsTheCohesionRules:160 mobile, the theHostChoosesTheInvite message variants, the everyCtaLandsOnItsFieldWithTheHalo OWNER ITEM lines, neuOpensAndAnswer GA10 flaky). The money headline wording is unchanged.

## Ten-plus gap (recorded, not chased)

R3 hides content sideways instead of reflowing a purpose-built landscape layout. A real landscape layout for the question screen would close that.
