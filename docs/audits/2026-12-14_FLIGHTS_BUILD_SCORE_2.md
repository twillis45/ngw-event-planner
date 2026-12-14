# Flights "Getting here" Compare and Drafts build: independent re-score (December 14, 2026)

Reviewer is not the builder and did not write the 7.8 report. Code: `merge-money7` = `d3a692a1d` (the builder's fixes are `0dfeccc24`), reused `hostv2/dist` built December 14 01:32 (it contains the fix CSS; the behavior of the JS fixes is measured below, not assumed). Everything ran in headless Chromium (Playwright, Chromium only) under the shared lock; one batch of 150 tests (149 passed, 1 of mine failed on my own bug and was re-run alone, passed) plus one batch on a scratch build with the four faults put back. Screenshots, raw numbers and my scripts: `hostv2/review-artifacts/flights-build-score-2/` (`metrics-*.json`, `metrics-b-*.json`, `scripts/`). Baseline: `2026-12-14_FLIGHTS_BUILD_SCORE.md` (7.8).

## Score

**Overall 8.3 / 10. Over the 8.0 bar.** Delta from 7.8: +0.5. All four fixes hold when measured on their own, and each measurement goes red on a scratch build with that fault put back. What is left is the three owner-held items (top of screen, fourth price at 1180x820, "Keep 0 fares" bar), which are measured below and were already inside the 7.8; the 10+ gap is recorded, not chased.

Why not higher: the first fare starts at y 554 of 900 on desktop Drafts under a 52px "0 of 2"; Compare at 1180x820 shows 3 of 4 prices; the Keep bar covers a row in the first viewport; the fix to the expired row made it taller (249 to 341px) than it was at wide sizes; nobody has used this on a real iPad or tried it with real people.

### Grid (0-10 per cell; "n/a" = no such element by design)

A = a fare is a row. B = sort tabs carry the answer. C = filters quiet. D = one short action with the price beside it. Cell scores are my judgment over the measured inputs listed.

| Screen | A row | B tabs | C filters | D action | Measured |
|---|---|---|---|---|---|
| Compare, 4 fares, 1440x900 | 9 | 9 | n/a | 8.5 | 4 of 4 prices in view (4th bottom 801); first price y 443-486; action 44px, "Use this one" 3 words one line; price 26px row, 34px panel |
| Compare, 4 fares, 1180x820 touch | 8 | 9 | n/a | 8 | 3 of 4 prices (4th bottom 827 vs 820, 7px short); first price y 440-483 |
| Compare, 4 fares, 820x1180 touch | 9 | 9 | n/a | 9 | 4 of 4 (4th bottom 815); sheet commit centered y 1084 (92%), 44px |
| Compare, 1 fare | 9 | n/a | n/a | 9 | no tabs, one row, 44px action, 3 sizes |
| Drafts, pasted Kayak, 1440x900 | 8.5 | 9 | 8.5 | 7.5 | first price y 554-598, 3 prices in view; Keep bar top 790, 64px, covers row 3 |
| Drafts, Kayak, 1180x820 | 8 | 9 | 8 | 7.5 | 3 prices in view (popover open: 2); bar covers rows 2 and 3 |
| Drafts, Kayak, 820x1180 | 8.5 | 9 | 8.5 | 8 | 5 prices in view; bar covers rows 4 and 5 |
| Drafts, Skyscanner (no count) | 8 | 8 | 8 | 7.5 | tabs read "Pick travelers first" until a count is picked |
| Filters popover (3 sizes, plus 1180x640, 820x640, 1180x700, 1024x768) | n/a | n/a | 9 | n/a | Done on screen at every height (bottom 618 of 640); rotation: stays open, same focus, ring present, Done reachable |
| Chosen / Undo | 8.5 | 8.5 | n/a | 8.5 | one "Chosen", one "Undo" (1 word), tiles on every row |
| Expired fare 1440 / 820 | 8 | 8 | n/a | 8 | rows 249px; no overlap, nothing clipped; both live prices in view |
| **Expired fare 1180x820** | **7.5** | 8 | n/a | **7.5** | row 268px (was 376); no overlap, no clipped control; first live price bottom 764 of 820 (was 872, off screen); 1 of 2 live prices in view |
| Expired fare 1024x768 (not on the scoring list) | 5 | n/a | n/a | 5 | row 341px; first live price bottom 915 of 768: no live price on screen. Recorded, not scored in the overall |
| Zero result | n/a | 8 | 8.5 | n/a | unchanged from 7.8 run (clear brings all 10 back) |
| Typed fare | 8.5 | 8.5 | n/a | 8.5 | typed United fare gets a tile, ranks on price |
| Traveler control after a pick (new) | n/a | n/a | 8.5 | 8.5 | stays at 390, 820, 1180, 1440; pick 2 then 3 changes $278 to $185.33 |
| Phone 390x844 | unchanged | unchanged | unchanged | unchanged | before a pick: 5 of 7 states pixel-exact vs the pre-redesign bundle, Drafts 83 px (same text-node shaping as the 7.8 run), two states differ in page height by 8 and 1 px, direction flips between my two runs (noise, not traced). After a pick: see below |

### Cross-cutting measures (every state above, three sizes)

| Check | Result |
|---|---|
| Controls under 44px | none |
| Text under 4.5:1 | none |
| Control borders | none under 3:1 where a border exists. 11 controls report border width 0 (Remove, "Type another total", the six traveler chips on the as-listed page): text links by design, chips distinguished by fill (14:1 against the surround). Same list as the 7.8 run, so the 7.8 report's "none" meant "none bordered" |
| Halo ring | 13 to 15 tab stops per screen, 0 without a ring (Compare 4 and Drafts, 3 sizes) |
| Horizontal overflow | none (scrollWidth equals innerWidth) at every size, including 480 and 507 |
| One-line actions | every row action 44px, 1 to 3 words |
| Price largest type | inside the cockpit yes (26px row, 34px panel). Page-wide no: the shell's "0 of 2" is 52px at 1440 and 1180, 44px at 820 (unchanged, owner-held) |
| Sort-tab answers equal the ranker | Compare: first row of each sort equals tab and panel (Delta, American, JetBlue, Delta). Drafts, brute-forced from the rows: cheapest $534 is the minimum, fastest 12h 19m is the minimum travel (739 min), 4 tabs |
| Layover boundary | 3h59m 8 of 10; 4h00m 8 of 10; 4h01m 7 of 10 |
| Multi-keep | tick 3, Keep: stays on Drafts, 3 saved, 3 rows Kept |
| As listed | with no count every box and Keep are disabled and tabs read "Pick travelers first"; picking 1 to 6 on fresh pages enables and divides ($556/3 = $185.33, /6 = $92.67) |
| Nothing purchased in-app | no request to a Kayak or Skyscanner host; no buy, purchase, pay, checkout, reserve or book-now button |
| Tiles | present on rows, panel, change list, Choose view, typed fare |

## The four fixes, each by its own measurement (red-proofed)

Red-proof method: a scratch worktree of `d3a692a1d` with the four faults put back (`neu-flights.css` from `0dfeccc24~1`; `askCount` back to `needCount`; every Compare Remove `onClick` emptied), built and served on its own port, measured by the same probes; plus the builder's updated specs run against it. Scratch worktrees and previews removed.

| Fix | Measured on the fixed build | Measured with the fault back (RED) |
|---|---|---|
| 1 Expired row at 1180x820 | overlaps 0, clipped 0, row 268px, "Type a total instead" 187x44, first live price bottom 764 of 820 | row 376px, button 44x72 clipped, overlaps Remove, first live price bottom 872 (off screen); at 1024x768 the row is 2,551px. Builder spec `an expired fare row keeps its controls apart` fails at 1180 |
| 2 Dead-button scan misses Remove 2 to 4 | with real handlers: Remove on each of 4 rows at 1440, 820 and 390 drops the saved count 4 to 3 and removes that airline (12 of 12) | handlers emptied: my 12 of 12 fail (count stays 4). Builder scan `no dead enabled button` fails at 1440, 820 and 1180 and names **all four**: "Remove Delta, Remove American, Remove JetBlue, Remove Southwest" (the 7.8 run: one named). Drafts scans stay green |
| 3 Traveler control gone after one pick | control present before and after a pick at 390, 820, 1180, 1440; pick 2 gives $278 listed $556 for 2; pick 3 gives $185.33; exactly one chip pressed | control count 0 after the first pick at all four sizes. Builder specs (`a wrong traveler pick can be changed`, 3 sizes, and the phone one) fail |
| 4 507px split view | at 507 and 480, Drafts, as-listed Drafts and Compare: no control past the edge, no horizontally scrolling chip row, scrollWidth equals width | 507: traveler chips 4, 5, 6 and Filters past the edge, two scrolling chip rows. Builder spec `every traveler chip is inside the screen` fails |

Cost of fix 1 (new, not in the builder's report): the stacked layout applies at every wide width, so the expired row grew from 184 to 249px at 1440 and 203 to 249px at 820. Live prices are still in view there (first live price bottom 735 at 1440, 749 at 820) but the first live fare sits 65px lower than before.

## Corrections: builder claims against measured

| Builder claim | Measured |
|---|---|
| Expired row fixed at 1180x820 | **True for overlap, clipping and live price on screen.** Not "220px or less" as the 7.8 report suggested: 268px at 1180, 341px at 1024x768 where no live price is on screen. 1024x768 is not on the scoring list |
| Dead-button scan now sees every Remove | **True.** Names all four when all four are inert |
| Traveler control stays after a pick | **True** at 4 sizes, per-person prices follow the change |
| 507px clipped traveler row fixed | **True**: chips wrap from 480. At 507 the screen is still the phone layout (cards, not rows); that is by design, not fixed, and the 7.8 owner question (rows at 507?) stays open |
| Phone chips changed after a pick on purpose | Measured. Old bundle: the control is removed after a pick (0 groups). New: the six chips stay, 44px high each, one pressed, in a horizontally scrolling row (chips 4 to 6 start at x 381, 506, 630 of 390; the row scrolls, page scrollWidth 390). Page height 844 in both. Before a pick the new phone matches the old (see grid) |
| Rotation guard | Builder's 5 rotation tests pass (149 passed in my batch). My own touch rotation (below) also passes |
| Phone unchanged before a pick | Compare 4 fares, one fare, expired, Choose view, Keep this one: 0 px. Drafts with the full paste: 83 px (text-node shaping, as before). As-listed Drafts and full-paste Drafts differ in total page height by 8 and 1 px; in my two runs the direction reversed (old taller in one, new taller in the other), so I treat it as run noise; not traced |
| Not claimed but found | Fix 1's cost (taller rows at wide sizes, above) |

## Rotation, measured with touch (taps), 820x1180 <-> 1180x820

Screenshots read: `rot-compare-p820.png`, `rot-compare-l1180.png`. In my run (`metrics-b-R1/R2/R3R4.json`) after every turn (P, L, P, L):

- Compare: no node remounted, sort tab "Fastest" still pressed, the focused fare row still focused and the panel names it (Southwest), its commit action reachable and on top at its center, no overflow, a keyboard-focused sort tab keeps focus and its halo ring across all four turns. Portrait draws the bottom sheet at the bottom edge (it overlays the "What choosing changes" list by design; the focused row's action is above it).
- Drafts: three ticks, sort "Fastest", the row that was at the top, all survive; Keep bar reachable. Open Filters popover survives P/L/P: still open, focus on the same control with ring, popover inside the screen (bottom 812 of 820; 1172 of 1180), Done reachable.
- Traveler pick 2 survives; picking 3 after a rotation gives $185.33. Typed total 650, airline Spirit, focus in the field and the Add button reachable survive; saved fare is Spirit $650.
- Scroll position: the anchor row stays in view; a page scroll value is not preserved exactly (portrait and landscape lay out differently), only the row.
- Real rotation (`orientationchange`, visual viewport, address bar) is not exercised; this is `setViewportSize`.

## 507px split view and phone

Screenshots read: `split507-nocount-new.png` (507 draws the phone layout; the six traveler chips wrap in two rows, all inside the screen; chips and Filters wrap), `phone-afterpick-new.png` (390: chips scroll, 4 to 6 off the right edge, nothing under 44px).

## Open (owner-held, measured only; not credited or penalized beyond the numbers)

1. Top of screen: the shell "0 of 2" is 52px (44 at 820) against a 26px row price; first Drafts price at y 554 of 900 (1440 and 1180), 568 of 1180 at 820; first action y 575.
2. Fourth Compare price at 1180x820 ends at 827 of 820 (7px). At 1440 it ends at 801, at 820 high-portrait at 815 of 1180.
3. The "Keep 0 fares" / "Nothing checked" bar (64px) covers row 3 at 1440, rows 2 and 3 at 1180x820, rows 4 and 5 at 820x1180 in the first viewport.
Effect on score: about 0.5 to 0.8 points; they are why the grid's D column for Drafts is 7.5 and Compare 1180x820 is 8, and why this is not above 8.5.

New, small: the expired row grew at wide sizes (above); at 1024x768 an expired fare pushes live prices off the screen. Not on the scoring list; recorded.

## Ranked: (a) code, each with a machine check and red-proof

1. Top of screen on part pages (shell counter and header): check "first fare's price bottom is at most 45% of the viewport height and the largest visible text is a price" at 1440x900 and 1180x820 for Compare and Drafts. Red-proof: today (554 of 900; 52px "0 of 2").
2. Fourth price at 1180x820: check `pricesInView === rows` for four fares at 820 high. Red-proof: today (827 of 820).
3. Keep bar before anything is ticked: check bar at most 56px tall and no row covered in the first viewport at 1440x900. Red-proof: today (64px, covers row 3).
4. Expired row height: check row at most 230px at 1440 and 820 and 280px at 1180, and a live price on screen at 1024x768. Red-proof: today (249, 249, 268, 915 of 768).
5. Make the expired spec assert the 1180 and 1024 live-price and the no-overlap checks from the same probe I used (it exists in `scripts/zzScoreFlights2b.spec.mjs`, `expiredProbe`). Red-proof: the CSS before `0dfeccc24`.

## Ranked: (b) owner

1. Confirm the nine ASSUMPTION rulings (rows not cards, Kept rows in Drafts, one Undo, one fare drops the change list, as-listed ranks after counted fares, empty wording, borders, blank tab "Pick travelers first"). Nothing measured overturns them; no owner "yes" on record.
2. Approve the top-of-screen tightening (open item 1), the shell hero on flights stages, and Compare breaking out of the reading width at 1440.
3. Phone layout at 507 (cards) or rows.
4. Boxed tab strip with 1px borders (3:1 rule) or flat text tabs.

## Ranked: (c) real people

1. Do first-timers read a checkbox plus a pinned "Keep N fares" bar as two steps, and find "See kept fares"? Does "Use this one" then "Undo" read as reversible?
2. Does a person with a wrong traveler count notice the control is still there after a pick, and on the phone find chips 4 to 6 in a scrolling row?
3. Does the boxed tab strip read as a sort control; are the answers under the tabs read?
4. Keyboard and screen reader pass on the popover trap and the sheet.
5. Real iPad Safari: safe areas, keyboard over the typed-total field, Split View widths, real rotation.

## What 8.0 versus 10+ would still need

8.0 (bar): met by the four fixes plus the unchanged rest. 10+: the three open items closed (first price in the upper half of the screen, four of four prices at 820 high, a Keep bar that does not cover rows), the expired-row cost undone, the owner rulings confirmed, one real-device pass on iPad Safari including rotation, and a comprehension test with real players. None of that is chased here.

## What I could not verify

- WebKit (all Chromium; `hasTouch` set on the iPad runs and the rotation, but no `isMobile`, so `pointer: coarse` was not forced).
- Real iPad or iPhone Safari, real keyboards and on-screen keyboards, screen readers, VoiceOver focus order.
- A real device rotation (`setViewportSize` only).
- Real people.
- Phone widths other than 390x844; the 8 px and 1 px page-height differences were not traced (direction flipped between runs).
- The 1440 pass used `hasTouch` too, so the desktop run is not a pure mouse run.
- Jest and vitest were not re-run; the builder's flights Playwright specs (7 files, desktop project only, no mobile project) passed in my batch.
- My page-wide largest-type probe in the open-items test returned 0 (a probe bug); the page-wide figures (52, 44, 52px "0 of 2") come from the earlier probe in the same batch (`metrics2-2.json`).

## Method notes

- The first reviewer's old bundle was rebuilt at `d07527462` (pre-redesign) for the phone comparison in a scratch worktree; the fault build was `d3a692a1d` with the four faults. Both worktrees and both preview servers (ports 4298, 4299) are removed; I killed only those two preview processes. No `pkill`.
- `playwright.config.mjs` was edited locally to ports 1233/1244/1266/1255/1277 and reverted with `git checkout`. My `zzScoreFlights2*.spec.mjs` files were copied into `review-artifacts/flights-build-score-2/scripts/` and deleted from `e2e/`. Nothing is staged or committed; product source is untouched. `e2e/zzRailSelected.spec.mjs` and `e2e/zzScoreMoney4.spec.mjs` in that tree belong to other sessions.
