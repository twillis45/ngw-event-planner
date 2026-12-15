# The Next step headline's size: independent re-score, round 2 (2026-12-15)

Scorer (not the builder). Build under test: `origin/neu-preview` at `4e87ca844` (round 2, `neu-hero-size-2`, merged with hero-truth and bar-accent), built alone in its own worktree. Round 1 is `2026-12-15_HERO_SIZE_SCORE.md` (7.4). Bar 8.0.

## Score: 8.3 / 10 for "the hero fits and reads at every size". Clears 8.0.

The two things that held round 1 under 8.0 are fixed: the four steps are gone (one continuous size, no jump), and the phones no longer lose their keys under the tab bar. What keeps it from more: the scrolling headline on a phone gives no visual cue that it scrolls and its PageDown and End keys do nothing; the landscape phone still fails the whole-hero rule (hero-truth's, as the builder said); the one-character step claim is a little off.

## What I ran

- One build of `4e87ca844` (`AUTH_BYPASS=false npm run e2e:build`), `pwslot.sh` with `PWSLOTS=4 PWWORKERS=2`, one run at a time. Every run ended with a summary line.
- My round-1 matrix harness, re-pointed: the label is swapped into the real `h2.ask`; the build fits it itself (a MutationObserver on the text), so there is no tier emulation any more. I wait two frames after each swap. 54 labels (20 longest, 20 random, 10 shortest, 6 at the old tier edges) x 8 viewports x neu and default x light and dark = 1,728 cells. The bottom edge on phones is now the real `.shell-tabs` top.
- A per-character sweep (the longest label cut at every length from 14 to 442) at 1440x900, 1180x820, 820x1180, 390x844, 360x740.
- Keyboard, accessibility tree and wheel on the scrolling box at 360x740, 390x844 and 844x390; 200 and 400 percent zoom as 720x450 and 360x225.
- 18 spec files that touch the hero, desktop and mobile projects: 325 tests.
- Not run: iOS Dynamic Type, a real device, a screen reader (only Chromium's accessibility tree), forced colors, a user stylesheet, browser minimum font size, right-to-left, CJK, italic. The vitest file `theNextStepHeadlineFitsContinuously` was not run by me.

## Matrix: cells failing the fit rule

The rule is the round-1 rule (headline at most 4 lines or 30 percent of the screen, or inside a scrolling box; first line at scrollTop 0; late line, keys, Plan parts strip and hint above the real bottom edge; no ancestor clip, ellipsis or line clamp). Round-1 numbers in brackets are the merge of hero-size and hero-truth.

| Viewport | neu dark | neu light | default dark / light |
|---|---|---|---|
| 390x844 | 0 [9] | 0 [9] | 1 / 1 |
| 360x740 | 0 [36] | 3 (a 1px miss, see below) [36] | 8 / 8 |
| 820x1180 | 0 | 0 | 0 |
| 1180x820 | 0 | 0 | 0 |
| 1280x720 | 1 (the 442-character label, 11 lines, 33 percent, at the 20px floor) | 1 | 0 |
| 1440x900 | 0 | 0 | 0 |
| 1920x1080 | 0 | 0 | 0 |
| 844x390 | 54 | 54 | 43 / 44 |

Neu total: 100 of 432 per theme in round 1, now 55 of 432 dark and 58 of 432 light, and all of the rest are the landscape phone plus those four cells. Leaving out 844x390, neu has 1 failing cell in dark and 4 in light, out of 378 each.

- The three light cells at 360x740 are the 40, 41 and 45-character labels: the Plan parts strip ends at 673 against a tab bar top of 672. One pixel. Dark passes the same labels. The builder did not re-matrix light; light is a pixel worse than dark in this one place and identical everywhere else.
- Default look, phones: the longest 8 labels at 360x740 and the longest at 390x844 sit at the 20px floor and run 11 to 14 lines (up to 38 percent of the screen) with no scrolling box. Their late line is still above the tab bar. The default look 1280 and 1440 are now clean (round 1: 20 and 15 failing).
- 844x390: all 54 fail, because the Plan parts strip is below a 390px screen for every label. The headline is no longer the problem: it is at most 17 percent of the screen (28 labels in a scrolling box), against 61 percent in round 1.
- Key sizes in every neu cell: "Open the list" at least 54px, "Mark done" at least 44px (round 1: 32px). Fixed.

## The claims

- Continuous fit, no inline `!important`: confirmed in the source (`--ask-fit` custom property, read by one rule). Short labels are untouched; a 41-character label is back at 46px at 1440x900 (screenshot opened: two lines, same as today).
- Monotone: 0 upward moves in any sweep.
- Per-character step, claim `max(1.01px, 5 percent)`: NOT quite true. Largest drop for one added character: 4.4 percent at 1440 (45 to 43px), 4.3 percent at 820, 4.8 percent at 390, 5.4 percent at 1180 (37 to 35px), 7.1 percent at 360 (28 to 26px, at 70 characters). Sizes move in whole pixels, so the step is 1 or 2px; at 28 to 37px a 2px step is 5 to 7 percent. Round 1's one-character jump was 17 to 35 percent; this is 1 to 2px, visually continuous. A rounding detail, not a design problem.
- The headline floor and the hierarchy: the right rail's Today item is 15px; the headline is at least 20px at the floor (1.33x) and 25px for the 442-character label at 1440 (1.67x), 21px or more at 1180 (1.4x). Hierarchy complaint resolved (screenshot opened: the rail's text is now clearly a second tier).
- Long strings: `overflow-wrap: anywhere`. At 1440x900 the 249-character URL now wraps into 7 lines at 32px inside the card (round 1: 2,062px wide, off both edges, printed over the rail; screenshot opened). The 68-character single word wraps. Fixed.
- Zoom 200 percent (720x450): the 442-character label is at 20px in a scrolling box (3 lines, 66px); 400 percent (360x225) the same. At both, nothing is lost off the end.

## The scrolling box (360x740, 390x844, 844x390)

When 20px cannot fit above the tab bar the headline keeps its place and scrolls inside itself (`data-ask-box`, `tabindex="0"`, `overflow-y:auto`). At 360x740 the 442-character label shows 5 of 15 lines (105 to 109px), 10 of 13 lines at 390x844, 3 of 11 at 844x390. Is that acceptable?

- Reachable by keyboard: yes. Tab reaches it in 6 to 7 stops at the phone sizes (21 at 844x390, after the side navigation). Focus shows a solid 2px blue outline.
- Announced: partly. The accessibility tree gives `heading "<the full 442 characters>"`, so a screen reader reads all of it, but there is no role, no label and nothing that says the heading scrolls (not tested with a real screen reader).
- Not clipped: the text is complete (scrollHeight 303 against 109 at 360) and reachable. By keyboard I measured: ArrowDown scrolls it 40px a press, Space scrolls a page, the mouse wheel scrolls it, but PageDown and End do NOT move it (12 PageDown presses left scrollTop at 0 while 194px were left). Reading a long headline by keyboard is possible but not by the usual keys.
- The weakness is sight, not reach: screenshots I opened (dark 360x740 focused, light 360x740) show a headline that stops mid-sentence ("... General Order No. 3 (Galveston,") with no fade, no scrollbar and no "more", and in the focused-and-scrolled shot the first and last lines are cut through the middle of the letters. A person who does not scroll it will read it as truncated. It is acceptable only for the 9 to 23 longest labels (2 percent of labels) and only with a cue.

## Merge-sensitive: 844x390 and hero-truth

Unchanged by round 2 where it matters: hero-truth's rail-hides rule gives the headline a full-width column; the new fit and box then hold it to 17 percent of a 390px screen at most. The strip below the screen is the remaining failure. `aShortLandscapeFitsEveryAsk` and `heroTellsTheTruth` pass.

## Specs (desktop and mobile projects, 325 tests, `4e87ca844`)

315 passed, 10 failed. Failing names, against the known-red list:
- on the known list: noSmallCapitalsOnTheBoard:72 x2 (390x844, 1194x834), typeParity x4 (the rail list and the "one scale" test at 1194x834, and their `?shell=old` twins), theNavigationPackage:158, theDesktopNextStep:301 (was :221, the same sidebar-at-1440x900 test, moved by the merge), theDepthLookIsAccessible:21 (focus rings in light), neuOpensAndAnswer GA10 (43.99999 against 44: the flaky name, passed in round 1 on live and on the merge).
- Not on the list: none.
- The builder's new `heroHeadlineScoreFixes`, `aShortLandscapeFitsEveryAsk`, `heroHeadlineFitsItsCard` and `heroTellsTheTruth` all pass. typeParity: the same 4 as round 1, no new name.
- The type ladder: the size is now `--ask-fit` (a custom property) bounded by the `count` token at 20px, no inline `!important`: the round-1 "off-ladder mechanism" complaint is fixed; the floor is still the `count` role.

## Ranked fix list

1. (a) A cue on the scrolling headline: an edge fade or a visible scrollbar, `role="group"` with an `aria-label` that says it scrolls, and PageDown and End working when it has focus. Machine check: at 360x740 with the longest 20 labels, the box has a visible scroll cue (computed fade or scrollbar width above 0), an accessible name containing "scroll", and a keyboard script (Tab to it, PageDown, End) moves `scrollTop` to the end; red-proof by removing the cue.
2. (a) 844x390: fit the Plan parts strip (or let it sit below a short screen by rule) so that the whole-hero rule can pass; today 54 of 54 fail it for every label. Check: the 844x390, 740x360 and 667x375 cells over the longest 20 plus shortest 10; red-proof by deleting the rail-hide rule.
3. (a) Default look on phones: box the longest labels (13 to 14 lines at the floor, 38 percent) the way neu does. Check: default 360x740 and 390x844 matrix cells; red-proof by turning the box off.
4. (a) The 1px: neu light 360x740 for 40 to 45 characters, and the 1280x720 442-character label (11 lines at the floor, 33 percent): either box it as on the phone or allow 33 percent in the rule. Check: the same matrix cells in light; red-proof by restoring the pixel.
5. (a) Make the per-character claim true or reword it: step the size by 1px at most, or state "at most 2px". Check: the sweep with the bound.
6. (b) Owner: is a scrolling headline acceptable for the 2 percent of labels over about 300 characters, or should those labels be split into a title and a detail line (text change, not made)?
7. (c) Real people: a real 360px Android phone, iOS Dynamic Type at the largest sizes, a screen reader on the scrolling box, a real 200 percent browser zoom.

## Screenshots

Opened: `r2-neu-dark-1440x900-442.png`, `r2-neu-dark-1440x900-edge41.png`, `r2-neu-dark-1440x900-url.png`, `r2-neu-dark-360x740-boxed-focus-scrolled.png`, `r2-neu-light-360x740-442.png`. Generated and measured, not opened: the rest of the folder (390x844, 844x390 boxed top, default look, the zoom set, the scrolled-to-end shot), under `hostv2/review-artifacts/hero-size-score-r2/`. Raw rows and the scripts are in its `harness/` folder.

## Not verified

Everything under "Not run"; PageDown and End were tested with Chromium only; the tab bar top is now measured from `.shell-tabs`, but the dock's own shadow or safe-area padding on a real iPhone is not; the builder's matrix numbers were not read, only re-derived by mine.
