# Next-through: moving to the next item without going back to the list (12/15/2026)

Branch `neu-next-through`. Owner request 12/15 7:20 PM: "guests lists should be swipe or click through to next. Find where else we need swipe or click through." Builder record, not a score: a builder never scores its own work.

## What was ruled and what already existed (read before building)

- `handoff/2026-12-15-session-state.md` item 6: swipe candidates "not started"; shared gesture rule, always a tap alternative, never on pay, send or delete. Calendar day/month swipe, checklist swipe-to-done and sheet swipe-down were the three named. Next-through was not one of them.
- **Four places already step.** (1) Shopping line sheet, `NeuItemSheet` (owner 12/10): prev/next keys, "3 of N", a private touch swipe (64px, 1.6:1). (2) `PhotoViewer`: swipe, arrows, "3 of 24"; it wraps around. (3) `src/guestsKit/useSwipeStep.js` (owner-approved 12/4): the kit's one sideways swipe, 48px step; used by the invite looks deck, the invite message page and the text queue. (4) `NeuInviteDesign` looks (swipe, "N of 16"), `NeuDayDial`, the thank-you queue (forward only).
- So the work was not "add swipe": it was **one recipe** so the next surface does not grow a fifth copy. Built: `hostv2/src/nextThrough.js` (pure rules), `useSiblingNav.js` (hook), `SiblingNav.jsx` + `neu-sibnav.css` (Previous / "3 of 12" / Next). The swipe distance is imported from `useSwipeStep` (`STEP_PX`), not restated. No new dependency: pointer events and the Web Animations API, the slide runs from the existing `--ms-enter` and `--ease-out` (no literal duration, no new hex). The motion builder's `navTransition` was not on origin when this was built; if it lands, replace the one `el.animate` call in `useSiblingNav.js` with it.
- **Open models decide the payoff.** A: the item opens in a sheet or page that covers the list (going next today = Done, tap the next row). B: the item expands inside the visible list (accordion; the next row is already on screen). C: docked beside the list at 1194 and up (list visible). D: one item. Next-through pays on A only; on B and C it saves one tap at most.

## Inventory (evidence: file:line from a read-only sweep of `hostv2/src` and `src/guestsKit`)

| Item | Opener | Count | Order the next must follow | Batch use | Today | Model | Recommendation |
|---|---|---|---|---|---|---|---|
| Guests | `GuestsPage.jsx:752` `openGuest`, `GuestSheet` :545, shown :944 | many | `shown` (:656: find, RSVP group) | yes: mark RSVPs, meals | back only | A phone, C tablet | **SWIPE+NEXT** (guests builder; see "adopt in Guests") |
| Shopping line | `neuItem`, `HostShellV2` ~31985 | dozens | `neuOrder` (render order, skipped lines out) | yes: prices at the store | had keys + private swipe | A | **SWIPE+NEXT, built: migrated to the shared recipe** |
| Calendar step | `CalendarSheet.jsx` `StepSheet` | 4-40 | the Today list's group (Late / Today / Rest of week) | yes: change dates, mark done | back only | A | **SWIPE+NEXT, built (Today list rows only)** |
| Checklist step | `ChecklistPartPage.jsx:75` -> `a.openTask`; legacy sheet `ckOpenStep` | 15, up to ~126 | phases, "up next" first | yes, strongest | none; check-off advances | B in the legacy sheet, A from the page on a phone, C docked | NEXT only (a) after the focus view is read; see ranked list |
| Risks | `RisksPartPage.jsx:63` `a.openRisk` | few | tier: safety, now, rest | yes | back only | A, C docked | NEXT only (a) |
| Vendors (neu focus view) | `VendorsPartPage.jsx:135` | 1-9 | role order; the focus follows the engine's lit step, not the tapped row | weak | back only | A | NEXT only (b): needs an owner ruling, because "next" there would leave the engine's lit step |
| Vendors (legacy sheet, docked) | `.vcard` HS:28698 | 1-9 | `vendorLens`, fold | yes | accordion | B, C | NONE: the next row is on screen |
| Question threads | `GuestInboxHost.jsx` `openThread` | few | unanswered first | yes | `Close` only | B | NEXT only (a) "Answer next" |
| Thank-you run | `ThanksSheet.jsx`, `openNextInQueue` HS:8934 | one per guest | `queue` | yes, it is the batch | forward only | A | already advances; a Back key is (a), low |
| Calls / decisions | `CallsPartPage.jsx:33`, `NeuCalls` chips | 7+ | `callsOrdered` | yes | settle advances; chips jump | B, C | NONE: already advances |
| Photos | `PhotoViewer.jsx` | up to 300 | wall order | yes | swipe, arrows, "3 of 24" | A | done; it WRAPS, the recipe does not: (b) owner picks, see edge rules |
| Invite looks | `NeuInviteDesign.jsx:196`, `LooksDeck.jsx:68` | 16 | `inviteLooks(ev)` | browse | swipe, "N of 16", grid | in place | done |
| Day-of moments | `DayPage.jsx`, `NeuDayDial` | 10-30 | `effectiveRos` | walk | Earlier/Later, dial | in place | done |
| Lodging options | `LodgingCockpit.jsx:2245` deck | 2-21 | `scores` | compare | native scroll-snap deck, "N of M" | in place | done |
| Seats / tables | HS:22128, `SeatingPartPage.jsx:75` | 3-15 | table number | seating, not reading | back only | B | NONE: the floor is the picker |
| Budget / payment rows | HS:29840 | 4-10 | category | no | opens a form | A/B | NONE: a form, and never on pay (session-state rule) |
| Receipts | `ReceiptSheet.jsx` | 1-3 | per run | no | n/a | A | NONE: 1-3 |
| Flights / fares, air, ground, stays | `FlightsCockpit`, HS:21651, :21445, :20048 | few | rank / arrival day | compare, data entry | in page, inline forms | B | NONE |
| Days (trip), calendar day, co-hosts, helpers, host photo, messages | various | 1-7 | n/a | no | n/a | D / not openers | NONE: 1-3, unordered or read-only |
| FAQs | no list-to-detail opener in `hostv2/src` | | | | | | not found |

## Payoff, driven (spec `nextThroughShopping.spec.mjs`, "reading six lines in a row"; taps counted as the host taps)

| Viewport | Reading 6 shopping lines in a row today (open, Done, open the next...) | With next-through (open, Next x5, Done) |
|---|---|---|
| 1440x900 | 12 taps | 7 taps |
| 820x1180 | 12 taps | 7 taps |
| 390x844 | 12 taps | 7 taps |

Per line: today 2 taps (open + Done); with next-through 1 tap after the first, so the saving grows with N: 10 lines = 20 vs 11 (-45%), 30 lines = 60 vs 31. A swipe is the same one gesture per line. Measured by `nextThroughShopping.spec.mjs` (3 viewports, all green). Work that adds a step per line (type a price, then next) keeps its own taps either way; the saving is the Done + re-open pair, 2 of every 3 taps for a one-tap action. The touch-device walk (real finger, 820x1180) was driven with CDP touch events in the swipe test, not counted separately.

The calendar step is honest about its limit: "Mark done" and "Move it" close the sheet on purpose, so a mark-done walk is still tap row, Mark done (2 a step); next-through helps the walks that do not close (read the steps, change a date). Making Mark done advance instead of close is (b), because it changes what Done means.

## Ranked recommendations

1. Guests: SWIPE+NEXT (guests builder adopts; notes below). Highest payoff, A on a phone.
2. Shopping line: done (migrated; one recipe now). (code, check = `nextThroughShopping.spec.mjs`, red-proof below)
3. Calendar step (Today rows): done. Week, month day and the set-aside fold open the same sheet with no list yet (no keys until each passes its rows). (a)
4. Checklist step and Risks: NEXT only. (a) code with a check: a spec that opens a step from the page on a phone and walks the phases; red-proof fault: wrong phase order. Needs the `ckOpenStep` versus `besideTask` split read first, because on the legacy sheet the step is an accordion (model B) and next would have to open the next card and scroll to it.
5. Question threads "Answer next": (a).
6. Photo viewer: keep the wrap or adopt "no wrap"? (b) owner. The recipe's rule is no wrap, because a disabled key tells the host she has seen them all; a photo loop is a different object.
7. Vendors neu focus view and Mark-done-advances: (b) owner.
8. Real device: iOS back-swipe edge, a swipe over the sheet's rubber-band, VoiceOver reading the live line, Dynamic Type at the largest size: (c) real device. Not verified here.

## Edge-case rules (one set, in `nextThrough.js`, each has a unit test in `test/nextThroughRules.test.mjs`)

| Case | Rule |
|---|---|
| First / last item | Previous / Next is a disabled key (not hidden, not a wrap) |
| 0 or 1 item | no controls at all |
| Order | the caller passes `ids` in the list's visible order, filter and sort already applied |
| Item deleted or filtered out while open | the item now sitting at its place (the one that followed it; the last when it was last); empty list: nothing |
| Unsaved typing | moving blurs the focused field first, so a field that saves on blur has saved; never a prompt, never a loss. A surface that saves another way (shopping: `commitPaid` via the item's own close) calls it in `onGo` |
| 300 items | ids are strings in an array; no per-item cost beyond one `findIndex` |
| Swipe | touch only; 48px (`STEP_PX`), 1.5:1 sideways, follows the finger once 10px and clearly sideways, resists at an end, snaps back below the distance; `touch-action: pan-y` so vertical scroll is the browser's |
| Conflicts | ignored when it starts in an input, textarea, select, contenteditable, `[data-no-sibling-swipe]`, a horizontally scrolling ancestor, or the sheet's grabber and head (those belong to swipe-down-to-close, `useSwipeToClose`); ignored within 20px of the screen edge (the browser's back gesture) |
| Text selection | touch only, so mouse text selection never swipes |
| Keyboard | ArrowLeft / ArrowRight when focus is not in a text field, and no modifier |
| Words | "Next guest, 4 of 12": the key names where it lands. A live line says "Guest 4 of 12: Name" after a step (not on first open, where the dialog's own title speaks). Arrows and swipes move focus to the item's heading (`data-sib-heading`); the on-screen keys keep focus on themselves, so a host can press Next again and again. This differs from the brief, which asked focus to always move to the heading: with focus on the heading a keyboard host would have to Tab back to Next each time |
| Targets | 44px raised keys, focus ring, raised = tappable, never the lit key |
| Reduced motion | the slide and the snap-back are skipped |
| RTL | out of scope (US English) |

## Adopt in Guests (for the guests builder; branch `neu-guests-r1`; nothing in Guests was edited here)

Fetch `origin/neu-next-through`; files to take: `hostv2/src/nextThrough.js`, `useSiblingNav.js`, `SiblingNav.jsx`, `neu-sibnav.css`.

In `src/guestsKit/GuestsPage.jsx`:
1. The list: `shown` (line 656, the filtered, grouped list the host sees). Pass `ids={shown.map((g) => g.id)}`, `currentId={opened.id}`, `onGo={(id) => setOpen(id)}` into `GuestSheet` (line 944). Search text and the RSVP group are inside `shown`, so next follows them; `settledId` handles a guest removed or filtered out while open.
2. In `GuestSheet` (line 545): `const nav = useSiblingNav({ ids, currentId: g.id, onGo, noun: 'guest', name })`. Put `<SiblingNav nav={nav} />` in `.sheethead` between the `<h2>` and Done (add `data-sib-heading` to the h2). Wrap `<GuestDetail />` in `<div {...nav.stageProps}>`. Do not put the keys on the grabber; they sit in the head beside Done, raised, so the lit key (the sheet's one action) stays the lit one.
3. `GuestSheet` is `key={opened.id}`, so it remounts each step: the hook keeps the last step at module level and still slides, announces and focuses. Say `focusHeading: false` if the phone should keep the phone/email field focused after a step.
4. Autosave rule: the hook blurs the focused field before `onGo`. `GuestDetail` fields that save on blur are saved; a field that saves only on Done must call its save inside `onGo`, before `setOpen(id)` (same as shopping's `commitPaid`).
5. The kit is not under `[data-neu]` everywhere: `neu-sibnav.css` is scoped `[data-neu]`. If the guest sheet is outside it, add the same four rules to `kit.css` using the kit's own tokens (do not restate hex).
6. Tablet (`layout === 'split'`, `selectedId`, :663): the list is visible beside the pane; use the same hook with `enabled` true on the pane and arrow keys only (no swipe on the pane unless the guests builder wants it).
7. Row swipe-to-reveal (`GuestsPage.jsx:224`, 60/200px) lives on the list rows, a different surface from the open sheet; no conflict. Do not add next-through to the row.
8. Replace the three `useSwipeStep` call sites later only if the owner wants edge guards and the 1.5:1 rule there (b).

## Red-proofs
- Unit (`test/nextThroughRules.test.mjs`, 24 tests): `prevId` pointed one too far back -> 3 failed (list order, string ids, filtered list); swipe dominance loosened from 1.5 to 0.2 -> 2 failed (mostly vertical, drag start). Both restored, 24 green.
- Browser (the two specs, 14 tests): `nextId` in `nextThrough.js` skipped one item (`list[at + 2]`), built, run: 13 failed, 1 passed (the one-line-alone test, which does not step). Restored; clean run before the fault: 14 passed (`--project=desktop`, summary line seen).
- Found by the specs on the way, both fixed: (1) the hook's `stageProps` replaced the sheet body's `className` (`sheet-body` lost); the touch spec could not find `.sheet-body`. (2) The arrow keys went dead after a step on the shopping line, because the next price box takes focus and a text field keeps its arrows by design; the spec now blurs first, and the keys in the head step from there.
- Not red-proofed: the edge-swipe and vertical-swipe guards in the browser (covered by unit tests of `swipeDirection`; the touch spec asserts "exactly one step" after all five swipes).

## Composites (BOARD | BUILT before | BUILT after), opened and read
`hostv2/review-artifacts/next-through/`: `shop-1440.png`, `shop-820.png`, `shop-390.png`, `cal-820.png`, `cal-390.png` (script `capture.mjs`; before = `origin/neu-preview` dist, after = this branch; dark look; the Calendar at 1440 has no Today list, so no calendar composite there). No canvas board draws previous / next; the reference is the canvas Rules (raised = tappable, one lit key, focus ring).
- **Shopping line:** before and after look the same, on purpose (the keys and "2 of 13" were already there; the code behind them is now the shared recipe). Raised round keys, 44px (spec-asserted), left of Done, quiet; the grabber sits above the head, no collision.
- **Calendar step (new):** the keys appear in the head between the name and Done, "2 of 4". Discoverable but quiet. They are raised, dark circles with a light chevron: a little heavier than the flat blue "Done" link beside them, and not lit; the sheet's actions (Mark done and the rest) stay the sheet's own. At 390 a long step name will have less room (the name shrinks first); not exercised with a long name.

## Not verified
A real touch device, VoiceOver reading the live line, iOS back-swipe at the edge, the motion builder's `navTransition` (not on origin when built).
