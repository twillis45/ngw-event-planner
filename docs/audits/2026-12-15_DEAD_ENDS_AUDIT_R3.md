# Dead ends audit, round 3: every ask has a door, and one source per fact

Branch `neu-dead-ends-audit-r3`. Audit only: the one product-adjacent change is two new Playwright specs. Read-only against the app's LOCAL e2e build; nothing was pressed that pays, sends, deletes or signs out; no real keys; no accounts created; the live site was never opened.

Owner standing rules (12/15/2026):

- "I want no dead ends and the hero has to be honest with the rest of screen."
- "remember single sources. we shouldn't be pulling the same answers from different places."

Red state measured on `e6520e84f` (origin/neu-preview before the seat fix). Green state measured on `bc50b7b82` (origin/neu-preview now: it contains `neu-seat-dead-end`, `neu-one-plan-list` and `neu-single-source-sweep`). Machine: arm64 Mac, Playwright through `hostv2/scripts/pwslot.sh` only.

## 1. Why rounds 1 and 2 missed it

The owner found the Next step ask "Seat your guests." on the live preview: "1 confirmed guest still needs a seat", a headcount stepper and chips, no control that opens Seats, and the aside said "Nothing else is waiting." Rounds 1 and 2 never produced that state (their seeds had no confirmed-but-unseated guests) and their definitions did not count a hero that has controls but no door forward. `noHeroDeadEnds.spec.mjs` counts any visible button in the hero card (read in source, not re-run on the seat seed), and a stepper is a button.

## 2. Definitions added this round

**Def 5, no door forward.** A hero, ask or card names a job or a problem and offers no primary control that goes to where the job is done, and nothing else on the screen does either. A stepper, chips or Done alone do not count when the text says to do something elsewhere. Measured by pressing: a door is a control whose press changes the URL, the layer count, the shell view, the sheet title, the ask text or the card text. The detector splits asks into two kinds, declared per case from the ask's own wording:

- `goto`: the ask sends you elsewhere (seats, the nudge, the vendor, the list). A non-generic control must go there. Steppers, chips, text fields, the plan-parts strip, the header and "later" are excluded as generic.
- `answer`: the ask is a question the card answers (a date field, option buttons, the count). A visible, enabled, non-generic answer control in the card is the door.

**Def 6, the hero lies about the screen.** Hero text disagrees with the aside, rail or tiles. Extended to counts (unseated, unpaid, unconfirmed, unassigned, late): the number in the hero and every other place that states it must be the same number, and a hero that says "all quiet" cannot sit over a screen that says something is late.

**Def 7, two sources for one fact** (added mid-audit on the owner's 12/15 rule). The same fact (a list of parts or doors, a part's label, a status, a count, the next step, a selected state, a date, a money figure) computed or hard-coded in more than one place, whether or not the screens currently disagree. Static method: grep for every place a fact is derived. Runtime method: read the same fact from every surface and assert one value. Single-source spec form: every surface renders the same value, red-proofed by re-splitting the source.

## 3. Seed matrix: which asks could be reached

Seeds are in `hostv2/review-artifacts/dead-ends-audit-r3/scripts/zzR3Seeds.mjs` (a cookout with every ordinary question answered, then one thing changed; the clock pinned to 12/14/2026; guests seated through `guest.table`, because a `tables:[{guestIds}]` shape does not seat anyone). Each seed was read at 1, 3, 10, 20 and 60 days out. Per-cell JSON is in the artifacts folder.

| Ask (hero text) | Reached? | Seed that reaches it | Door? | Where the door goes | Def violated |
|---|---|---|---|---|---|
| Seat your guests. | yes | 8 confirmed, none seated | **no** (red) | Rail "Seats" tile at 1440 only; **nothing at 390** | 5 (F-R3-0), 6 (F-R3-2) |
| Nudge the 8 who haven't replied. | yes | 8 invited, deadline 2 days past | **no** (red) | Rail "Guests" tile at 1440 only; nothing at 390 | 5 (F-R3-1), 6 (F-R3-2) |
| Confirm final guest count. | yes | 8 "Maybe", event in 1 to 3 days | yes, in place (the stepper is the answer) | in the card | none found |
| Settle your decisions. | yes | birthday, event in 1 to 3 days | yes | "Resolve 7 decisions" expands the list inline (probed, 7 rows, each "Open decisions") | none found |
| Pay your caterer. | yes | booked caterer, balance 3 days past | yes in neu (hold-to "Mark as paid", counted by label, never pressed); default look keeps it in the top bar | the payment control | none found |
| Get proof Test Venue is insured. | yes | venue within 30 days, COI requested | yes | "Chase them again" | none found |
| Bring the plan inside your budget. | yes | budget under the costs | yes | "Open the list" | none found |
| How much do you want to spend? | yes | no budget | yes, in place | option rows | none found |
| Add the day. / Confirm the start time. / Add your address. | yes | blank date / start / address | yes, in place | fields | none found |
| Add who's coming. | yes | no guests | yes, in place | count stepper | none found |
| Who is running the grill? / Make the food call(s). / Who has a food allergy? | yes | blank food choices / allergies | yes, in place | option buttons | none found |
| How are guests staying? | yes | overnight group trip | yes, in place | options | none found |
| N key vendors are still not booked. | yes | round-2 wedding seed (crawl, 390) | yes | Next step card | not re-measured |
| Quiet until ... / "See what's below" (calm) | yes | every seed with nothing open at 10+ days | yes: "See what's below" goes to Your plan (pressed at 1440, 1180, 820, 390) | Your plan | 6 (F-R3-3) |
| Ask X about insurance. | yes | any vendor without `coiStatus:'n/a'` | not isolated | | n/a |
| Vendor conflict (arrival order) | **no** | two booked vendors, venue later than DJ | | | the hero is calm at 10 and 20 days and "Get the food" at 1 and 3 days: ranking hides it |
| Catering count != confirmed | **no** | caterer plus mismatched `catererCount` | | | same masking |
| Vendor unconfirmed / reconfirm | **no** | booked vendor, event within 3 days | | | "Do the shopping" / "Get the food" outrank it |
| Flights | **no** | pair trip with flights | | | the seed raised "How do you set the budget?" first |
| RSVP replies waiting (aside tile) | yes | "Waiting on others" row | | | none found |
| Lodging ask | yes | (see above) | | | none found |
| COI critical, RSVP chase soon, budget-over variants | yes | | | | covered above |

Could not be triggered, and why: vendor conflict, catering count, vendor confirm and reconfirm are raised after food and shopping asks in the ask order, and the cookout seed keeps raising "Get the food" and "Do the shopping" (timeline asks, not food choices) at 1 to 3 days. At 10 and 20 days the hero is calm and those asks do not appear as the hero at all. Flights: the pair-trip seed is held by the budget ask. Each needs a seed that answers the food and shopping timeline, which this round did not build; that is the first thing to do in round 4.

## 4. The detector

`hostv2/e2e/everyAskHasADoor.spec.mjs` (new). 16 cases, each at 1440x900 neu dark, 820x1180 neu light, 390x844 neu dark and 1440x900 default dark. Each case first asserts the hero says the seeded ask (a case cannot pass by asking something else) and that every seat count on the screen agrees with the seed, then asserts a door. Extra tests: the plan-parts strip does not say everything is handled over an open ask (3), calm hero over late count (1), and the detector red-proof (1).

`hostv2/e2e/everySurfaceSaysTheSame.spec.mjs` (new, definition 7). One seed at 1440x900, 1180x820, 820x1180 and 390x844. Reads the door keys, the progress count and the next-up pointer from Next step and Your plan, and asserts one value. Plus a source check: no place re-derives a key word after `keyWord()`.

**Red-proof, in the spec (passes on both builds).** The detector flags a clean ask whose controls were removed in the page, and flags one that only offers an inert 60x60 button. It also fails on the seat ask on the red build, and on the neu-preview green build the seat cases pass.

**Results.**

| Build | everyAskHasADoor | everySurfaceSaysTheSame |
|---|---|---|
| Red, `e6520e84f` | 69 tests: **16 fail** (seat 4, seat-one 4, rsvp-nudge 4, def 6 strip 3, calm vs late 1), 53 pass (every other ask, and the in-spec red-proof) | 5 tests: **5 fail** (the four viewport tests, plus the source check). S1 door key at 1440 and 1180 (the rail grid is drawn only there); S2 count at 1440, 1180 and 820; S3 next step at all four |
| Green, `bc50b7b82` | 69 tests: **8 fail** (rsvp-nudge 4, def 6 strip 3, calm vs late 1), 61 pass (the 8 seat cells now pass: "Open seating" goes to "Who sits where") | 5 tests: **3 fail** (S2 count at 1440, 1180, 820), 2 pass (S1 and S3 fixed by `neu-one-plan-list`, the source check passes; 390 does not draw the strip) |

## 5. Findings, ranked

Tags: (a) code, with a named machine check and a red-proof; (b) owner call; (c) needs real people or a device.

| # | Finding | Tag | Check and red-proof |
|---|---|---|---|
| F-R3-0 | "Seat your guests." carries only the headcount editor (`-`, an "Exact guest count" field, `+`, chips 20/40/80); no control opens Seats. Measured at all four viewports and the default look. At 390 the screen has no Seats door at all (tabs only). | (a) | `everyAskHasADoor` seat and seat-one cases (8 cells) fail on `e6520e84f`. Fixed on `neu-seat-dead-end`: the 8 seat cells pass on `bc50b7b82` (neu, 3 viewports, plus the default look through the top-bar "Open seating"). Red to green demonstrated. |
| F-R3-1 | "Nudge the 8 who haven't replied." draws the same headcount editor; the ask routes to `focusField 'rsvp-nudge'` but the hero has no control that opens it. New this round (not in the owner's report). | (a) | `everyAskHasADoor` rsvp-nudge cases (4 cells) fail on the red build. Green: **still red** on `bc50b7b82` at all 4 cells. Open. |
| F-R3-2 | Def 6. The strip says "Plan parts · 8 of 8" (every bar lit) and the plan list says the Guests part is handled while the hero asks to seat guests or nudge replies. | (a) for the check, (b) for which side is right | `[def 6]` seat, seat-one and rsvp-nudge fail on red. Green: **still red** at `bc50b7b82` (3 tests). Open. |
| F-R3-3 | Def 6. Calm hero "Quiet until Dec 17. All quiet" over a Calendar that says "14 late", a "Today's session 0 / 14 late" tile and "Nothing else is waiting." (screenshot opened). Seed caveat: the late items are vendor timeline tasks created by a plan made in October, so a real plan with a late vendor task shows this too, but a seed that creates its own late tasks is the trigger here. | (a) | `[def 6] calm hero` fails on red (14 late at 10 days; 3 late at 20). Green: **still red** at `bc50b7b82`. Open. |
| F-R3-4 | Def 7. Rail grid draws the door keys without "Keep it on track" (11 doors, "Space"); Your plan draws 16 ("Space & helpers"). Static: `keyWord()` maps a label, then `HostShellV2.jsx` re-splits its result on " & " in two rail places (`keyWord(areaLabelFor(p.id)).split(' & ')[0]`, `keyWord(r.label).split(' & ')[0]`) while the plan page uses `keyWord()` alone. "Space, seats & helpers" is hard-coded in 5 files (`HostShellV2.jsx`, `NeuBxB.jsx`, `NeuSpaceBring.jsx`, `PartsKitV2.jsx`, `sectionDirectory.js`). Owner already knew; recorded with evidence. | (a) | `everySurfaceSaysTheSame` S1 (4 viewports) and the source check fail on red. Builder `neu-one-plan-list` owns the fix. Green: S1 and the source check pass on `bc50b7b82`. Red to green demonstrated. |
| F-R3-5 | Def 7. Next step says "Plan parts · 8 of 8" while Your plan says "3 of 12 sections done", for the same plan. Two derivations: the parts strip (`shellRibbon.parts`) and `shellHandledLine()` (`shellHandled()` over loose parts plus section rows). | (a) | S2 fails on red at all four viewports. Green: **still red** on `bc50b7b82` at 1440, 1180, 820 (390 does not draw the strip). Open. |
| F-R3-6 | Def 7. Your plan's next-up pointer says Venue while the hero says "Seat your guests." Two pickers: `ypNextK` (`nextOpenSection(planRowsInOrder())`) and the hero's `heroAskFor` queue. Owner already knew; recorded with evidence. | (a) | S3 fails on red. Builder `neu-one-plan-list` owns the fix. Green: passes on `bc50b7b82`. Red to green demonstrated. |
| F-R3-7 | Def 7, static, not a failing screen today. The late count is derived two ways on one line: `calendarLate(items, today) \|\| queue.filter(a => a.dueInDays < 0).length` (`HostShellV2.jsx` line 14241) and again in `neuMode.js` (`late ? 'late' : 'needs'`). The `\|\|` means two sources are in play whenever the first is 0. | (a) | no check yet. A spec reading the late count from the rail, the Calendar tile and the checklist at one seed is round 4. |
| F-R3-8 | `noHeroDeadEnds.spec.mjs` counts any visible button in the hero card (read in source). A stepper satisfies it. The new detector measures the press instead. | (a) | Not changed (rule: do not weaken). Whether to retire or tighten it is the owner's call. |
| F-R3-9 | The seat and nudge steppers and chips are 32px tall (`-`, `+` 46x32; chips 44x32) at 1440, under the 44px target. They became the only controls on those asks. | (c) | measured on a desktop viewport only; touch fit on a real iPad not checked |
| F-R3-10 | Whether a rail "Seats" tile counts as a door for a door-less hero (it exists at 1440 and 1180, not at 390 or 820). The detector reports it as "elsewhere" and does not assert it. | (b) | the owner's rule is that the hero has the door; this audit followed it |

Carried from round 2 and not re-verified here: F1 to F14 of `2026-12-14_DEAD_ENDS_AUDIT.md`.

## 6. Definitions 1 to 4 on the newly reached screens

Crawl: 8 configs (cookout calm and "calm entry", a past wedding, a wedding about to happen, a pair trip, an empty "bare" plan, wedding at 390 neu, wedding at 820 default) at depth 2, 7 minutes each, `queueLeft` 0 to 51 per config, so not exhaustive. Result: 0 dead controls, 0 traps, 0 empty ends, 0 console errors across 1,233 presses. Screens reached are the Next step, Your plan, The Day, After, Calendar, part pages (date, venue, food, money, hiring, seating, checklist), Guests, the Search palette and sheets (Your plans, Co-hosts, Split the costs, Share with family, Settings, Feeling stuck?, Ask No Guesswork, a vendor sheet).

## 7. The 52 unreached screens

Counting rule: the round-2 title match (`r3coverage.mjs`). **Before 58 of 110, after 58 of 110 by the crawler's rule: 0 newly reached.** The crawl's reach was the same shell and part screens round 2 already counted; the 52 are mostly invite, guests-kit, settings sub-screens, receipt, photo and flights surfaces that need seeds the crawler does not drive (no real send, upload or purchase). By hand, two more are reached and pressed outside the crawler's counter: the neu calm entry ("Open the plan", crawl config `calm`) and the calm top ("See what's below" goes to Your plan, measured at all four viewports). If those two are credited, 60 of 110. The title rule does not credit them, so the number to quote is 58 and the by-hand 60 is flagged as not machine-counted.

## 8. Screenshots opened

All in `hostv2/review-artifacts/dead-ends-audit-r3/shots/`: `seat-unseated~60~D.png` (1440 neu dark, F-R3-0), `seat-unseated~60~P.png` (390, no Seats door), `seat-D-default-dark.png` (the owner's screen in the default look: "All 8 plan parts handled" and "Nothing else is waiting." under "Seat your guests."), `calm-below-P.png`, `plan-D.png` (rail 11 vs plan 16, Space vs Space & helpers), `calm-late-D.png` (F-R3-3), `vendor-pay-D-default-dark.png` (the default look keeps "Mark as paid" in the top bar). Green-build screenshots were not opened.

## 9. Not verified

- Nothing was run on a real iPad, phone or the live site.
- The cause of F-R3-0 and F-R3-1 (`renderEditor` picking the headcount editor by domain `guests` in `HostShellV2.jsx` near line 12085, ignoring the authored ask) was read from source, not proven by a run. The seat builder's fix is the proof for seats.
- The 4 asks that could not be triggered (section 3) are unmeasured.
- Chips and steppers on the seat ask were pressed in the detector; whether they change the real guest count was not asserted.
- Load rules: a few Playwright runs started at 1-minute load 6.3 to 7.7 (the rule was under 6 for Playwright); the first crawl started at 7.68.
- Defs 1 to 4 are crawler counts with unvisited queue, not a full pass.

## 10. Reproduce

```
cd hostv2 && AUTH_BYPASS=false ./scripts/pwslot.sh npm run e2e:build
PWSLOTS=4 PWWORKERS=2 ./scripts/pwslot.sh npx playwright test e2e/everyAskHasADoor.spec.mjs e2e/everySurfaceSaysTheSame.spec.mjs --retries=0 --project=desktop
```

Seed library, matrix, crawl and coverage scripts: `hostv2/review-artifacts/dead-ends-audit-r3/scripts/`. A run with no summary line did not run.
