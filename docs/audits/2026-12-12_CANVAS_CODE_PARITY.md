# Canvas-to-Code Parity Audit, rerun on origin/neu-trips (2026-12-12)

Read-only. Maps the 393 boards of the NGW design canvas (artifact `Xs2NMYKQ9LpKQv4iwF2nUv`) to `demo/hostv2/src` and `demo/src`. Per-board rows are in `2026-12-12_CANVAS_CODE_PARITY.json`.

**audited_commit: `4cd2b0f80` (origin/neu-trips, includes the 12/12 neu-preview merges).** The earlier run audited main at `989537c65`. Main is an ancestor of this commit (368 commits ahead, 1,038 files changed). Nothing was rendered or run; every status is from reading code against the opened board or the board’s copy.

## Counts

| Status | This run (4cd2b0f80) | Main-tree run (989537c65) | Change |
|---|---|---|---|
| built | 115 | 115 | 0 |
| partly | 161 | 161 | 0 |
| not built | 4 | 4 | 0 |
| unknown | 113 | 113 | 0 |
| **Total** | **393** | **393** | |

No board is `high` confidence. `built` means a component or distinctive board copy is found at file:line in rendering code and wired; behavior not exercised. Everything neu is still behind `?neu=1` (see below).

## Changed since the main-tree run

30 boards changed status. Transitions: not built to built: 6, not built to partly: 3, partly to built: 7, unknown to built: 4, unknown to partly: 10.

Method for the changes: (1) the 13 prior not-built boards and the flagged-only items were re-opened (board and code) by hand; (2) for every other board the copy-match scan was rerun against the new tree, and a status moved up only when at least two distinctive board phrases (or one phrase of six or more words in a `Neu*` file) appear in code that were absent from main. Downgrades from the rerun scan were not applied: they came from a phrase now appearing in more than four files (a scan artifact), not from missing code. 482 of 712 prior file:line references moved and were re-resolved by content; 43 pointed at lines that no longer exist and were dropped or replaced.

| Board | Title | Main run | Now | Why |
|---|---|---|---|---|
| BG1 | BG1 · The Day stood up · the moment, each pers | not built | partly | Stand it up (NeuBoard) exists behind ?neu=1: clock, next moment with one Done key, a lane per person (behind/up next), the whole day on one line, Leave the board. Board chip "3 phones in step" (multi-device sync) not found. Not re |
| BG2 | BG2 · Stood up, running behind · late lanes am | not built | built | Running-behind board exists behind ?neu=1: late lanes with "Behind · N min", overlap line, "Push the rest 30 min" and "Leave it". Behavior not exercised. |
| BG3 | BG3 · Screen off, the day · read it across the | partly | built | Day screen-off exists behind ?neu=1 (day line, "Tap anywhere to wake", screen-awake note). Not rendered. |
| BG4 | BG4 · Screen off, planning · the counter view | not built | built | Planning screen-off (counter view): days left, "One thing first", week as beads, wide devices only (innerWidth>=768), behind ?neu=1. "3 waiting on others" line not confirmed. Not rendered. |
| BG4W | BG4W · Screen off, planning · white | not built | partly | Counter view exists; the screen-off is black in both themes in code, so a separate white frame is not confirmed. Not rendered. |
| C6 | C6 · Guests · tokens | unknown | partly | Guest tokens: raised/sunken/outline states exist in NeuGuests; "Hold to nudge the 2 sunken" not found. |
| CA3 | CA3 · Calendar · pinched to months — deeper we | partly | built | Board copy found in rendering code (5 distinctive phrases, 89% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "a deeper well means more is due"; "spread your fingers to go back to days" in hos |
| CL1 | CL1 · Who is running the grill? | unknown | built | Board copy found in rendering code (4 distinctive phrases, 80% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "costly to change"; "the lit one is our pick. tap an answer to settle it." in host |
| CL2 | CL2 · Shade + seating | unknown | partly | Some distinctive board copy found (2 phrases, 62% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "costly to change"; "the lit one is our pick. tap an answer to settle it." in hostv2/src/NeuCalls.jsx. |
| CL3 | CL3 · Every call is made | unknown | partly | Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "every call is made."; "tap any key above to change one." in hostv2/src/NeuCalls.jsx. |
| DT5 | DT5 · Move everything · stranded steps said fi | unknown | partly | Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "undo comes with it - every step, reminder and deadline moves" in hostv2/src/NeuDatePage.jsx. |
| GI | Guests · replies | unknown | built | Board copy found in rendering code (3 distinctive phrases, 100% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "raised = coming"; "sunken = no reply" in hostv2/src/NeuGuests.jsx, hostv2/src/ne |
| GI1 | GI1 · Who’s coming? | partly | built | Board copy found in rendering code (3 distinctive phrases, 85% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "each answer is a key. tap one to change it. the lit one is t" in hostv2/src/NeuGu |
| GI7 | GI7 · The room: replies | unknown | built | Board copy found in rendering code (3 distinctive phrases, 100% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "raised = coming"; "sunken = no reply" in hostv2/src/NeuGuests.jsx, hostv2/src/ne |
| HO2 | HO2 · Guests are locked · hands over | partly | built | Guests-locked done card exists (partDone.guestsDoneCopy) and renders behind ?neu=1. Not rendered. |
| HO3 | HO3 · Hiring is done · hands over | not built | built | Hiring done card (hiringDoneCopy) wired in VendorsPartPage behind ?neu=1. Board copy "Next · Seats / Place the chairs" depends on the engine lead. Not rendered. |
| HO4 | HO4 · Space is done · hands over | not built | built | Space done card (spaceDoneCopy) wired in SpacePartPage behind ?neu=1. Not rendered. |
| HO5 | HO5 · Seats are done · hands over | not built | built | Seats done card (seatingDoneCopy) wired in SeatingPartPage behind ?neu=1. Not rendered. |
| IV1 | IV1 · Arrives ready · what’s missing is on the | partly | built | Board copy found in rendering code (8 distinctive phrases, 100% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "made for you"; "does it look right?" in hostv2/src/NeuInviteDesign.jsx, hostv2/s |
| IV4 | IV4 · Hold · the back: layout, arrangement | partly | built | Board copy found in rendering code (7 distinctive phrases, 88% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "the back of the card"; "how it's laid out" in hostv2/src/NeuInviteDesign.jsx, hos |
| IV7 | IV7 · Back to Next step · hold to send | partly | built | Board copy found in rendering code (5 distinctive phrases, 92% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "change the card"; "tap opens it where you left it" in hostv2/src/NeuInviteStep.js |
| NV10 | NV10 · Help | unknown | built | Board copy found in rendering code (4 distinctive phrases, 86% of UI strings). Copy-level only; behavior not exercised. Newly matched at 4cd2b0f80: "ask no guesswork"; "a person reads it. the app never answers for us." in hostv2/s |
| SE5 | SE5 · ⋯ Who sits where | unknown | partly | Some distinctive board copy found (4 phrases, 56%). Newly matched at 4cd2b0f80: "a seat for each guest, not a place at a table" in hostv2/src/NeuBxB.jsx. |
| SH11 | SH11 · Send a run to a helper (new) | not built | partly | "Send a run to a helper" sheet exists behind ?neu=1 (pick store list and helper, send as a text). Board promises the helper ticks items off and the host sees it; code says that is not live. Not rendered. |
| SS1 | SS1 · Space, seats & helpers | unknown | partly | Some distinctive board copy found (1 phrases, 89% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "a buffet needs a seat for each guest, not a place at a table" in hostv2/src/NeuBxB.jsx. |
| TD5-D | TD5 · The Day live · desktop · ↵ marks it done | unknown | partly | Wide live Day (list beside the dial, stand-it-up key, Enter marks done) exists behind ?neu=1. Not rendered at 1440. |
| TD5-IL | TD5 · The Day live · iPad landscape · the dial | unknown | partly | Wide live Day exists behind ?neu=1; iPad landscape breakpoints not rendered. |
| TD5-IP | TD5 · The Day live · iPad portrait · the dial  | unknown | partly | Wide live Day (two-column list on tall iPad) exists behind ?neu=1; not rendered. |
| VN5 | VN5 · Venue · parked | unknown | partly | Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "the venue steps are waiting."; "you said you'd sort this one. nothing here lights up or nags" in hostv2/src/N |
| WM2 | WM2 · Next step · a late start gets a calmer o | not built | built | "Here’s a calmer order": offer under the runway, sheet with Use this order / Keep my order / "Today, just one thing", re-plan lib (calmerOrder.js) writes the new dates. Behind ?neu=1. Board said the re-plan needed building; it exi |

### The prior not-built list

| Board | Main run | Now | Evidence (4cd2b0f80) | Still behind ?neu=1 |
|---|---|---|---|---|
| SO1 | not built | not built | grep 0 hits for roll, table card, guest camera | n/a (not built) |
| SO4 | not built | not built | grep 0 hits for roll, table card, guest camera | n/a (not built) |
| SO5 | not built | not built | grep 0 hits for roll, table card, guest camera | n/a (not built) |
| WM2 | not built | built | hostv2/src/HostShellV2.jsx:6846-6857; hostv2/src/HostShellV2.jsx:24505-24544; src/lib/calmerOrder.js:1 | yes |
| SH11 | not built | partly | hostv2/src/HostShellV2.jsx:23120; hostv2/src/HostShellV2.jsx:23130-23150 | yes |
| L1 | not built | not built | no Capacitor or Live Activity code (hostv2/src, src, native/) | n/a (not built) |
| BG1 | not built | partly | hostv2/src/NeuVpDay.jsx:104; hostv2/src/NeuVpDay.jsx:189-213; hostv2/src/DayPage.jsx:688-698 | yes |
| BG2 | not built | built | hostv2/src/NeuVpDay.jsx:107-117; hostv2/src/NeuVpDay.jsx:211-213; hostv2/src/DayPage.jsx:695-698 | yes |
| BG4 | not built | built | hostv2/src/NeuScreenOff.jsx:22-45; hostv2/src/DayPage.jsx:483-492; hostv2/src/DayPage.jsx:1327 | yes |
| BG4W | not built | partly | hostv2/src/NeuScreenOff.jsx:22-45; hostv2/src/DayPage.jsx:483-492 | yes |
| HO3 | not built | built | hostv2/src/partDone.js:62-72; hostv2/src/VendorsPartPage.jsx:89-93 | yes |
| HO4 | not built | built | hostv2/src/partDone.js:74-82; hostv2/src/SpacePartPage.jsx:62-63 | yes |
| HO5 | not built | built | hostv2/src/partDone.js:84-96; hostv2/src/SeatingPartPage.jsx:81-83 | yes |

SO1, SO4, SO5 (the roll, table card, guest camera page) and L1 (lock screen / Live Activity) are still not built: no roll, table-card or guest-camera code, and no Capacitor or Live Activity code (`native/` holds only `RevealConcepts.swift`). BG1 is `partly` because the board’s "3 phones in step" chip (multi-device sync) is not in the code. BG4W is `partly` because the screen-off is black in both themes in code and a separate white frame is not confirmed. SH11 is `partly`: the sheet sends a store’s list as a text, but the board promises the helper ticks items off and the host sees it, and the code says that is not live. WM2: the board said the re-plan needed building; `src/lib/calmerOrder.js` and the sheet (Use this order, Keep my order, Today, just one thing) now exist.

### The flagged-only items

All six still exist only under `?neu=1`: `neuOn()` (`hostv2/src/neuMode.js:14`) is true only for a link carrying `neu=1`; nothing is persisted per device and no default flips it.

| Item | Board | Where it is now | Gate |
|---|---|---|---|
| Day dial | P2, C3 | `NeuDayDial.jsx`, rendered at `DayPage.jsx:545`, `:626`, `:1323` | `neuOn` / `neuDay` |
| Calendar rail | P3, C4, CA1 | `NeuCalendarRail.jsx`, rendered at `CalendarSheet.jsx:478` and in `NeuShellRail.jsx` (`HostShellV2.jsx:14087`) | `neuOn` / `neuMode` |
| Calm entry | Quiet, WM3, QE-* | `NeuCalmEntry.jsx`, rendered at `HostShellV2.jsx:17828` | `neuMode && stage === plan` |
| Screen off | Screensaver, BG3, BG4 | `NeuScreenOff.jsx`, rendered at `DayPage.jsx:700` and `:1327`; planning counter view via `neuPlanOff()` (`DayPage.jsx:483`) | `neuDay` |
| Hold-to-confirm | P1, C2 | `HoldToConfirm.jsx` (`HostShellV2.jsx:15743`, `:29014`, `:29021`, `:29515`; `NeuHiring.jsx:150`, `:183`), `HoldToSend.jsx` for invites | `neuMode` |
| Weather glyphs | WX1, WX2 | `neu.css:436-443` (ink by default, one 280 ms turn per appearance) | `[data-neu]` set only when `neuMode` (`HostShellV2.jsx:13583`) |

One new finding: a 3x4 amount keypad now exists (`NeuMoneySheets.jsx:36`, `neu-money-sheets.css:27`); the main-tree run found no keypad. P1 stays `partly` because the prototype’s per-row lights and hold hints were not all confirmed.

## Rebuilt or reskinned (owner question)

Does each neu screen rebuild the old screen, or only restyle it? Field `rebuild_vs_reskin` on every `built` or `partly` row (276 rows).

| Value | Rows | Meaning |
|---|---|---|
| rebuilt | 33 | A new neu JSX component holds the board’s copy and is rendered behind a neu gate |
| mixed | 115 | New structure or behavior added inside the old component, or a new component that holds under half of the board’s copy |
| reskin | 54 | No new component and no added JSX structure near the board’s code; only className, style, token or CSS changes |
| n-a | 38 | Files tied to the board are unchanged by neu work, or it is a token spec, not a screen |
| unknown | 36 | No file could be tied to the board by measurement; not guessed |

### Method (measured, not eyeballed)

1. **Baseline.** Each file is diffed against `94af364cd`, the parent of the commit that introduced `neuMode.js` (12/8/2026), not against main, because main already carries earlier neu work. A file added since then, named `Neu*.jsx`, with 30 or more lines and 5 or more JSX tags is a **new component**.
2. **Old files.** For files that existed at the baseline, the diff is counted only within 40 lines of the board’s anchors (evidence lines, `canvas <ID>` comments, newly matched copy) so a 30,000-line shell is not charged to every board. Added JSX opening tags with no identical-after-stripping `className`/`style` counterpart in the removed lines are **structural**. 5 or more structural tags with 2 or more neu-tagged lines = structure added. Under 5 structural tags and over 12 added lines = behavior added (state, handlers). Otherwise style only.
3. **Gate.** For each new component, the importing files are scanned for a `neuMode`/`neuOn`/`neuDay`/`bx` token within 6 lines before the render.
4. **Copy coverage.** The board’s visible strings (3 or more words, sample data excluded) are searched in code. `neu_copy_share` is the share of matched strings that sit in the row’s neu files. A new component holding under 50% is `mixed`.
5. **CSS.** For each neu CSS file tied to a board, the selector classes are split into new `neu-` classes and old classes that already existed in the baseline `styles.css` (`override_ratio`); a CSS-only row with a high ratio is a reskin by override. Example: `neu-sections.css` styles Your plan (C1, YP1) by re-laying the old `.yp-*` rows as a key grid; the JSX adds one `<span className="neu-yp-key">` per row.

A `rebuilt` value is never given on a CSS match: it needs a new JSX component, a gate beside its render, and the board’s copy inside it.

### Limits

- Not rendered. A rebuilt component can still miss the board’s layout, ordering or states; the copy-coverage figure checks strings, not structure. Steps 2 of the owner’s test (board elements and interactions present) is measured by copy only.
- Anchors come from the copy-match scan, which can attach a board to the wrong shell region. Treat `reskin` and `mixed` on rows whose only evidence is `HostShellV2.jsx` as lower confidence; `rebuilt` rows are the firmest because they need a dedicated file.
- The old (non-neu) counterpart component was not identified per row; "same component" is inferred from the baseline diff of the anchored file, not from reading both render paths.
- `n-a` includes pre-neu screens the neu work never touched, which may still be correct boards; it means "not a neu-vs-old question", not "built well".
- `unknown` (36 rows): the board is built or partly built by the status scan but no file could be tied to it by measurement.

### Screens that are reskins (54)

| Board | Status | Files (kind) | Evidence |
|---|---|---|---|
| C12 Helper accepts a hand-off | built | `HelperLinkV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C15 Guests · households | built | `GuestsPage.jsx` (style_only), `kit.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C17 The Day · offline | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C18 A hand-off came back | partly | `HelperLinkV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C19 Back online · taps settle | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C20 Households grouped for you | built | `GuestsPage.jsx` (style_only), `kit.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C29 Food · dietary needs | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| C7 Money · one groove | partly | `neu-money.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-money.css). |
| CA2 A step’s date · moves the checklis | built | `CalendarSheet.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| CS1 Who pays · pick one | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| Event Your plan | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| F4 What’s in the estimate | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| F5 Dietary needs, counted | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| F7 The list by group | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| F8 No kitchen | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GA10 Updates and questions | partly | `UpdatesPage.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GA11 A guest added after the invite | partly | `ShareInviteCard.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GA12 The room by household (C15) | built | `GuestsPage.jsx` (style_only), `kit.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GA6 The guest’s page (the app’s own wo | built | `InviteV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GI3b Households grouped for you (C20 ·  | built | `GuestsPage.jsx` (style_only), `kit.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GI4 Next step: Send your invite | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| GI6 Then text the other 2 | partly | `neu.css` (css), `SendSheet.jsx` (style_only), `TextQueue.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu.css). |
| GR1 Getting around · a car is a tray o | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| HP1 Feeling stuck? · one move | partly | `HostShellV2.jsx` (style_only), `neu-ask.css` (css), `neu-polish.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-ask.css, neu-polish.css). |
| HR13 The vendor’s own page | built | `VendorBriefV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| HR8 Paperwork · insurance, contract | partly | `HostShellV2.jsx` (style_only), `neu-hiring-card.css` (css), `neu-vendorcard.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-hiring-card.css, neu-vendorcar |
| IC2 The list as one Instacart cart (ne | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| IV6 Tap the foot · who it’s from | partly | `InviteDesignSheet.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| LD1 Where everyone stays · go look | built | `LodgingCockpit.jsx` (style_only), `neu-lodging.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-lodging.css). |
| LD2 Weigh them · the must-have matrix | partly | `LodgingCockpit.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| MK1 Make it yours | built | `MeaningPartPage.jsx` (style_only), `neu-polish.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-polish.css). |
| MK2 Make it yours | built | `HostShellV2.jsx` (style_only), `MeaningPartPage.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| MK3 Start to finish · every answer | built | `MeaningPartPage.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| MK4 The toast · the app’s own draft | partly | `MeaningPartPage.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| NV4 Search | partly | `SearchPalette.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| NV6 How you plan | built | `HostShellV2.jsx` (style_only), `neu.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu.css). |
| SD4 What went out | built | `InviteSentRecord.jsx` (style_only), `neu.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu.css). |
| SD9 Invite page · the words | built | `HostShellV2.jsx` (style_only), `InviteDesignSheet.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SH10 Where this number came from | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SH2 Prices and store search | partly | `HostShellV2.jsx` (style_only), `neu-states.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-states.css). |
| SH3 An item opened | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SH7 Take the list with you | partly | `HostShellV2.jsx` (style_only), `neu-shop.css` (css) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: neu-shop.css). |
| SH8 Two prices were entered | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SO2 Before · a throwback (guest) | partly | `GuestPhotosV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SO7 Share · the phone’s own sheet | built | `GuestPhotosV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| SS4 What to bring · one item | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| TA3 If it rains | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| TR9 Ongoing pool · the tiers | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| VN6 A venue · find, inquire, or I’ll s | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| W10 The list | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| W11 An item: Ribs | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| W4 Food · dietary needs lit | partly | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| W5 Dietary needs | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |
| WL1 Welcome · the first screen | built | `HostShellV2.jsx` (style_only) | No new neu component and no added JSX structure in the tied files (style/className/token changes only, and neu CSS: none). |

### Rebuilt (33)

- AF1 (built): NeuAfterPage.jsx; copy share 0.75
- AF2 (built): NeuAfterPage.jsx; copy share 0.67
- AF3 (built): NeuThanksRun.jsx; copy share 1.0
- AF5 (built): NeuAfterPage.jsx; copy share 0.8
- AF6 (built): NeuAfterPage.jsx; copy share 0.83
- BG3 (built): NeuScreenOff.jsx; copy share 1.0
- BG3W (partly): NeuScreenOff.jsx; copy share 1.0
- C3 (built): NeuDayDial.jsx; copy share 1.0
- C4 (built): NeuCalendarRail.jsx; copy share 0.5
- CA1 (built): NeuCalendarRail.jsx; copy share 0.67
- CA3 (built): NeuCalendarRail.jsx; copy share 0.5
- CK1 (partly): NeuChecklist.jsx; copy share 0.5
- CL1 (built): NeuCalls.jsx; copy share 0.75
- CL2 (partly): NeuCalls.jsx; copy share 1.0
- CL3 (partly): NeuCalls.jsx; copy share 1.0
- FB3 (partly): NeuScreenOff.jsx; copy share None
- HO1 (built): NeuVenuePage.jsx; copy share 0.5
- IV1 (built): NeuInviteDesign.jsx, NeuInviteStep.jsx; copy share 0.86
- IV7 (built): NeuInviteDesign.jsx, NeuInviteStep.jsx; copy share 0.5
- MN7 (built): NeuMoneyHead.jsx; copy share 0.6
- P2 (built): NeuDayDial.jsx; copy share 1.0
- P3 (built): NeuCalendarRail.jsx; copy share None
- QE-D (partly): NeuCalmEntry.jsx; copy share 0.56
- QE-IL (partly): NeuCalmEntry.jsx; copy share 0.56
- QE-IP (partly): NeuCalmEntry.jsx; copy share 1.0
- QE-W (partly): NeuCalmEntry.jsx; copy share 1.0
- Quiet (built): NeuCalmEntry.jsx; copy share 1.0
- Screensaver (built): NeuScreenOff.jsx; copy share 1.0
- TD5 (partly): NeuDayDial.jsx; copy share None
- VN3 (partly): NeuVenuePage.jsx; copy share 1.0
- VN5 (partly): NeuVenuePage.jsx; copy share 1.0
- WM3 (partly): NeuCalmEntry.jsx; copy share 0.67
- WM4 (partly): NeuRoundTwo.jsx; copy share 0.71

## By canvas page

| Page | built | partly | not built | unknown |
|---|---|---|---|---|
| - | 3 | 2 | 0 | 1 |
| after-flow | 6 | 0 | 0 | 1 |
| ask-flow | 1 | 1 | 0 | 0 |
| cal-flow | 3 | 0 | 0 | 1 |
| calls-flow | 1 | 3 | 0 | 2 |
| check-flow | 0 | 4 | 0 | 2 |
| concepts | 8 | 13 | 1 | 4 |
| crab-flow | 1 | 1 | 0 | 0 |
| dark | 4 | 13 | 0 | 5 |
| date-flow | 2 | 3 | 0 | 1 |
| day-flow | 3 | 6 | 0 | 5 |
| feel | 3 | 2 | 0 | 2 |
| food-explore | 4 | 9 | 0 | 9 |
| food-flow | 7 | 20 | 0 | 12 |
| guests-flow | 10 | 11 | 0 | 5 |
| hire-flow | 4 | 7 | 0 | 3 |
| invite-flow | 3 | 4 | 0 | 1 |
| meaning-flow | 3 | 1 | 0 | 1 |
| money-flow | 4 | 5 | 0 | 3 |
| nav-flow | 5 | 3 | 0 | 4 |
| one-tool | 0 | 5 | 0 | 4 |
| pass-flow | 3 | 1 | 0 | 1 |
| risk-flow | 2 | 3 | 0 | 3 |
| seat-flow | 1 | 4 | 0 | 1 |
| send-flow | 4 | 3 | 0 | 3 |
| share-flow | 2 | 2 | 0 | 0 |
| signin-flow | 4 | 0 | 0 | 0 |
| social-flow | 1 | 2 | 3 | 3 |
| space-flow | 2 | 3 | 0 | 1 |
| sweep-flow | 2 | 0 | 0 | 0 |
| trip-flow | 8 | 10 | 0 | 2 |
| venue-flow | 0 | 6 | 0 | 1 |
| viewports | 3 | 10 | 0 | 31 |
| warmth | 8 | 2 | 0 | 1 |
| whatsnew-flow | 0 | 2 | 0 | 0 |

## Other limits

- Copy-level evidence: 113 boards stay `unknown` because the copy match cannot separate built from not built (viewport variants, sample-data boards, read-me boards). Viewport variants (desktop and iPad frames) need a browser render; none was done.
- Board IDs collide (S4, W4, C9); an ID mention was used only as a hypothesis and checked against board copy.
- The three locked worktrees under `demo/.claude/worktrees` and the main checkout’s branch were not touched. The audit read a detached worktree of 4cd2b0f80, removed at the end.
