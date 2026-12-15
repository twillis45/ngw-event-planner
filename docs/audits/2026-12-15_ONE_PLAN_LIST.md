# One plan list: the sidebar tiles, the Your plan page and the phone tab are one list (December 15, 2026)

Builder record, branch `neu-one-plan-list`. Owner report, 12/15: "the menu that doesn't match." Everything below was read from code; what was measured and what was not is marked.

## 1. Why the two lists differed (root cause, proven)

There were two renderers walking the same directory (`sectionGroups()` in `src/lib/sectionDirectory.js`) and each deciding for itself what to draw:

| Where | What it did | Effect |
|---|---|---|
| `hostv2/src/neu-vp-shell.css:60` | `.srail-g:not(.srail-head):not([aria-label="Places"]):not(:has(.srail-prog)):not(:last-child){ display:none }` | Every rail group after the first ("Keep it on track", "More") was in the DOM and hidden. Risks, Messages, Split and More never showed. |
| `HostShellV2.jsx` rail tile (was ~13829, 13856) | `keyWord(label).split(' & ')[0]` | The key map `KEY_WORDS` (`neuMode.js`, owner 12/10) says `'Space, seats & helpers': 'Space & helpers'`; the rail cut it at " & " to "Space". |
| `neu-vp-shell.css:89` | `.board[data-shell-view="plan"] ~ .srail-g:has(.srail-prog){display:none}` | On Your plan the rail's grid is hidden on purpose (the page body is the list). So the owner saw the rail's partial grid on Next step and the full list on Your plan. His hypothesis ("on Next step the logic is different") is right: same data, different renderer rules per view. |

Not true in code: the report said the page lists Calls before Calendar. The directory order is Calendar then Calls (`sectionDirectory.js`, `calendar` row before `decisions`), and both renderers draw it; the red run printed the page as `... Checklist, Calendar, Calls`.

Evidence (red, before any change, `e2e/planListsMatch.spec.mjs` on the unmodified `origin/neu-preview` build): rail `["Date","Venue","Guests","Food","Money","Hiring","Space","Seats","Checklist","Calendar","Calls"]` against page `[... "Space & helpers" ... "Calendar","Calls","Risks","If it rains","Messages","Split","More"]`, headings `[]` against `["Keep it on track"]`. 10 of 10 list tests failed.

Views the rail tiles are visible in: Next step, a section open (sheet), The Day, After. Before the fix all four drew the same short list; Your plan hid it. The spec asserts the list is identical in each (`PLANLIST views {"day":true,"after":true,"next":true}`).

## 2. The fix: ONE list, `hostv2/src/planDoors.js`

`planDoorGroups({ groups, loose, labelOf, keyLabelOf, collapseExtras, extrasOpen })` returns the ordered groups and doors, with each door's id, kind, full label and one-word key. The Your plan page and the rail tiles both map over it; the phone's Your plan tab is the same page. The per-event-type vocabulary stays where it always was (`sectionDirectory.js`: `VOICE`, `rowVoice`, the pair and span rules) and is read through `sectionGroups()`, so it is not flattened.

- **Wide layouts (the sidebar layouts, 1180 and up, `deskSel`):** every door from the start, no More tile. The extras (Make it yours, Share with family, Co-hosts, Ask, Feeling stuck?, You & settings) follow "Keep it on track" under a "More" heading. The One-Event Pass keeps its own section after them on the page; the rail tile grid omits it as it always did (asserted).
- **Narrow layouts (phone, upright iPad):** the extras sit behind ONE tile at the END of the list. Closed it reads "More"; open it is the same tile reading "Fewer", still last; Escape or the tile puts them away and focus stays on it (spec).
- Threshold: the sidebar layouts are the ones that have the rail (`shellSide && railUp && !shortSide`), measured at 1180x820 and 1440x900. The upright iPad (820x1180) has no rail and is narrow here. Not measured: 1024 to 1179.

## 3. Per-event-type vocabulary (reported, not changed)

Source: `sectionDirectory.js` `VOICE.trip` and the pair/span gates. Both renderers read it through `sectionGroups()`. The spec (`every event type`) seeds all 49 playbook types and asserts rail == page at 1440 and 1180 and the phone's closed list == wide list minus extras. It also asserts a Couples Trip has Where you're going, Who's going, Meals & groceries, Bookings, Your days and none of Seats, Space, Hiring.

Trips and couples (`/trip|couple/i`) rename: Venue to "Where you're going", Guests to "Who's going", Food to "Meals & groceries", Hiring to "Bookings"; the seats door is hidden; a plan for two also drops Space. The key words come from `KEY_WORDS` or the first part of the label: "Going", "Who's going" (no entry, so the whole label is the key), "Meals", "Bookings", "Days". The owner saw "Who's go…" truncated; the rail tile key used `white-space:nowrap` with an ellipsis. It now wraps inside the tile (the page's keys already wrapped), and the spec asserts no door name is clipped in its tile. The Plan page uses the same labels for the same event (same source).

PER-TYPE TABLE: see the `PLANLIST per-type` line printed by the spec (49 types). Not copied here to avoid a stale second list.

## 4. The next-up tile follows the hero (one source for "what is next")

Two rules existed. `ypNextK = nextOpenSection(planRowsInOrder(), null)` (`HostShellV2.jsx`, Your plan IIFE) picked the first not-done section in the page's own order: Venue when Date was done. The Next step hero reads `queue[0]` (`heroAskText`, `HostShellV2.jsx` ~6483). They disagree whenever the queue ranks something other than the first open section. Now `heroDoorId()` (`planDoors.js`) maps where the hero's button lands (`resolveRoute(queue[0].route).kind`) to a door: seating, budget, guests, vendors, food (and bringing), rain, crabs, ground, air, costshare, split, lodging, days, decisions, risks, messages, meaning, tasks, space, venue; `date` and a stage landing anchored on the date go to the Date part, anchored on the venue to Venue. A draft, the celebration, a sweep, a stage and an unroutable ask have no tile: no tile is marked next, and the page says "Next up isn't one of these sections."

The queue's priority order was NOT changed (the owner decides it). Seen in the spec on a plan with a date and no venue: the hero asks "Add your address." and the next tile is Venue; with no guests the hero asks "Add who's coming." and the next tile is Guests; with a venue and twelve guests the hero's tile is the one marked Needs you. The owner's earlier case (hero "Seat your guests." with Venue unset) is not reproduced by a plan this small; the seating ask appears in `surfaceRegistry.js:693` as a decision ask and ranks by the queue, which I did not read end to end. Not verified.

The look of the next-up cue is unchanged (lifted, bold, the blue line under it; owner 12/15 10:22, "they don't clash"). A quieter "Next" tag exists behind `PLAN_NEXT_MARK` (`planDoors.js`), default OFF.

OPEN and NEXT are independent by design: the open tile is the one the host chose and defaults to the next-up tile only until a choice is made. The spec covers both the differing case (Food open, Venue next) and the same-tile case (phone).

## 5. What every mark on a panel button means (from code)

| Mark | Meaning | Kind | Where it comes from |
|---|---|---|---|
| Green dot | Done: every part of the section is handled | Status | `sectionRowStatus` (`partPathFor.js`) 'done'; `--neu-status-done` |
| Grey (sunk) dot | Open: something is still to do (not started or in progress) | Status | 'open'; `--neu-led-open-fill` |
| Amber dot, lit ring | Needs you: the board's question is about this section | Status | 'now'; `--neu-status-needs` |
| Amber dot in the corner | Something before the day (inside 0 to 2 days) | Status | `data-before-day`, `lib/dayBefore` |
| No dot | A tool or place with no status (Calendar, Messages, Co-hosts, settings) | None | no state tag |
| Left bar, blue, 3px | Selected: the one you are looking at | Selection | `--neu-c-bar`; `.srail-row.on`, `.yp-row[data-yp-sel]` |
| Pressed in (carved) | Selected (NEW, see below) | Selection | `--neu-carve` + rim |
| Accent label and icon | Selected | Selection | `--neu-c-accent-ink` |
| Lifted, bold, blue line under it | Next: what the plan does next | Status of the plan | `data-yp-next`, `--neu-lip-now` |
| Raised | Not selected | None | `--neu-raise-sm` |
| Hover / press | Interaction | Interaction | `:active` carves for 1px |
| Focus ring | Keyboard focus | Interaction | global focus ring |
| Disabled | Not used on tiles | n/a | none found |

Two blues exist: the lit key's line and the "now" light (`--neu-status-now`, used by `.neu-light.is-now`, the current step's dot and the plate's Open key) and the selection bar `--neu-c-bar`. They are different tokens for different things. The word "now" is also the state name of the AMBER tile light (`yp-st is-now`, `--neu-status-needs`): the same state name is painted two ways (amber on a tile, blue on a step or the Open key). That is a naming collision, not a second source of truth for the tile's state; I did not restyle it. The legend says: blue bar = the one you're looking at; blue line under it = next; amber = needs you; grey = open, still to do; green = done. Not in the legend: the blue dot on a step or on the Open key (the step you are on).

## 6. Selection, the press, the icon (changes the owner was told earlier)

- **Pressed in used to mean DONE** (`.yp-st.is-done` carved the tile) in the sidebar grid and on the page. On the wide page the open tile was also carved, so the two were indistinguishable. Now the SELECTED tile is carved (`--neu-carve` plus the rim) with the left bar and the accent ink; every other tile is raised, done ones too; done is the green dot. This changes what the owner was told earlier ("done = pressed in"). One line reverts it: `--neu-tile-done-shadow` (`neu-vp-shell.css`, set to `var(--neu-press)`).
- The icon: tile icons draw in `currentColor`. The selected tile's color is now `--neu-c-accent-ink` on the row, so the icon follows; spec reads the svg's computed `stroke` (not `color`).
- The selected tile also wears a bar on the Plan page. History: the Plan page's open tile had a carved well and no bar; `git log -S"yp-row[data-yp-open]::before"` finds none, so it never had one. What the owner saw as a blue line "along its edge, curved at the corner" was the NEXT tile's lip (a bottom inset shadow), not a selection cue. Removed from nothing; the bar was added. There was no regression to bisect.
- Selected defaults to the next-up tile when nothing has been chosen (assumption from the owner's "it doesn't go blue until a panel button is pushed"; undo: set `selK` to the open tile only in `HostShellV2.jsx`, line starting `const selK`).

## 7. The legend

One definition, `PLAN_STATES` in `planDoors.js`. The rail shows one line under the tile grid with an entry per mark in use; the Plan page subtitle says the same words, same order (`planLegendLine()`). Spec asserts each entry's dot color equals the tile dot's computed color, every tile with a light says it in its accessible name, and the legend does not push the foot out of view.

## 8. Words fixed

- "Replies · 1 of 5" now reads "1 of 5 replied" (`src/lib/guestPath.js`), because the plate's heading counts steps ("3 of 5 done"). `theRepliesStepCountsAShareLink.test.js` updated first (red), then the source (green); six guest-path suites pass. Other step values with the same ambiguity (a bare "N of M"): `partPaths.js:353` (locked of total), `partPathsB.js:119` (helpers confirmed), `:182` (seated of confirmed), `partPathsDay.js:128` (day-of done of total). Not changed.
- The "Ask No Guesswork" and "Feeling stuck?" extras share one help glyph (a ? in a circle). Flagged, not changed.

## 9. The done check

See the numbers the spec prints (`PLANLIST checks`): the tick drew at 12px in a 16 viewBox with stroke 1.5, about 1.1px, in done-green on the carved well. Now a done-green disc (the one `--neu-status-done` token) with the page tone as the tick, 16px, stroke 2.25.

## 10. What was not verified

- The "before" rail screenshots (no old build kept) and the live preview. After screenshots: see the handoff entry.
- Seating-over-venue priority (section 4).
- The independent score and the full known-red comparison (see the handoff entry for what ran).
- 1024 to 1179 widths; the legend at 1024.
