# Who's going on a trip for two could not be scrolled (December 14, 2026)

Owner report, December 14, 2026: "cant scroll to 2nd name". Fixed on branch `neu-pair-scroll` (from `origin/neu-preview` `d3a692a1d`). The builder wrote this and does not score it.

## Root cause

`hostv2/src/PairTravelers.jsx` rendered `<div className="pt" data-pair-travelers>` straight inside `.gk-app`. Every other page in the guests kit wraps its content in `<main className="view" data-view="...">` (GuestsPage, InvitePage, InviteDesignPage, InviteMessagePage, InviteRulesPage, UpdatesPage, PartPage, NeuGuestsPair, NeuInviteDesign). `src/guestsKit/kit.css` gives `.gk .view` `flex:1; overflow-y:auto`, and the layer `.gk.gk-v2` (`hostv2/src/guestsKitSkin.css`) is `overflow:hidden`. With no `.view`, nothing in the ancestor chain scrolled, so the page was clipped to the frame. The nav was also inside `.pt` instead of a direct child of `.view`, which `kit.css` expects on tablet and desktop (`.gk .tablet .view > .navbar` is positioned absolutely in the 60 px bar).

## Fix

`PairTravelers.jsx`: the page is now `<main className="view" data-view="pair-travelers">`, with `{nav}` as its direct child and the existing `.pt` block (`data-pair-travelers`) inside it. `neu-travelers.css`: one rule, `[data-neu] .view > .pt { padding: 0 }`, so the plates take the `.view` inset (16 px on a phone) instead of stacking the `.pt` padding on top of it (they would otherwise sit at 34 px). The plates, chips and allergy heading are untouched.

## Repro numbers (before, unfixed build; last field of traveler 2 "Emergency contact", `scroller: null`, nothing scrolls)

| Size | New look (`?neu=1`): field top / bottom | Old look: field top / bottom |
|---|---|---|
| 390x844 | 1982 / 2028 | 1440 / 1488 |
| 360x780 | 2090 / 2136 | 1530 / 1578 |
| 820x1180 | 1674 / 1720 | 1314 / 1362 |
| 1180x820 | 1566 / 1612 | 1041 / 1089 |
| 1440x900 | 1458 / 1504 | 1061 / 1109 |

After the fix the field is inside the screen and its scroll area at every size and both looks, and a finger or click on its center lands on the field.

## The test (red, then green)

`hostv2/e2e/pairTravelers.spec.mjs`, new block "Who's going scrolls to the second traveler", desktop project only: 12 tests (5 sizes x 2 looks, plus the iPad turned from 820x1180 to 1180x820 in each look). Each opens Who's going, checks the back key and title are not covered, scrolls the way the device does (mouse wheel on desktop; a CDP touch swipe on phone and iPad), then asserts the last field of traveler 2 is whole inside the screen and its scroll area, that `elementFromPoint` at its center is the field (no fixed bar over it), and that it takes typing. The rotation test types, turns the iPad, and asserts the text is kept and the field is reachable again.

- Unfixed build, run 1 (`pair-run1-unfixed.log`): **12 failed**, all on `expectReachable`, e.g. `Error: the last field ends inside the screen and its scroll area, {"top":1982,"bottom":2028,"vh":844,"scroller":null,...}  Expected: <= 844  Received: 2028`.
- Fixed build, run 2 (`pair-run2-fixed.log`): **91 passed, 18 skipped, 0 failed** (the skips are the mobile project, which these tests leave out; the batch was pairTravelers, everyCtaLandsOnItsFieldWithTheHalo, theGuestsKitOpensInHostv2, theGuestsBarHasThePageBehindIt, bxaGuests, aTagWhereGuestsLook, plus a throwaway screenshot spec, not committed). The same six files on the unfixed build, run 1: 73 passed, 12 failed (all mine), 12 skipped; the two `OWNER ITEM` expected failures in everyCtaLandsOnItsFieldWithTheHalo print an X and count as passes in both runs. No pre-existing failure appeared in these six files.
- `npx vitest run` in hostv2: 1396 tests, 43 failed, 68 failed suites on both my branch and a plain `origin/neu-preview` worktree; the sets of failing names are identical (compared by name).

## Red-proof

With `PairTravelers.jsx` restored to `origin/neu-preview` (no `.view` wrapper) and the CSS rule left in, rebuilt: pairTravelers on desktop gave **12 failed, 2 passed** (the 2 are the pre-existing tests). Restored the fix; `git diff` of the source shows only the wrapper (4 lines added, 2 removed) and the one CSS rule.

## Layout measured after the fix (new look; `measure-after.json`)

| Size | Back key | Title | Plates (left / right edge) | Overlap |
|---|---|---|---|---|
| 390x844 | x 10, y 4-48 | y 66-98 | 16 / 374 (16 px each side) | none: title, subline, plates in order |
| 820x1180 | x 24, y 6-50 | y 152-184 | 54 / 766 | none |
| 1440x900 | x 356, y 6-50 | y 60-92 | 364 / 1044 (rail to the left) | none |

Scrolled to the bottom, traveler 2's plate ends at y 820 (phone), 1124 (iPad) and 868 (desktop), inside the screen.

Screenshots in `hostv2/review-artifacts/pair-scroll/`: `before-*` (the unscrolled page; it could not scroll) and `after-*-top.png` / `after-*-bottom.png` at 390x844, 820x1180 and 1440x900, both looks. I opened after-phone-390x844-new-bottom, after-ipad-portrait-820x1180-new-top and after-desktop-1440x900-new-bottom; I did not open the old-look images or the `before-*` images (the before state is covered by the numbers above). In the iPad image the pane starts with an empty 60 px band above "Who's going": that is the kit's reserved bar (`.gk .tablet .view` border-top), as on the other kit pages, not new.

## Other pages checked

Every page `GuestsKitV2` renders has a `.view` wrapper except this one, by reading the source: Guests (`GuestsPage` and `NeuGuestsPair`), Your invite, Design your invite (and `NeuInviteDesign`), Message, Rules, Updates and questions. Not found: any other page passed in without `.view`. Not measured: the Updates summary column (`UpdatesSummary`, an `aside` beside `UpdatesPage`'s own `.view` at the split layout), because it is short static content; I did not run a scroll measurement on any of the other pages. Nothing else changed.

## Not verified

- Real iPad or iPhone Safari touch scrolling: the touch tests are Chromium with CDP-synthesized touch, not WebKit and not a finger.
- Rubber-band and overscroll behavior at the ends of the page.
- The on-screen keyboard covering the lower fields (Emergency contact is the last field, near the bottom of the frame).
- The old look was measured and tested but its screenshots were not opened.
