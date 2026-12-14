# The side rail says which one is selected (builder record, 12/14/2026)

Owner report 12/14/2026, approved proposal: in every layout that draws the side rail (desktop, iPad landscape), the selected place row (Next step, Your plan, The Day, After) and the selected plan tile (Money, Date, ...) barely differed from their neighbors. Branch `neu-rail-select`, from `origin/neu-preview` (`d3a692a1d`). This is a builder's record. It claims no score; an independent reviewer scores it.

## What changed

Three rules in `hostv2/src/neu-vp-shell.css` and one token in `hostv2/src/neuTokens.json`.

- **Place row `.srail-place.on`**: a 4px bar on its left edge (`::before`, `--neu-c-focus`, the token documented as "selected edges"), and a tint behind the row (`--neu-c-accent-30`, was `--neu-c-well`). The carved shadow, ink color and 650 weight are unchanged.
- **Plan tile `.srail-g:has(.srail-prog) > .srail-row.on`**: a 2px ring just inside its edge (`::before`, `--neu-c-focus`) and the same tint. The tile's own shadow, the amber "needs you" dot and the lifted or pressed states are untouched: the ring is a pseudo-element, so it does not compete with the box-shadow rules that mark done and needs-you. The dot still means "needs you", and it still reads on the tint (screenshots).
- **New token `size.railMark: 4`** (the bar's width). None fit: `bandR` is a radius, `dnSegDone` is the Next-step parts bar. Every other value is an existing token. No new color, no gradient, no new motion (the row's existing .14s color transition is all there is).
- Phone, bottom tabs (`.shell-tab`) and everything else: not touched.

## The measured numbers, before -> after

Every ratio is WCAG relative luminance of a **painted pixel** (a viewport screenshot at device scale 1, read with pngjs), so shadows, the tint and rims are already composited by the browser. Sample points: row bar = middle of the bar, 2px in from the left edge, mid height; tile ring = middle of the ring's left edge, mid height; "fill" = a pixel at the row's right end or 10px inside the tile, clear of labels and glyphs; each unselected sibling is sampled at the same offsets. The rail's ground is its computed opaque background. Text is the computed color against the painted fill. Source: the `RAILSEL` lines the spec prints (before: `/private/tmp/claude-501/s/510490168880/scratchpad/rail-before-spec.log`, after: `rail-after-dev.log`).

| Viewport | Theme | State | Indicator vs rail | Indicator vs its fill | Fill vs rail | Fill vs worst sibling | Text vs fill | Cue |
|---|---|---|---|---|---|---|---|---|
| desktop 1440x900 | dark | money-tile | 1 -> 6.21 | 1 -> 3.64 | 1 -> 1.71 | 1 -> 1.71 | 13.53 -> 7.92 | 0px -> 2px |
| desktop 1440x900 | dark | next-step-row | 1.12 -> 6.21 | 1.07 -> 3.69 | 1.05 -> 1.68 | 1.05 -> 1.68 | 14.17 -> 8.04 | 0px -> 4px |
| desktop 1440x900 | dark | your-plan-row | 1.12 -> 6.21 | 1.07 -> 3.7 | 1.05 -> 1.68 | 1.05 -> 1.68 | 14.17 -> 8.06 | 0px -> 4px |
| desktop 1440x900 | light | money-tile | 1 -> 4.97 | 1 -> 3.96 | 1 -> 1.26 | 1 -> 1.26 | 14.59 -> 11.63 | 0px -> 2px |
| desktop 1440x900 | light | next-step-row | 1.24 -> 4.97 | 1.17 -> 3.97 | 1.07 -> 1.25 | 1.07 -> 1.25 | 13.69 -> 11.64 | 0px -> 4px |
| desktop 1440x900 | light | your-plan-row | 1.24 -> 4.97 | 1.17 -> 3.93 | 1.07 -> 1.27 | 1.07 -> 1.27 | 13.69 -> 11.52 | 0px -> 4px |
| ipad 1180x820 | dark | money-tile | 1 -> 6.21 | 1 -> 3.64 | 1 -> 1.71 | 1 -> 1.71 | 13.53 -> 7.92 | 0px -> 2px |
| ipad 1180x820 | dark | next-step-row | 1.12 -> 6.21 | 1.07 -> 3.69 | 1.05 -> 1.68 | 1.05 -> 1.68 | 14.17 -> 8.04 | 0px -> 4px |
| ipad 1180x820 | dark | your-plan-row | 1.12 -> 6.21 | 1.07 -> 3.7 | 1.05 -> 1.68 | 1.05 -> 1.68 | 14.17 -> 8.06 | 0px -> 4px |
| ipad 1180x820 | light | money-tile | 1 -> 4.97 | 1 -> 3.96 | 1 -> 1.26 | 1 -> 1.26 | 14.59 -> 11.63 | 0px -> 2px |
| ipad 1180x820 | light | next-step-row | 1.24 -> 4.97 | 1.17 -> 3.97 | 1.07 -> 1.25 | 1.07 -> 1.25 | 13.69 -> 11.64 | 0px -> 4px |
| ipad 1180x820 | light | your-plan-row | 1.24 -> 4.97 | 1.17 -> 3.93 | 1.07 -> 1.27 | 1.07 -> 1.27 | 13.69 -> 11.52 | 0px -> 4px |

Reading it: the indicator (bar or ring) clears 3:1 against the rail, its own fill and every unselected sibling in every state, theme and viewport (4.97 to 6.21 against the rail; 3.64 to 3.97 against its own tint). Text on the selected fill stays at or above 7.9:1.

**Where this falls short of the literal proposal, said plainly.** The proposal asked for a filled or accented background at 3:1 against its surround. The tint itself measures 1.25 to 1.71 against the rail, not 3. The 3:1 is carried by the bar and the ring (WCAG 1.4.11 asks for the state indicator to clear 3:1; the spec's definition of "indicator" includes the border or bar you add, per the brief). A solid 3:1 fill would have been a bright block in the matte rail (the one-accent rule), and on a tile it would have buried the amber needs-you dot. If the owner wants the fill itself at 3:1, that is a design decision to take, not a bug left in.

**Selected text against an unselected row's text is unchanged (2.19 dark, 2.32 light).** That is the three-tier hierarchy working (ink against steel), and it was never what carried selection. It is not a guard in the spec for that reason.

## The spec: failed, then passed

`hostv2/e2e/railSelectedIsClear.spec.mjs` (desktop project only; the other projects skip). Per rail layout (1440x900 mouse; 1180x820 touch) and theme (dark, light): Next step selected, Your plan selected (tap on iPad), Money open. For each state: exactly one selected item of its kind, none of the other kind selected; a drawn cue (the `::before` has content, is 4px or 2px, opaque); indicator vs rail, vs own fill and vs every unselected sibling at least 3:1; the fill is visibly not a sibling's (at least 1.15:1); text at least 4.5:1 on its own fill. Hover on an unselected item draws no cue; keyboard focus on an unselected item has its own 2px ring and no cue; the selected item unfocused has no ring; focused and selected shows both (they are different shapes). Rotation 1180x820 -> 820x1180 -> 1180x820 with touch: the Money part survives, the upright layout draws no rail (dock only, no sideways scroll), and the tile's measured numbers are identical before and after the turn; Your plan stays the one selected place after a full turn. 390x844 draws no rail and keeps its shots. 820x1180 shows no rail by design (the rail starts at 1024), so it is asserted untouched.

All checks are `expect.soft`, so one run lists everything wrong. On the unfixed build (`origin/neu-preview`, 12/14/2026): **6 failed, 2 passed** (the 2 are the phone shots). A failure line, desktop dark, Money tile:

```
Error: [desktop-1440x900 dark] money tile {"kind":"tile","selected":["budget"],"count":10,"cueContent":"none","cueWidth":0,"cueSolid":false,"markVsRail":1,"markVsFill":1,"markVsSiblingsMin":1,"fillVsRail":1,"fillVsSiblingsMin":1,"textVsFill":13.53,...}
- Array []
+ Array [
+   "a drawn cue, not color alone (content none)",
+   "the cue has a shape, at least 2px (is 0)",
+   "the cue is opaque",
+   "indicator vs the rail >= 3 (is 1)",
+   "indicator vs its own fill >= 3 (is 1)",
+   "indicator vs every unselected sibling >= 3 (is 1)",
+   "the selected fill is visibly not a sibling's, >= 1.15 (is 1)",
+ ]
```

The Next-step row, desktop dark, fails the same list with "indicator vs the rail >= 3 (is 1.12)" and "the selected fill is visibly not a sibling's, >= 1.15 (is 1.05)". After the change: **8 passed** (`rail-after-dev.log`), and 8 of 8 again inside the full batch.

**Red-proof.** I restored the old `neu-vp-shell.css` (`git checkout`), rebuilt, and ran the spec: 6 failed, 2 passed (`rail-redproof.log`; the new `railMark` token stayed in, which is inert without the rules). Then I put the fixed file back (`cmp` identical), rebuilt, and `git diff` shows only the two source files (below).

## The existing suite, same files before and after

One Playwright batch of 37 spec files that touch the rail or shell (`rail-files.txt`), `--project=desktop --project=mobile --workers=3 --retries=0`, `AUTH_BYPASS=false npm run e2e:build` first, through the shared lock.

- Baseline on plain `origin/neu-preview` (with my new spec in it, red): 565 passed, 24 failed, 20 skipped (19.9 min). The 24 are my 6 plus 18 that were already failing: noSmallCapitalsOnTheBoard:72 (x2), moneyHasOneOwner:90 (x2), neuOpensAndAnswer GA10 (mobile), theStoreHeaderAndTheCart:157, typeParity x5 (desktop), and four I had not been told about: theDepthLookIsAccessible:21 (light), theDesktopNextStep:221 (the 1440x900 sidebar), theNavigationPackage (x3, phone 390x844), theSweepHoldsTheShell:128 (x2, dark and light).
- After: 550 passed, 39 failed, 20 skipped (44.1 min, the machine was heavily loaded). Of the 39, my spec is 0. 21 were not product failures: everyCtaLandsOnItsFieldWithTheHalo "every Your-plan tile opens the screen it names" (x3, a 240s test timeout), moneyGraph (x16) and moneyHasOneOwner:44 and :57, with "Target page, context or browser has been closed", "page.goto timeout" and browser-launch errors. I re-ran those four files plus mine in one batch: 226 passed, 2 failed, 16 skipped, and the 2 are moneyHasOneOwner:90 on both projects (known). The other 18 failures are the baseline's 18 (GA10 failed on the desktop project this time and on mobile in the baseline: a known failing test, one project each time).
- `npx vitest run`: before 38 files / 43 tests failed, after 38 / 43 with the identical 94 failing-name lines (`rail-vitest-before.names` vs `rail-vitest-after.names`). `theDepthLookShellAtWideWidths.test.mjs` (no raw px but 1 and 2, every token named exists in the token file, every selector scoped to `[data-neu]`) passes 7 of 7 with the change; the token-drift tests are inside that run.

## The phone and the upright iPad did not change

Same plan (Couples Trip seed, ?neu=1), 390x844, dark and light, the Your plan tab and Money open, old bundle vs new bundle, compared by pixel with pngjs (`rail-phone-compare.mjs`): **0 of 329,160 pixels differ in all four shots, max channel delta 0.** 820x1180 with Money open, dark and light: 0 pixels differ. Shots: `hostv2/review-artifacts/rail-select/phone-before-*.png` and `phone-after-*.png`.

## What I looked at

Opened and read as images (2x nearest-neighbor crops of the rail, before beside after, in `hostv2/review-artifacts/rail-select/side-by-side/`): desktop-1440x900 dark Your plan, dark Money, light Your plan, light Money; ipad-landscape-1180x820 dark Next step, light Money. Before: the plan row is a faintly darker pill and Money is a same-colored tile with a heavier label and a thin amber edge. After: a blue bar and tint on the row; a blue ring and tint on the tile, with the amber dot and lip still visible. **Not opened** (measured only): the other six side-by-sides (desktop dark/light Next step, 1180x820 Your plan in both themes, 1180x820 dark Money) and the full-page shots. Names are in the same folder.

## Weak selected states I saw and did not touch

- **Bottom tab `.shell-tab.on`** (phone and iPad dock): ink and weight 700 against ink2, the glyph in `--neu-now` and a pressed shadow (`neu.css:300`, `neu-states.css:57`). Not measured here; the same kind of weight-led state.
- **The collapsed rail**: `.srail-min` is `display:none` in the depth look (`neu-vp-shell.css:46`); the old `.srail-row.on` is a steel tint (`styles.css:5371`) outside `?neu=1`. Not measured.
- **Hover in the depth-look rail** draws nothing (the place rows' `background:none` and muted color outrank the base `.srail-row:hover`, from reading the CSS; the spec only asserts hover draws no selected cue). Tiles have no hover style. Not changed; it keeps hover distinct from selected, but a hover cue is absent.
- **Place rows when a section sheet is open**: no place is selected and only the tile is, so the rail shows one selected item, not two. That is the app's existing logic, kept.

## What I did not verify

- Real iPad and iPhone Safari (WebKit). Everything ran in headless Chromium with touch emulation; 1180x820 and 820x1180 are stand-ins, not a device.
- Real devices, real touch (the tap on Your plan was `tap()`), and the :active (pressed) tile state with the ring.
- Color-vision simulation. The ring and bar are a shape plus a color; the blue against the page is 4.97 to 6.21:1, but I did not simulate deuteranopia or protanopia.
- The owner's own eye. The ratios are measured; whether the bar-and-tint reads as the right amount of loud in the matte rail is a design call I have not heard.
- The design canvas (`gen/` boards) was not updated; the token is in the shared `neuTokens.json` the canvas reads.
- The four baseline failures I was not told about (theDepthLookIsAccessible:21, theDesktopNextStep:221, theNavigationPackage x3, theSweepHoldsTheShell:128) were failing before this change and were not investigated. theDesktopNextStep:221 asserts the 1440x900 sidebar, so it cannot guard this change.
