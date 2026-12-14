# The selected rail mark, made quieter (builder record, 12/14/2026)

Owner ruling on the live preview (`71ae62833`): "selected state is too strong." Branch `neu-rail-softer`, from `origin/neu-preview` (`71ae62833`). This is a builder's record. It claims no score; an independent reviewer scores it.

## Assumption

The owner wants a calmer mark, not a return to the weak original. The original (before 12/14) was a weight change only (650 vs 500) with a bar or ring that did not exist: indicator against the rail measured 1.0 to 1.24. So this keeps ONE non-color cue that still clears 3:1 against the rail and against every unselected sibling, and cuts everything else back. If the owner meant "go all the way back", that is the BEFORE column of the side-by-sides and a one-line change; it is not what I built.

## What changed

Two rules in `hostv2/src/neu-vp-shell.css`, one value in `hostv2/src/neuTokens.json`, one spec.

- **Place row `.srail-place.on`**: the 4px bar becomes 3px (token `size.railMark`, 4 to 3). The accent tint (`--neu-c-accent-30`) is gone; the fill goes back to the carved well (`--neu-c-well`) it had before 12/14. Shadow, ink, weight 650 unchanged.
- **Plan tile `.srail-g:has(.srail-prog) > .srail-row.on`**: the 2px ring and the tint are gone. The tile carries the same 3px bar on its left edge instead (`::before`, `--neu-c-focus`), starting where the key's corner stops curving (`top` and `bottom` are `--neu-r-keyBig`) so it never leaves the edge. The tile's own shadow, the amber "needs you" dot and lip, and the lifted and pressed states are untouched.
- **Tokens only.** No new token and no new color: `railMark` already existed (value 4 to 3), `--neu-r-keyBig`, `--neu-c-focus`, `--neu-c-well`, `--neu-sz-bandR` are existing. The tile bar reuses `railMark` (one width for the one cue).
- Phone, the dock and everything outside the rail are not touched.

## The options I evaluated, and measured

Candidates were injected as CSS over the built bundle (`bypassCSP`, not committed) and measured by the real spec's own code, 1440x900, all three states, dark and light. "Cue share" is new: the fraction of the item's own box painted in the cue's color, read from the screenshot (every pixel within 24 per channel of the cue color). "Fill vs rail" is the painted fill against the rail's ground.

| Option | Row: cue vs rail (dark / light) | Row: cue share | Row: fill vs rail | Tile: cue vs rail | Tile: cue share | Tile: fill vs rail | Verdict |
|---|---|---|---|---|---|---|---|
| C0 live `71ae62833`: 4px bar + accent tint; 2px ring + tint | 6.21 / 4.97 | 0.0089 | 1.68 / 1.27 | 6.21 / 4.97 | 0.077 / 0.071 | 1.71 / 1.26 | too strong (owner) |
| C4: 3px bar + tint kept; 1px ring + tint | 6.21 / 4.97 | 0.0068 | 1.68 / 1.27 | see note | 0.030 / 0.025 | 1.71 / 1.26 | the tint is most of the loudness; still loud |
| C5: 3px bar + well; 2px ring, no tint | 6.21 / 4.97 | 0.0068 | 1.05 / 1.07 | 6.21 / 4.97 | 0.077 / 0.071 | 1.00 | row quiet; the ring alone is as loud as the live one by share |
| C1: 3px bar + well; 1px ring, no tint | 6.21 / 4.97 | 0.0068 | 1.05 / 1.07 | see note | 0.030 / 0.025 | 1.00 | quiet, but a 1px line on a touch target |
| C3: 2px bar + well; 1px ring | see note | 0.0044 | 1.05 / 1.07 | see note | 0.030 / 0.025 | 1.00 | thinnest; not chosen (below) |
| C6: 3px bar, no fill; 1px ring | 6.21 / 4.97 | 0.0068 | 1.01 / 1.00 | see note | 0.030 / 0.025 | 1.00 | row loses its carved well; no gain in quiet |
| **C2 chosen: 3px bar + well; 3px bar, no tint** | **6.21 / 4.97** | **0.0068 to 0.0071** | **1.05 / 1.07** | **6.21 / 4.97** | **0.013 to 0.0135** (final, taller-inset bar) | **1.00** | **quietest that clears the checks** |

**Note on "see note".** The spec samples the mark at a fixed pixel (row: 2px in; tile: 1px in). A 2px bar or a 1px ring does not cover that pixel, so those cells read 1.0 to 1.12 and that is a sampler miss, not a verdict on the shape; I did not re-sample them at a closer offset. I did not need to: 1px and 2px marks were not chosen for a different reason, which is that they are the thinnest cue on the smallest touch target (46px rows, 66px keys) and the 3px bar is the same weight as the Next-step parts bar (`dnSegOpen: 3`). Say so if you want to try 2px; it is a one-value change to `railMark`, and the ceiling would still pass.

What I took from the table: the loudness was mostly the tint (1.68 against the rail in dark) and the ring (7.7% of the tile's box painted blue), not the row's bar. A bar of any width has contrast 6.21 / 4.97 against the rail, so the width only trades quiet against how easy it is to hit with the eye. The ring on tiles cannot be made quiet except by making it so thin it stops being clear; a bar, the same vocabulary the rows use, is quiet and clear.

## Before, live, after (final numbers)

Source: `RAILSEL` lines printed by `railSelectedIsClear.spec.mjs` (live: `rail-softer-live-red.log`; new: `rail-softer-new.log`, scratchpad). Same sample points as the first audit. Every ratio is WCAG relative luminance of a painted pixel.

| Viewport | Theme | State | Bar vs rail | Bar vs siblings | Cue share of box | Fill vs rail | Text vs fill |
|---|---|---|---|---|---|---|---|
| desktop 1440x900 | dark | money-tile | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.077 -> 0.013 | 1.71 -> 1 | 7.92 -> 13.53 |
| desktop 1440x900 | dark | next-step-row | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.0089 -> 0.0068 | 1.68 -> 1.05 | 8.04 -> 14.17 |
| desktop 1440x900 | dark | your-plan-row | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.0089 -> 0.0068 | 1.68 -> 1.05 | 8.06 -> 14.17 |
| desktop 1440x900 | light | money-tile | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0711 -> 0.013 | 1.26 -> 1 | 11.63 -> 14.59 |
| desktop 1440x900 | light | next-step-row | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0089 -> 0.0068 | 1.25 -> 1.07 | 11.64 -> 13.69 |
| desktop 1440x900 | light | your-plan-row | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0089 -> 0.0068 | 1.27 -> 1.07 | 11.52 -> 13.69 |
| ipad 1180x820 | dark | money-tile | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.0769 -> 0.0135 | 1.71 -> 1 | 7.92 -> 13.53 |
| ipad 1180x820 | dark | next-step-row | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.0093 -> 0.0071 | 1.68 -> 1.05 | 8.04 -> 14.17 |
| ipad 1180x820 | dark | your-plan-row | 6.21 -> 6.21 | 6.21 -> 6.21 | 0.0093 -> 0.0071 | 1.68 -> 1.05 | 8.06 -> 14.17 |
| ipad 1180x820 | light | money-tile | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0707 -> 0.0135 | 1.26 -> 1 | 11.63 -> 14.59 |
| ipad 1180x820 | light | next-step-row | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0093 -> 0.0071 | 1.25 -> 1.07 | 11.64 -> 13.69 |
| ipad 1180x820 | light | your-plan-row | 4.97 -> 4.97 | 4.97 -> 4.97 | 0.0093 -> 0.0071 | 1.27 -> 1.07 | 11.52 -> 13.69 |

Reading it: the bar still clears 3:1 against the rail and against every unselected sibling (4.97 to 6.21, unchanged); what dropped is everything around it: the tile's painted cue share 0.071-0.077 to 0.013-0.0135 (about 5.5x less), and the fill against the rail 1.25-1.71 to 1.00-1.07. Text on the selected fill went up (7.9 to 13.5+) because the fill is the plain well again. The amber needs-you dot sits on the tile's own face now (no blue tint behind it); it reads as it did before 12/14 (opened the images: the dot and the amber lip are plainly visible in the NEW column).

## The new "not too loud" check, and how its numbers were chosen

Added to `hostv2/e2e/railSelectedIsClear.spec.mjs`, run on every state, theme and viewport (`expect.soft`, so one run lists everything wrong):

- **Cue share of the box** at most **0.008** for a place row and at most **0.018** for a plan tile (the fraction of the item's own box painted in the cue color, pixel-counted from the screenshot).
- **Selected fill vs the rail** at most **1.10** (the tint ceiling, WCAG ratio of the painted fill to the rail's ground).

How the numbers were picked: from the measurements above. Quiet mark: row 0.0068 to 0.0071, tile 0.0130 to 0.0135, fill 1.00 to 1.07. Loud marks measured: 4px bar 0.0089 to 0.0093, ring 0.071 to 0.077, 1px ring 0.0245 to 0.0296, tint 1.25 to 1.71. Each ceiling sits 13% to 35% above the quiet mark and below every loud variant, so it passes the quiet mark and fails a 4px bar, any ring and any tint. They are tight on purpose; if a design change legitimately moves them, the number is edited in the spec's `MAX_*` line next to the comment that records how it was chosen, which is the point.

Also, assertions that still hold and were kept: exactly one selected; a drawn cue (content set, opaque); indicator vs the rail, vs its own fill and vs every unselected sibling at least 3:1; selected text on its fill at least 4.5:1; hover on an unselected item draws no cue; keyboard focus on an unselected item has its own 2px ring and no cue; the selected item unfocused has no ring; focused and selected shows both; iPad rotation 1180x820 to 820x1180 and back (touch) keeps the Money tile with identical measured numbers, 820x1180 draws no rail and no sideways scroll; the phone draws no rail.

**Relaxed or changed, and why.**
- REMOVED: "the selected fill is visibly not a sibling's, at least 1.15". It required the tint (the original fill was 1.05; the tint was 1.25 to 1.71) and so asserted exactly what the owner ruled too loud. What distinguishes selected from unselected is now the cue, and that is asserted by "indicator vs every unselected sibling at least 3:1" (6.21 and 4.97), which stays.
- TIGHTENED, not relaxed: the minimum cue width is now 3px for tiles too (was 2px for the ring).
- CHANGED: the cue reader accepts a filled bar or a bordered ring (it measures whichever the CSS draws), so a ring can be put back and watched failing.
- CHANGED: shots go to `hostv2/review-artifacts/rail-softer/` (were `rail-select/`).

## Test first, then red-proof

1. **The new check fails on the live CSS.** Built `71ae62833` (before any CSS change) and ran the updated spec: **6 failed, 2 passed** (the 2 are the phone shots). Failure lines, desktop dark: tile `"the cue is not too loud: painted cue share of the box <= 0.018 (is 0.077)"` and `"the fill is not too loud: selected fill vs the rail <= 1.1 (is 1.71)"`; rows `"... painted cue share of the box <= 0.008 (is 0.0089)"` (and the fill, 1.68). Log: `rail-softer-live-red.log` (at that moment the tile ceiling was a provisional 0.025; it was tightened to 0.018 once the final bar measured 0.0135; 0.077 fails both).
2. **It passes on the softened CSS: 8 of 8** (`rail-softer-new2.log`).
3. **Red-proof, the loud CSS put back.** `neu-vp-shell.css` and `neuTokens.json` restored from `71ae62833`, rebuilt: **6 failed, 2 passed** (`rail-softer-redproof.log`). Then the quiet files restored (`cmp` identical to the saved copies), rebuilt.
4. **Red-proof, one fault at a time: the tint only.** Quiet CSS with only the row's `--neu-c-accent-30` fill put back: **6 failed, 2 passed**; every failure is the fill ceiling (`is 1.68` dark, `is 1.27` light) and nothing else (`rail-softer-tintonly.log`). Quiet files restored and rebuilt again.

## The existing suite

Playwright, `AUTH_BYPASS=false npm run e2e:build` first, then the 22 files named in the brief (railSelectedIsClear, railCollapse, railTileWordsFit, theRailIsTheList, yourPlanIsAColumnAndAPanel, yourPlanIsMasterAndDetail, theDepthLookIsAccessible, theDepthLookFitsSmallScreens, theCalmTopInTheDepthLook, theShellAtIpadAndDesktopWidths, theIpadShellHasASidebar, theIpadPortraitShellHasAMenu, theShellHasFourTabs, theNewShellIsTheDefault, theNewShellKeepsEveryFeature, theSweepHoldsTheShell, theNavigationPackage, moneyGraph, moneyHasOneOwner, aPhoneOnItsSideWearsTheShell, neuOpensAndAnswer, everyCtaLandsOnItsFieldWithTheHalo), `--project=desktop --project=mobile --workers=3 --retries=0`, through the shared lock (15.7 min). **393 passed, 20 skipped, 12 reported failures, 0 flaky.** `railSelectedIsClear` is 8 of 8 inside the batch.

The 12, by name:

- Known, same as plain preview: moneyHasOneOwner:90 (desktop and mobile), theDepthLookIsAccessible:21, theNavigationPackage:158 and :233 (x2; :233 is `ERR_CONNECTION_REFUSED` on `127.0.0.1:5244`, because the spec hardcodes 5244 and my local port remap moved that server to 9244; it is the known failure and also a harness artifact of the remap), theSweepHoldsTheShell:128 (x2, dark and light), theNewShellKeepsEveryFeature:191.
- The sweep's marked OWNER ITEM lines in everyCtaLandsOnItsFieldWithTheHalo (:87 the light-theme halo, :199 every plan part at iPad landscape): printed as failures, counted as passes per the brief.
- **One not on the brief's list: neuOpensAndAnswer GA10 (desktop)**, `the guests' opened tokens ... expect(width).toBeGreaterThanOrEqual(44), received 43.99999237060547`: a sub-pixel width on the guest tokens, nowhere near the rail. It is flaky: on my build in isolation, 5 passes and 1 failure in 6 runs (same message); on plain preview (`71ae62833`, built here) 3 passes and 0 failures in 3 runs. That is a small sample and I cannot rule out that my change shifts it; I do not see how a rail rule could. The first audit also recorded GA10 failing on plain preview (mobile). Flagging it rather than calling it clean.

`npx vitest run` from `hostv2`: this branch 38 files / 43 tests failed; plain preview (`71ae62833`, run in its own worktree) 38 / 43; the failing-name lines are identical (94 lines each, `diff` empty). `test/theDepthLookShellAtWideWidths.test.mjs` (every token named exists, no raw px, scoped to `[data-neu]`) passes 7 of 7.

## The phone and the upright iPad did not change

Same plan (Couples Trip seed, `?neu=1`), 390x844 (the Your plan tab, then Money open) and 820x1180 (Money open), dark and light, live bundle vs this bundle, compared pixel by pixel with pngjs: **0 pixels differ in all six shots** (329,160 pixels for each phone shot, 967,600 for each iPad shot; max channel delta 0). Shots: `hostv2/review-artifacts/rail-softer/phone-before-*`, `phone-after-*`, `before-ipad-portrait-*`, `after-ipad-portrait-*` ("before" there is the live `71ae62833`; the first audit already showed these layouts identical to the pre-12/14 state).

## The owner's open call: how quiet is right

Side-by-sides at 2x, three columns (BEFORE the 12/14 change, LIVE `71ae62833` that was ruled too strong, NEW), in `hostv2/review-artifacts/rail-softer/side-by-side/`: `desktop-1440x900` and `ipad-landscape-1180x820`, each `dark` and `light`, each `plan` (the rows) and `money` (the tiles). The BEFORE column is the live bundle with the new rules cancelled by injected CSS, so it is the same page, same data.

**I opened and looked at these four:** desktop-1440x900-dark-money, desktop-1440x900-light-plan, ipad-landscape-1180x820-dark-plan, ipad-landscape-1180x820-light-money. **Not opened (measured by the spec, not seen):** desktop dark-plan, desktop light-money, ipad dark-money, ipad light-plan. What I saw: the NEW bar is clearly there and clearly different from BEFORE in all four, the tile no longer glows, the amber dot and lip read as in BEFORE. A judgment I cannot make for him: whether a 3px bar and a weight change is the right amount. The knobs, in order of how much they would change the look: (1) the bar's width, one token (`size.railMark`), 2 to 4; (2) whether the row keeps the carved well (the BEFORE look has it) or not (candidate C6 measured it, fill 1.0); (3) a faint tint, which would need a new token, because the existing accent tints start at 30% (1.25 to 1.71 against the rail) and no fainter one exists; I did not add one. If the bar reads too quiet on his iPad, the order to put things back is tint, then bar width, and the ceilings in the spec move with it.

## What I did not verify

- Real iPad and iPhone Safari (WebKit), real touch. All runs were headless Chromium (touch emulation, `tap()`); 1180x820 and 820x1180 are stand-ins, not a device. The bar is a plain absolutely positioned pseudo-element and the colors are tokens, so I expect no difference, but expecting is not testing.
- Color-vision simulation. The mark is a shape and a color; blue against the page measures 4.97 to 6.21:1, but I did not simulate deuteranopia or protanopia.
- The owner's own eye on the real screen (see the open call above).
- The 2px bar and 1px ring cells in the options table (sampler miss, said above), and the `:active` (pressed) tile with the bar.
- The design canvas (`gen/` boards) was not updated.
- Four of the eight side-by-sides were not opened.
