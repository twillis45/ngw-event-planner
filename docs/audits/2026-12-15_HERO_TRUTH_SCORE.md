# Hero truth: independent score, December 15, 2026

Scorer is not the builder. Branch `origin/neu-hero-truth` (head `478c56012`, base `0f7849681`), tested as a merge onto current `origin/neu-preview` (`27d6499cb`; the only conflict was the `docs/audits/INDEX.md` row, kept both). Live = `origin/neu-preview` unmodified. Product code untouched. Bar this go-round: 8.0.

## Score: 7.0 of 10 for "the hero is honest with the rest of the screen". Does not clear 8.0 as it stands.

R2 and R1 are fixed and the fix holds across plan types, time zones and clocks. Three things keep it under the bar: (1) the "N late" the fix now prints disagrees with another late count on the same screen in 4 of 6 typed plans, (2) the late-lead case keeps the line the owner said to drop, (3) R3 was fixed for the budget ask only; other asks still put their primary action 41 to 791 px below the fold sideways, and with the soft keyboard up the budget Save key is clipped.

## What I ran

Harness (copied to `hostv2/review-artifacts/hero-truth-score/harness/`): expected lateness comes from the seed (open timeline steps whose date is before the pinned "today"; a done or snoozed step is not late), not from the DOM. Same cells on live and the merge, both built with `AUTH_BYPASS=false npm run e2e:build`, each in its own worktree, through `pwslot.sh`.

- A (R1, R2, freshness): 12 plan types (cookout, couples, wedding, birthday, elopement, group, team retreat, friendsgiving, baby shower, graduation, game night, brunch) at 1440x900, 1180x820, 820x1180, 390x844, 844x390; calm entry at 1440, 1180, 390, 1024 and 1023 wide; 8 controlled states on a quiet plan (quiet, due today, 1 late, 2 late, late but done, late but snoozed, late and due today, snoozed plus one late); six clocks (LA 23:30 and 00:30, Tokyo 00:30 and 23:59, UTC 23:59 and 00:01); default look; light theme; the budget answer then the next screen. 184 unique cells live, 190 merge.
- B (R3): 24 seeds, 4 viewports each, every control measured: primary action, bottom edge, below-fold px.
- C: calendar door, typed answer with the keyboard simulated (viewport height times 0.6), rotation with text typed.
- Regression: 78 spec files (every spec that mentions the calm entry, rail, Today's-session tile or budget dial, plus every file named in the known-failure list), desktop and mobile, `--retries=0`, live and merge. I could not identify the builder's 37 files (the record gives a count, not names), so "the 35 not re-run" is not a list I can reproduce; my 78 is a superset by construction of the grep, not by name.

## Contradiction counts (from the seed)

| Rule | Live | Merge |
|---|---|---|
| R2 "nothing due today" with a late row (cells where tile or rail shows and something is late) | 107 of 119 | 0 of 127 |
| R1 "Everything else can wait." with a non-lead late row in the aside | 15 of 15 | 0 of 15 |
| R1 screen reader gets the line over that late row (accessibility tree of the dialog) | 15 of 15 | 0 of 15 |
| Line kept when the aside has no late row (no stale hiding) | 11 of 11 kept | 11 of 11 kept |
| Line when the late row clears (done, or snoozed) | back | back |
| Line at 1023 px wide (no aside) | shown | shown |
| R3 budget key below the fold, 844x390, 740x360, 667x375 (24 seeds) | 10 plan types x 3 sizes all 354 to 1,059 px below | 0 px, all sizes |

Wording, pluralization and N, merge: "1 late", "2 late", "due today · 1 late" all correct against the seed in the controlled states. A done late step does not count (says "nothing due today"). A snoozed late step does not count. Snoozed plus one late says "1 late". Same text in LA, Tokyo and UTC at 23:30, 23:59, 00:01, 00:30 (my couples cells in June were off a day in LA because I used a winter offset; not an app fault, the December cells are the evidence).

### New or remaining contradictions (merge)

1. **The tile says one late count and the same screen says another.** Couples: tile and rail "11 late", the checklist line "Needs you, 31 late" (seed holds 31 open steps past due). Wedding 4 vs 10, elopement 4 vs 14, group 8 vs 18. 49 of 127 applicable cells, four of six typed plans. The Calendar sheet itself shows "11 late" and "31 late" together. This existed on live (rail 11, checklist 31) but the tile used to say "nothing due today"; now it repeats the smaller number as fact. The builder's record names this ("the tile and rail agree with each other, not with the queue list"), so it is known, not fixed.
2. **Late lead keeps the line (8 cells: late1, late2, late1+snoozed+late, late and due today, at 1440 and 1180).** The owner ruled "DROP the line whenever the aside lists a late row". The lead is in the aside. The builder kept the line when the late row is the lead. Defensible reading ("everything else" excludes the lead), but it is not the ruling as worded. Owner decision.
3. Cookout-style plans say "1 late" while the aside row says "Resolve 6 decisions, 10 days late": one row standing for six. Honest enough; flagging because "N late" counts rows, not the six decisions.

I did not find a case of "N late" over a late row on a part the rail does not list (the `lateAlso` queue fallback covered cookout, retreat, friendsgiving, baby shower, graduation: tile and rail agree, aside row is late). Team retreat tile: "2 late" with aside row "late".

Freshness: cookout at 1440 and 390, answering the budget moves the ask to "Who is running the grill?" on live and merge alike; the tile still reads "1 late" and is consistent. Couples freshness was not completed (my typed answer path never enabled Save it, see below), so unverified.

Default look (no `?neu=1`): no tile, rail, or wait line; nothing contradicting found in 6 cells.

## R3 attack

Merge, 844x390 / 740x360 / 667x375:

- Budget ask: key fully inside the fold in every seed and size (couples "Save it" 293 to 314 px bottom; option plans "Plan with $X" 288 to 318). Confirmed by screenshot (`merge-cookout-844x390.png`, `merge-couples-844x390.png`, opened).
- **Not fixed, still below the fold sideways** (the CSS selects only `.hc-row [data-budget-plan], .hc-row .neu-bd-save`):
  - allergy ask "Who has a food allergy?": primary "That's everyone, noted" 173 / 244 / 279 px below the fold (live 568 / 930 / 915).
  - "Bring the plan inside your budget.": "Open the list" 715 / 855 / 991 below; this one is also 337 px below at 390x844 portrait, so it is older than R3.
  - guest count (chips 41 below, then more), address ("I'll sort this" 14 below), day (Last day 47 below), start time ("use 3:00 PM" 107 below), food calls ("Open the menu" 100 below). These improved because the rail steps aside and the column widens, but they are not at the foot of the fold.
  Screenshots opened: `merge-noDiet`, `merge-overBudget`, `merge-noGuests`.
  The builder's "6 ask types" were one ask (budget) on six plan types. The source has about 25 ask kinds (`ASK_KINDS`, `VENDOR_ASK_VERBS`, `coi`); my seeds reached 11 distinct asks. Vendor, RSVP, conflict, catering-count and COI asks did not appear under my seeds, so those are unverified, not passed.
- Keyboard (viewport at 60 percent of height, simulated, not a real keyboard): input in view at 844x390 (234 px) and 740x360 (216 px); Save key clipped by 3 and 9 px; at 667x375 (225 px) the input bottom 232 is out of view and Save is out. Screenshot `merge-typed-kbd-PL3.png` (opened) shows only the headline left. Live was worse (input and key hundreds of px below). A real iOS keyboard also scrolls the focused field into view, so this is a bound, not a certainty.
- Rotation with text typed: value "850" kept and input focus kept, portrait to landscape to portrait, live and merge. The key returns to its exact portrait position on merge (live drifted 45 px). Pick state kept for option plans.
- Dial number: 22 px in a 104 px ring (live 38 px in 240). Readable but a 42 percent cut; headline 20 px (live 38). The dial tap target ("$0 your budget") is 42 px high, under 44. Save is 58, Cancel 46, option rows 46.
- Safe area at 844x390: the R3 block uses `calc(100dvh - 146px)` and 16 px side padding with no `env(safe-area-inset-*)`. Playwright cannot set env insets, so not measured. On a notched phone the left inset (about 47 px) is not accounted for in this block; the sidebar shell may handle it elsewhere. Unverified.
- Save it enabled: my `fill('850')` left "Save it" disabled in both builds (value kept). I did not chase it (possibly my harness not firing the app's handler); noted so nobody reads the keyboard numbers as a full-flow check.

### Dead ends

The Calendar rail is hidden sideways. A late calendar row is still reachable: the sidebar's "Calendar" row (`srail-row`, 66 px) sits below the fold at 844x390, tap opens the Calendar sheet, which lists the late items (checked on couples). So one scroll and one tap, not a dead end. The Then list's late rows are reachable by scrolling (cookout: "10 days late" visible after scroll). The hint line under the question ("The date is close.") is hidden sideways with no other door; it is reason text, not a control. The bottom tab bar is absent at this size on both builds (the side shell has its own list), so no regression there.

## R1 checks

Rule is `.neu-calm.has-late-then .neu-calm-wait{display:none}` inside `@media (min-width:1024px)`. Class set from the first three "Then" rows' `late` flag. Behaves: hides only with a non-lead late row in a drawn aside; the line is back when the row is done or snoozed (cells late1Done, late1Snoozed: shown); 1023 px keeps it (no aside). Screen readers: `display:none` removes it from the accessibility tree; ariaSnapshot of the dialog on merge has no "Everything else can wait" in all 15 late cells, and does on live. The dialog `aria-label` is unchanged. One note: the class is set at every width but only acts at 1024 and up; a window resized across 1024 flips correctly.

## theDesktopNextStep edit

Seed is a cookout four days out with a decision the engine reads as 10 days late; the old assertion `nothing due today` asserted the contradiction, so the edit is right. The new assertion `toContainText('1 late')` is weaker than needed: it would also pass "11 late" or "21 late". Suggest `toHaveText(/^\s*0\s*1 late\s*$/)` or checking `small` text equals "1 late". Not a blocker.

## Regression (78 files, desktop plus mobile, retries 0)

Live: 741 passed, 57 failed (37 unique name-projects not counting retries differences), 181 skipped. Merge: 797 passed, 56 failed, 181 skipped (adds the builder's 55 hero spec tests, all 55 pass; theDesktopNextStep edited tests pass).

- Failing on merge and not on live: **none**.
- Failing on live and not on merge: neuOpensAndAnswer GA10 (mobile), the known flaky one.
- Same names failing on both: everything in your known list that sits in the 78 files (noSmallCapitalsOnTheBoard 1194 and 390, typeParity x2 desktop, moneyHasOneOwner, theStoreHeaderAndTheCart, theDepthLookIsAccessible, theDesktopNextStep 1440 sidebar, theNavigationPackage, theSweepHoldsTheShell x2, theNewShellKeepsEveryFeature "Set aside", everySheetKeepsTheCohesionRules not in my set, theHostChoosesTheInvite empty and replace variants x6, nothingIsUnreadableInLight x2, nothingIsLostToTheAccountRefresh x2) plus the builder-reported names red on base: aFinishedSectionGoesToTheNext x5, everyPartSaysWhy x2, groupMoneyA RK4 mobile. Also red on both and not in your list: neuHouseholdTrays, neuLockedCount GI11, neuMessages SD1, neuNudgedToday GI8, neuOneGuest GA1 (all desktop). No failure needed a re-run to separate flake from fault.
- everySheetKeepsTheCohesionRules and neuOpensAndAnswer other tests were outside or passing; the first was not in my file list (grep did not match it), so its mobile failure is untested here.

## Conflict surface for `neu-hero-size`

R3 writes, all inside `@media (max-height:499px) and (max-width:1279px) and (orientation:landscape)` in `src/neu-vp-shell.css`, with a 16-fold `[data-neu]` repetition plus `[data-shell="side"][data-rail="1"] .board[data-shell-view="next"]` and `!important`:
- tokens `--neu-ty-dnAskD:20px` and `--neu-ty-dnAskIL:20px`, set on `.escreen.on:has(.hc-row [data-budget-plan], .hc-row .neu-bd-save)` and on its `> .ecenter > .hzone`. Any length-aware step that reads those two tokens is pinned to 20 px for budget asks sideways; steps that set `font-size` on `.ask` directly would escape it.
- `#neu-vp-rail{display:none}`, board `grid-template-columns:minmax(0,1fr)`, `.escreen.on{height:calc(100dvh - 146px)}`, `.ecenter` flex column, `.neu-dn-keys` hidden, `.hzone > :not(.ask)` hidden, `.neu-bd-ring` 104 px, `.neu-bd-amt` 22 px, `.neu-bd-h` hidden, `.hc-row` scroller with sticky key.
Also `neu.css`: `.neu-calm.has-late-then .neu-calm-wait` (1024 and up), and `neuMode.calendarLate`.
Reconcile by having hero-size set its steps through the token and keep 20 px as the sideways floor, or exclude the sideways block.

## Research (brief, limited)

Apple HIG layout: placement conveys importance and iPad apps may keep controls at the sides in landscape; supports portrait and landscape on iPhone. I found nothing citable on Things 3's Today list versus its badge in one search, so the "summary equals the list beneath it" property is my reading of how Things, Reminders and Google Tasks behave, not a verified quote. Lean on the owner's own sentence as the bar.
Sources: https://developer.apple.com/design/human-interface-guidelines/layout.md

## Ranked fix list

1. (a) Make the late number on the tile and rail the same number the checklist ("Needs you, N late") and the Calendar sheet say, or say "N late on the calendar". Machine check: seed-derived N equals every "N late" string on the screen, per plan type. Red-proof: reintroduce `calendarLate` alone, couples shows 11 against 31.
2. (b) Owner decision, R2 wording "N late": acceptable as is for the controlled states; decide with item 1 whether it counts steps or rows.
3. (b) Owner decision: drop the wait line when the late row is the lead too (8 cells), or keep as built.
4. (a) Generalize R3 from the budget ask to every ask: pin the primary action in the sideways column for allergy, over-budget, guests, address, day, start time, food calls; add a fold check over every ask kind in `ASK_KINDS` and `VENDOR_ASK_VERBS` seeded from the source. Red-proof: revert and the 7 asks above go red.
5. (a) Keyboard-aware pinned key (visualViewport) so Save and the field stay in view at 60 percent height; machine check at 0.6 times each sideways height.
6. (a) Dial tap target 44 px; test `env(safe-area-inset-*)` in the sideways block.
7. (a) Tighten theDesktopNextStep to exactly "1 late".
8. (c) Real people: a real phone sideways with a real keyboard, VoiceOver and TalkBack on the calm entry, WebKit, signed-in host.

## Not verified

Real phone, real keyboard, VoiceOver or TalkBack (accessibility tree only), WebKit, signed-in state, safe-area insets, asks I could not trigger (vendor, RSVP, conflict, catering count, COI, the other roughly 14 kinds), couples freshness after a budget answer, desktop money headline math, the builder's own 37-file list, the wedding rotation (not run), light theme beyond five cells, plan types beyond the 12 listed.

## Screenshots

Opened: `merge-cookout-844x390`, `merge-couples-844x390`, `merge-noDiet-844x390`, `merge-typed-kbd-PL3`, `merge-overBudget-844x390`, `merge-noGuests-844x390`. Saved but not opened: `live-cookout-844x390`. All under `hostv2/review-artifacts/hero-truth-score/shots/`.

## What I changed

Nothing in the product. Spec files for scoring live only under `harness/`; the regression specs wrote over tracked review screenshots in my merge worktree, which I did not commit.
