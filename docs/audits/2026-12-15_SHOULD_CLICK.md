# Should-click audit: everything that names something the host can open (12/15/2026)

Builder record, branch `neu-should-click` (from `neu-preview` 09925c1dc). Owner request 12/15 19:21: "look for everything in the app that references something that should click"; 19:38 addition: the Calendar "+" says nothing about what it adds, and "+ 1 more" is plain text. Not merged, not scored (an independent scorer re-scores).

## What was run (evidence, not a guess)

- **Scanner**, committed: `hostv2/scripts/shouldClick.mjs`.
  - (A) static: `node hostv2/scripts/shouldClick.mjs [--show=N] [--json]`. Nouns are derived from the one label source (`src/lib/sectionDirectory.js` labels, 40 words) and every copy literal in `hostv2/src` and `src/lib` that says a section's full label, or a verb plus a noun ("Open your money"), or "N late / N of M", is listed: 289 leads, 271 not on a line with a control. A lead is a lead, not a finding.
  - (B) dynamic: `hostv2/e2e/_shouldClickScan.spec.mjs` walks every screen (Next step, Your plan, every part, the buttons on each part, the sheets those open, The Day, After) with `e2e/fieldWalk.mjs`, runs the in-page `PROBE` and click-tests a sample of what it flags (plain text only, never a control; a danger-word filter skips pay/send/delete/confirm). `node hostv2/scripts/shouldClick.mjs --report <dir>` merges the cells into one finding per source string.
  - The probe, per text node that matches a noun, count, phone, email, URL, date, address or a lone dash: nearest interactive ancestor (`a[href]`, button, input, summary, role=button/link/tab/menuitem, tabindex, `[data-door]`). None = dead-reference candidate; a `cursor:pointer` ancestor with no role = mouse-only. Per element: `cursor:pointer` on a non-control, underline on a non-link, `<a>` with no href = look-alike. Per control: icon-only with no word (class 4).
- **Cells walked** (made-up plans, mock API, clock pinned 12/14/2026): Brunch with late steps, unseated yeses, a deposit owed and a vendor with phone/email/site/address, at 390 dark, 1440 dark (deep: every part, every button on it, the sheet it opens), then 820x1180 touch, 390 light, 1440 light, Couples Trip, Group Trip and Wedding at 390 and 1440 (shallow: three buttons per part). The cells that finished are in the counts below; the rest are listed under "Not covered".
- Screenshots: `hostv2/review-artifacts/should-click/` (kept: the few named below; the rest deleted; no 4x captures were taken, all are 1x).

## Counts (390 dark + 1440 dark, deep; 3,320 text and element rows, 2,295 already inside a control)

| Class | High | Med | Low | Total (deduped by source string) |
|---|---|---|---|---|
| 1 Dead reference (names or counts something, no click) | 40 | 66 | 17 | 123 |
| 2 False affordance (looks clickable, click changes nothing) | 2 | 25 untested | 0 | 27 |
| 3 Fine or mouse-only (works by mouse, no role / tabindex) | 0 | 46 | 46 fine | 92 |
| 4 Unlabeled icon control (new, owner 19:38) | see the icon table | | | |

Many class-1 "noun" rows in these two cells are screen titles ("Your money" on Your money's own page); the probe now skips headings (`holder: title`), so the later cells do not carry them. Phones, emails and URLs: none plain on any walked screen (vendor phone and email appear only in editors and through `ContactLink`). The one plain address is the venue's.

## Findings by source (one row per shared source; screens = how many walked screens carry it)

Tag: (a) code, (b) owner call, (c) real device. Sev: high / med / low. "Built" names the commit that follows.

| # | Source (file) | Class | Text, example | Screens | Should open | Sev | Tag | Machine check | Red-proof fault |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `NeuDeskNext.jsx` `NeuDnTiles` (desk Next step, >= 1024) | 1 | "11 late", "replies, vendors" in the two tiles | 1 (every desk Next step) | Your checklist; Guests; Space & helpers; the vendors door | high | (a) | `everyReferenceOpensItsPlace` tiles case | render the tile as plain text again |
| 2 | `NeuShellRail.jsx` rail title | 1 | "Calendar" (h2 over the rail) | 1 (every desk Next step) | Calendar | med | (a) | same spec, rail case | plain h2 |
| 3 | `NeuVenuePage.jsx` `guide` (and the venue row's right-hand text) | 1 | "42 Elm Ct, Springfield, VA 22150" | 5 | maps directions (`ContactLink` `contactHref('map')`, never a search URL) | high | (a) guide built; the row's small text is (a) open | spec venue case | plain string |
| 4 | `CalendarSheet.jsx` add key | 4 | "+" (aria-label "Add a date") | 3 | the Add a date sheet | high | (a) | spec add-key case (word, 44px, opens the sheet) | back to a bare "+" |
| 5 | `NeuShellRail.jsx` rail "+" | 4 | glyph only, aria "Open the calendar", no title | 1 | Calendar | med | (a) title added | spec (aria + title) | remove title |
| 6 | `NeuVpParts.jsx` `NeuStartToFinish` and `guestsKit/PartPage.jsx` step rows | 1 | right-hand counts "0 of 8", "3 left", "1 owed", "12 of 12 replied", "3 open", "5 still needed" | about 27 | each step's own list or action; a row with no `tap[st.k]` is a `<div>` | high | (a) shared fix needs a per-part target map | none yet | n/a |
| 7 | `PartPage.jsx` `.parthero .fig` | 1/3 | "6 open", "0 of 8" | 21 | its own page's list below it | med | (b) it is the page's own headline | n/a | n/a |
| 8 | `HostShellV2.jsx` `.vcard` (vendor card, `onClick` on a `div`) | 3 | the whole card; "Final menu overdue (Dec 12)" | 3 | opens its details | med | (a) role, tabindex, Enter/Space | none yet | n/a |
| 9 | Stage header `.tt-head .tt-r1` and Your plan `.yp-sub` | 3 | "Saturday, December 26" | 4 | the events sheet by mouse only; the date part is the better door | med | (b) which door, then (a) | none yet | n/a |
| 10 | `CalendarSheet.jsx` `.cal-group-label` | 3 | "Monday, December 14" | 4 | that day | med | (a) | none yet | n/a |
| 11 | `NeuCalendarRail.jsx` `.neu-rail-more`, `.neu-rail-late` | 3 | "+ 1 more", "11 late" | 1 | the day (it is inside the day's button; draws as plain text) | low | (a) | none yet | n/a |
| 12 | Log a payment `.line .amt` | 1 | "–" where an amount could be entered | 5 | the amount field | med | (a) | none yet | n/a |
| 13 | Toasts: 209 `toast()` calls in `HostShellV2.jsx`. The two seen with counts ("8 people added to the split.", "Done: ... 11 still open.") are raised on the place they name, so they are fine; the "Couldn't ... try again" family has no action | 1 | no action | 0 reached | the retry or the place | low | (a): pass `{label, fn}` through the existing `toast(msg, action)` | none yet | n/a |
| 14 | `NeuHiring.jsx` `.neu-hr-n` | 1 | "1 of 1", "0 of 1 sent" | 2 | the vendor list | high | (a) with #6 | none yet | n/a |
| 15 | Guests: header "+" and "..." (guests builder is fixing them) | 4 | glyph only | for guests | - | med | for guests | - | - |
| 16 | `AfterPage`/`NeuAfterPage` "0 of 2 thanked. Tap a guest to thank" | 1 | count in a sentence | 2 | the thank-you list | med | for after (a) | none yet | n/a |
| 17 | Guests part: "12 of 12 replied", "Can guests bring someone?" | 1 | plain | 8 | the replies | med | for guests | - | - |
| 18 | Invite: nothing found on a walked screen; invite files not touched | - | - | - | - | - | for invite | - | - |

Class 2 (false affordance), confirmed: only the vendor card's inner name and avatar boxes on an already-open card (click changes nothing; the card toggles only from its header). No other `cursor:pointer`, underline or `<a>` without `href` look-alike did nothing when clicked.

## Rule for icon-only controls (owner 19:38), decided once

1. A primary add shows a quiet word beside the plus ("+ Add a date"). 2. Every other icon-only control keeps its glyph, gets an `aria-label` that names the destination ("Open the calendar") and a `title` for pointer devices. 3. It is always at least 44px. Applied to Calendar add first (#4, #5).

## Not covered, said plainly

Guest-facing pages, the invite, the real-device behavior of any tap (c), VoiceOver output (the `sr-only` suffix is asserted by text, not read by a screen reader), the walks of the later cells if they did not finish (see the handoff), and parts reachable only behind a seeded state this run did not create.

## Final run (all cells that finished)

9 of 11 cells finished: Brunch 390 dark, 1440 dark and 1440 light, 820 dark (stopped at the venue: the first run was killed to switch to a parallel shallow run; 820 is **not** covered), Couples 1440, Group 390 and 1440, Wedding 390 and 1440. Brunch 390 light and Couples 390 failed in the harness (timeouts in the walk), not covered. 9,032 rows, 7,074 already inside a control, 475 findings (deduped): class 1 dead reference 61 high / 92 med / 26 low; class 2 false affordance 2 high (both the vendor card's inner boxes) and 25 untested; class 3 mouse-only 61 med; class 4 unlabeled icon 5 high (no aria-label at all), 100 med (named, no word, no title), 4 low.

Class 4 inventory, by source: the "..." More key on every part page (`guestsKit/PartPage.jsx`, 39 screens; title added); Calendar add (built); rail "+" (title added); table / guest steppers ("One table more", "Fewer guests": named, fine); the Day dial dots (named by their step text, fine); done checks in the Calendar list (named); `neu-g-skey` (Guests, "for guests": the key shows "..." or a number with no aria-label, 6 screens); two controls inside the vendor brief `details` and one `a.rowlink` with no name (vendor card; (a), not built).

## Built (each its own commit, pushed)

1. `74597b131` `<Ref>` recipe (`src/Ref.jsx`, `neu-ref.css`, the provider in `HostShellV2`): `<Ref to="tasks">` goes through `goToSection`, `<Ref route>` through `routeSheet`; the where-label is read from `sectionGroups`; no provider or unknown target renders plain text. Converted: desk tiles ("N late", "replies, helpers, vendors"), the rail's Calendar title. Inline hit area: text plus a `::after` that makes it at least 28px tall (WCAG 2.2 2.5.8 spacing exception; asserted by `elementFromPoint` 11px above and below). Accent ink + 1px underline, no fill or shadow, no lit key. A block Ref is a 44px row.
2. `ff4ff8c2b` venue address as a maps link at 390 (`RefOut`, `contactHref('map')`, a `google.com/maps/dir` URL, never `/search`). At 1440 the address is in a step row's value string (`NeuVenuePage` `stepRows`, through `NeuVpParts`): open, finding 3b.
3. `644b1a5a9` Calendar add key reads "+ Add a date" (44px), the page "..." key gets `title`.

Spec: `e2e/everyReferenceOpensItsPlace.spec.mjs`. Red on the baseline build: 8 of 8 failed for the right reasons (element not found; "+" received where "Add a date" expected). Green on the build: 7 of 8; the 8th (venue at 1440) asserted the row that is not built, so the case now runs at 390 only (the 390 case passed). Red-proof of the fix is the baseline build itself (the fault, plain text, reintroduced, 8 of 8 red). The single-source ratchet passes (`singleSourceRatchets.test.mjs`, 10 of 10; no new hex, no label map).

## Round 2 (12/15/2026, continued)
- Merged `origin/neu-preview`; neighbor regression run once on the build (363 specs: 342 passed, 21 failed, 10 skipped).
- Introduced by this branch and fixed: Calendar add key name ("Add a date", 5 specs updated to the exact name), Next-step tile text (the sr-only ", opens Your checklist" is allowed in `theDesktopNextStep:119`), and two inline targets under 44px (rail title is now a block Ref; the venue address uses `neu-ref-fit`).
- Built finding 6: every step row on the 1440 plate (`NeuDeskPlan`) and the venue page's steps open the place they count. Red on the old build: 48 rows were plain text. Vendor card: Tab stop, Enter or Space on the card itself toggles it. Spec: `e2e/everyPathRowHasADoor.spec.mjs` (2 passed).
- Failing, not touched by this branch, NOT baselined: `theDesktopNextStep:301` and `theShellAtIpadAndDesktopWidths:88` ("nothing covers the sidebar", foot gap 74), `tripCopyLeak` (4), `theVenueIsAskedOnce` (4), `theRegionSaysWhatItAsks:120`.
- Still open: the 390 part pages' step rows (`PartPage` `tap` per part), the 1440 venue address inside the step row value, `.parthero .fig` counts, header date door.
