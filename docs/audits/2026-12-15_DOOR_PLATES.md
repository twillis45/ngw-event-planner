# Every door has a plate (Your plan, 1440x900 and 1180x820)

Builder record, branch `neu-door-plates`, December 15, 2026. Owner request (10:44 AM): for Messages, Split, Make it yours and the other doors, "ok to have open on the right column, but lets show like here" (the Space, seats & helpers plate: state kicker, title, "Next:" line, "Start to finish" step list, lit Open key).

## What was actually wrong

The premise "some doors navigate away" did not hold at these sizes. The wide Your plan already builds a plate for every door in the shared list (`deskKeys` in `HostShellV2.jsx`, one `NeuDeskPlate` for the open one), and a first tap only selects. Measured with Playwright at 1440x900 and 1180x820, dark and light, Brunch and Couples Trip (`everyDoorHasAPlate.spec.mjs`, `DOORS_TABLE=1`): every door stayed on Your plan on the first tap and drew its own title and Open key.

Two real defects, both fixed:

1. **The empty placeholder.** Doors with no Start to finish page drew their one-liner AND "Nothing to track here yet. Open it to see everything in it." under it (11 doors on Brunch, 12 on the trip). The line is the door's own state; the placeholder contradicted it. `NeuDeskPlate` now draws the placeholder only when there is neither steps nor a line.
2. **The Pass tile did not follow the plate.** Its plate opened, but the tile never got `data-yp-sel` / `aria-current` (the other builder's selected look keys off those), so the plate and the highlighted tile disagreed. It now reads the same `selK` as every other tile.

## Doors before (from code and from the Playwright run)

Plate = the right-hand plate on the first tap. Steps = a Start to finish list from `partPathFor` (page in `SECTION_PAGE`, plus the date part). Kicker = `SHELL_STATE[shellRowState(k)]`, the same word as the tile.

| Door | First tap | Steps (single source) | Kicker | Line shown before | Before: defect |
|---|---|---|---|---|---|
| Date & time (part) | plate | yes (date) | yes | Next / done line | none |
| Venue, Guests, Food, Your money, People you're hiring, Space, Who sits where, Calls, What could go wrong, Make it yours | plate | yes (partPathFor page) | yes | "Next: step · count" | none (Your money and Calendar draw their own picture in place of the list) |
| Your checklist | plate | page exists, no steps yet on these seeds | none | its own line | placeholder under the line |
| Calendar | plate | none (draws the calendar rail) | none | its own line | none |
| Your days (trip) | plate | none | none | "The plan, day by day" | placeholder under the line |
| Messages | plate | none | none | "What you've sent, and what came of it" | placeholder under the line |
| Split the costs | plate | none | none | "Who paid for what, and who owes whom" | placeholder under the line |
| Share with family, Co-hosts, Ask No Guesswork, Feeling stuck?, You & settings | plate | none | none | its own line | placeholder under the line |
| The One-Event Pass | plate | none | none | "$39 · one event" | placeholder under the line; tile not marked selected |
| Travel & where you are staying (trip with a shortlist) | plate | none | none | "1 place on your shortlist" | none; its Open key leaves the app for the lodging cockpit (`?demo=lodging`), by design |

Doors that do not appear on these two seeds (not exercised): If it rains (needs an outdoor plan), Getting here and Getting around (need a travel roster), Crab order. They ride the same `deskKeys` path, so they take the same plate, but no run here proved it.

Phone and the upright iPad (820 portrait) are unchanged: `deskSel` is false there, and the placeholder change only applies to a plate that has no line.

## What changed

- `src/NeuDeskPlan.jsx`: the placeholder shows only with no steps and no line.
- `src/HostShellV2.jsx`: the Pass tile carries `data-yp-sel` and `aria-current` from `selK`.
- `e2e/everyDoorHasAPlate.spec.mjs`: new.
- No second step list was written. Steps still come only from `shellPagePath` -> `partPathFor`; the kicker only from `shellRowState`; the line from the same step list or the shared list's own `sub`.

## Doors with no multi-step path: owner's call

These show ONE honest line (their own `sub` from `sectionGroups`) plus the Open key, no kicker, no steps. The spec fails if one of them ever shows steps (`PATH_DOORS` is the allow list).

Messages, Split the costs, Share with family, Co-hosts, Ask No Guesswork, Feeling stuck?, You & settings, The One-Event Pass, Your days, Calendar (its own picture), Travel & where you are staying, Getting here, Getting around.

Decisions for the owner:
1. **State word on these.** They have no status by design ("a tool or a place has no status", `partPathFor.js`), so there is no kicker. Showing one would mean inventing a state. Say if you want a neutral word instead (for example "Tool").
2. **Live lines.** Most of these lines are static descriptions. Messages could say "3 sent, 1 not delivered" and Split could say who owes whom, but each needs its own reader, which is new work, not in this change.
3. **Lodging Open key** leaves the app for the cockpit page on a trip with a shortlist and no stays listed. It was that way before; the spec asserts it and the browser Back returns.

## Verification

See the handoff entry for counts. Screenshots opened: `review-artifacts/door-plates/` (Messages, Split, Make it yours; 1440, dark and light).
