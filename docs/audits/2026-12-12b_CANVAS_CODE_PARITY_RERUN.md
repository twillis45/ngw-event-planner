# Canvas-to-code parity, rerun to close the unknown rows

Date: December 12, 2026. Code: origin/neu-trips `2f78ce6e6` (prior run `4cd2b0f80`). Rows: `2026-12-12b_CANVAS_CODE_PARITY_RERUN.json` (393 rows, same fields as the prior file plus `status_prev_run`, `resolved_by`, `render_check`, `reverified_note`, `unknown_reason`, `children_rollup`, `gap_score`). No app code was edited.

## Before and after

| Status | Prior run (4cd2b0f80) | This run | Change |
|---|---|---|---|
| built | 115 | 178 | +63 |
| partly | 161 | 191 | +30 |
| not built | 4 | 11 | +7 |
| unknown | 113 | 13 | -100 |
| total | 393 | 393 | |

All 113 unknown rows were looked at. 100 are resolved: 63 built (31 of them the viewport rows, rendered), 30 partly, 7 not built. 13 stay unknown on purpose: they are read-me or feature-map boards (AF0, CL0, F10, GI0, HR0, HX0, IV0, MN0, RK0, SD0, SO0, TD0, W0), not screens. Each carries a `children_rollup` of the child boards its text names and their statuses.

"Built" here still means what it meant last time: the board's copy and structure are found in code at the cited lines. Only the 31 viewport rows were also rendered. A built row is not a pixel match.

## What changed besides the unknowns

Re-verification of rows previously built whose files changed since `4cd2b0f80` (27 files changed; code: HostShellV2.jsx, InviteDesignSheet.jsx, inviteLooks.js, inviteNewLooks.js, neuPress.js, offline/register.js, offline/swTemplate.js).

- Every evidence line from the prior run was mapped through the git diff hunks to the current tree. 478 references sit in unchanged files; 237 only shifted (HostShellV2.jsx gained an import line); 0 fall inside a changed hunk; 0 files missing. Remapped lines are in the new JSON. 11 prior evidence entries were not file:line strings (for example the bare directory `hostv2/src/offline/`); they were left as written, except C17 and C19, which now cite files and lines. A mapped line means "the text is still there", not "the row was re-read".
- Only two built-or-partly rows cite the changed non-HostShell files: SD9 (built, stays built) and IV6 (partly, stays partly).
- **IV3 (partly) now differs more from its board.** Board says 16 looks. With `NEW_INVITE_COLORS` on, `inviteLooks()` deals **32** looks (measured by running the function on a sample cookout, then deleting the probe). Status unchanged, gap larger.
- **IV5 (partly)**: the textured Stock picker, Foil/Finish rows and Gold foil group are off (`NEW_INVITE_TEXTURES = false`, owner 12/12). The three papers still carry foil and finish. Status unchanged.
- **C17, C19 (partly)**: the offline update flow changed (`applyWaitingUpdate`), but no saved-taps queue exists. A search of the RSVP outbox, "Use mine" merge and the offline shell files found none. Status unchanged. This is a not-found by search, not a test.
- **M1, FL1 (partly)**: `neuPress.js` key sound is now a low thunk. M1 specifies timings and haptics, FL1 a click and glyph motion; neither names the sound. Status unchanged, not re-read in depth.
- No board exists for "Update ready / Update now" (searched all boards by text). The shipped button has no design to compare against.

## The 31 viewport rows

Built the app with `npm run e2e:build` and ran 14 existing Playwright specs on it with `?neu=1` (bxaAfter, bxaCallsChecklist, bxaGuests, deskAfterMoneyAndPlan, foodAndGuestsAsTheirBoards, moneyAndFoodOnABigScreen, theCalendarAtIpadAndDesktop, theDesktopNextStep, theDesktopScreensFollowTheirBoards, theIpadHeldUpright, theIpadPartsFollowTheirBoards, theShellAtIpadAndDesktopWidths, twoPaneFlowsB, yourPlanIsMasterAndDetail). **137 passed, 0 failed, 0 flaky, 0 skipped** (264 s). Each row names its specs and viewport in `render_check`. Port 5233 was free; the config started and stopped its own preview server.

Limits: the specs assert layout (panes present, no overflow, sizes) and were not red-proofed by me. I looked at two renders (desk-bxb/risks-1440x900 and bxa-after/1440x900-1-turnout) and they show the two- and three-pane layouts. No render was compared to its board pixel for pixel. BX-hiring is built but deliberately reverses the board's order (owner 12/12, `neu-vp-bxb.css:147`).

## Rebuilt or reskinned, for newly resolved rows

Same rule as the prior run (baseline `94af364cd`): a new Neu*.jsx of 30+ lines and 5+ tags with a neu gate within 6 lines of its render and at least 50% of the matched board copy in it is "rebuilt"; structure added inside old files near the evidence lines is "mixed"; style-only changes are "reskin"; none tied is "unknown". I re-implemented the scan (the prior script was not in the repo). Given the prior run's own file sets it reproduces 166 of its 202 rebuilt/mixed/reskin values (82%), so treat single rows as indicative. Files are tied from each row's evidence only.

Newly resolved built-or-partly rows: mixed 67, n-a 2, rebuilt 2, reskin 22.

Caveats on specific rows: NV1-IP, YP1-IP and FD-IP read "reskin" or "mixed" because the iPad layout is a media-query hook (`NeuIpadP.jsx`, 21 lines, no JSX) plus `neu-ip.css`; the board draws a different arrangement and CSS delivers it. Rows with a 0.0 copy share are mostly old files whose copy is not in any neu file.

## Partly rows by page, ranked by user-facing difference

Ranking is a proxy, not a judgment: `gap_score` = (1 - board copy found) + 0.3 when the note says something was not found. Higher means more of the board is missing. It does not weigh how often a screen is used. Rows I read this run have specific notes; rows from the prior run carry its generic note.

### food-flow (25)

- C24 (0.8): Food flow copy matched in part (see evidence); behavior not confirmed.
- SH9 (0.8): "Or buy instead" swaps with chips exist on an opened item. Board's dedicated Swapped view ("On your list now", "Back to ribs") not found.
- W15 (0.8): An item shows "aim ~N unit" (HostShellV2.jsx:27504). The "Is it enough?" meter, the notch at the playbook aim and the "About ⅘ lb a guest" line were not found.
- W3 (0.8): Two menu calls with our pick lit and one key to take both exist as "Go with our pick" (partPaths.js:495, 518). Board key reads "Go with both" and shows both calls on o...
- KR1 (0.77): Kroger price code exists; 'matched to Kroger products' UI not confirmed.
- W1 (0.74): First visit is the how-it-is-cooked question with our pick lit; the three answers exist as the playbook's options. Board copy "How you cook" and the option sublines no...
- SH11 (0.67): "Send a run to a helper" sheet exists behind ?neu=1 (pick store list and helper, send as a text). Board promises the helper ticks items off and the host sees it; code ...
- SH7 (0.65): 'Copy the shopping list' exists; Instacart cart needs the key.
- W6 (0.45): "Name who brings N dishes" is the step action (partPaths.js:79) and one editor names a dish's bringer (HostShellV2.jsx:9226). Raised/sunken tokens per dish not confirm...
- IC2 (0.42): 'Send the list to Instacart' exists; board says needs the key.
- SH2 (0.42): Some distinctive board copy found (3 phrases, 58%).
- SH10 (0.36): Some distinctive board copy found (4 phrases, 64% of UI strings); not opened side by side.
- W14 (0.33): Some distinctive board copy found (1 phrases, 65% of UI strings); not opened side by side.
- WR (0.31): Some distinctive board copy found (1 phrases, 69% of UI strings); not opened side by side.
- F8 (0.3): Some distinctive board copy found (2 phrases, 70% of UI strings); not opened side by side.
- W10b (0.29): Some distinctive board copy found (2 phrases, 64% of UI strings); not opened side by side.
- SH8 (0.25): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.
- W13 (0.25): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.
- W9 (0.25): Some distinctive board copy found (2 phrases, 73% of UI strings); not opened side by side.
- RC2 (0.22): Some distinctive board copy found (2 phrases, 78% of UI strings); not opened side by side.
- W7 (0.22): Some distinctive board copy found (1 phrases, 78% of UI strings); not opened side by side.
- W4 (0.17): Some distinctive board copy found (1 phrases, 82% of UI strings); not opened side by side.
- W10 (0.09): Some distinctive board copy found (2 phrases, 82% of UI strings); not opened side by side.
- F4 (0.0): Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side.
- W12 (0.0): Some distinctive board copy found (1 phrases, 80% of UI strings); not opened side by side.

### concepts (17)

- M1 (1.13): Raised-key pressed state exists; the full 'press feel and edges' spec not confirmed.
- C16 (1.01): Web push code exists; Capacitor action buttons not found.
- C5 (1.01): Start a plan reads one typed sentence, shows it back for correction and builds ("Build my plan"). The board's "each thing you say becomes a key" / "Two things would he...
- C18 (0.97): Decline path exists; the host-side 'hand-off came back' surface was not confirmed.
- C19 (0.97): Offline code exists ('on this phone'); the Day-offline and back-online-settle specifics not confirmed.
- C10 (0.9): Co-host part ownership is built: a part belongs to whoever owns its open steps, initials ride the doors, "Whose parts?" dims the rest, holding a door hands it off (500...
- C17 (0.86): Offline code exists ('on this phone'); the Day-offline and back-online-settle specifics not confirmed.
- C13 (0.8): The dial names who runs the current moment ("Maya runs this", initials) and the stood-up Day has a lane per person. Not found: "Whoever finishes presses it. Everyone's...
- C21 (0.8): Reminders sheet exists; board says the timed server reminder is new and needs building.
- P1 (0.8): Hold-to-pay exists (HOLD_MS 1200); a 3x4 amount keypad now exists in NeuMoneySheets (was not found in the main-tree run). Prototype’s plan lights and hold hint per row...
- C11 (0.75): 'Hand off {part}' sheet exists (hold to hand off) plus 'Give this to someone' per step. Board YP3 is marked Concept C11.
- C9 (0.74): Thank-you flow exists; 'deck' presentation not confirmed.
- C7 (0.73): Phase 3 money stylesheet exists; 'one groove' not confirmed.
- C2 (0.63): Hold-to-confirm exists, used for payments; 'hold to do' on the Next step is not confirmed.
- C6 (0.63): Guest tokens: raised/sunken/outline states exist in NeuGuests; "Hold to nudge the 2 sunken" not found.
- C8 (0.54): The switch idiom (Hire | DIY per role) is built in Hiring, which cites C8. Calls use answer keys (CL1/CL0 "the answers are the buttons"), not centered switches; no "Fl...
- C1 (0.25): Your plan as a key grid: done pressed in, needs-you lit. Board hint "pressed in means done" is not in the JSX (code says "amber needs you, green is done"). Not rendered.

### dark (15)

- Checkin (0.75): The Day shows next moment, Then rows and behind chips. Older dark-page board; its "Done — what's next" wording and "3 things still open" card not matched.
- Glyphs (0.67): Colors match the board hexes (#1E2024, #0C0C0C, #5DBE8A, #E3A54A, #4DA3FF in neuTokens.json). Glyph grid is 16 as drawn but the stroke is 1.5 (glyphs.jsx:14), the boar...
- Calls (0.38): Some distinctive board copy found (1 phrases, 62% of UI strings); not opened side by side.
- Create (0.36): Some distinctive board copy found (5 phrases, 64% of UI strings); not opened side by side.
- Risks (0.36): Some distinctive board copy found (5 phrases, 64% of UI strings); not opened side by side.
- AddDate (0.33): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.
- Paid3 (0.33): Some distinctive board copy found (1 phrases, 67% of UI strings); not opened side by side.
- Paid2 (0.25): Some distinctive board copy found (1 phrases, 75% of UI strings); not opened side by side.
- Send (0.25): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.
- RV1 (0.24): Some distinctive board copy found (6 phrases, 65% of UI strings); not opened side by side.
- RV2 (0.24): Some distinctive board copy found (6 phrases, 65% of UI strings); not opened side by side.
- Main (0.2): Some distinctive board copy found (2 phrases, 80% of UI strings); not opened side by side.
- Paid1 (0.2): Some distinctive board copy found (2 phrases, 80% of UI strings); not opened side by side.
- Budget (0.17): Some distinctive board copy found (1 phrases, 83% of UI strings); not opened side by side.
- Event (0.06): Some distinctive board copy found (2 phrases, 94% of UI strings); not opened side by side.

### guests-flow (13)

- GI9 (0.9): Server batches reply alerts to one per hour (one per quarter hour on the day) and a device ping exists. Board lock-screen text ("2 new replies", "7 of 12 coming now") ...
- GI8 (0.73): The 3-day nudge gap exists (NUDGE_GAP_DAYS = 3) and the room shows reply states. The ring around a guest that refills over 3 days and the "nudged today" line were not ...
- GA10 (0.44): Some distinctive board copy found (4 phrases, 56%).
- GA2 (0.29): Some distinctive board copy found (2 phrases, 71% of UI strings); not opened side by side.
- GI4 (0.27): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.
- GI13 (0.25): Some distinctive board copy found (1 phrases, 75% of UI strings); not opened side by side.
- GA3 (0.17): Some distinctive board copy found (1 phrases, 83% of UI strings); not opened side by side.
- GI11 (0.17): Some distinctive board copy found (2 phrases, 83% of UI strings); not opened side by side.
- GI6 (0.17): Some distinctive board copy found (1 phrases, 67% of UI strings); not opened side by side.
- GA11 (0.12): Some distinctive board copy found (2 phrases, 86% of UI strings); not opened side by side.
- GA1 (0.11): Some distinctive board copy found (2 phrases, 78% of UI strings); not opened side by side.
- GI2 (0.0): Some distinctive board copy found (1 phrases, 83% of UI strings); not opened side by side.
- GI3 (0.0): Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side.

### food-explore (12)

- C27 (0.88): Food asks how it is cooked first, as a question plate with the engine's pick lit and its reason ("How is the food happening?", cooking_model call). Board wording ("How...
- C28 (0.84): Food flow copy matched in part (see evidence); behavior not confirmed.
- C23 (0.8): Food flow copy matched in part (see evidence); behavior not confirmed.
- C29 (0.8): Food flow copy matched in part (see evidence); behavior not confirmed.
- C25 (0.66): Food flow copy matched in part (see evidence); behavior not confirmed.
- SH5 (0.66): Trim to the budget: the gap is pinned on top and lines are biggest first, with a lit gap plate (HostShellV2.jsx:26577, 9789). Board's own "Trim the list" sheet with pe...
- C26 (0.63): Food flow copy matched in part (see evidence); behavior not confirmed.
- C22 (0.59): Food flow copy matched in part (see evidence); behavior not confirmed.
- F7 (0.42): Some distinctive board copy found (2 phrases, 58%).
- S5 (0.42): Board says the list is S2 (quiet list) plus S1 (one at a time). S2 is built (swipe list, store groups, "Add an item"). The "One at a time" key and view are not found.
- RC1 (0.22): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.
- SH1 (0.18): Some distinctive board copy found (1 phrases, 73% of UI strings); not opened side by side.

### trip-flow (11)

- TR4 (0.85): "Confirmation in hand" is distinguished from "confirmed" as the board asks. Care pairs ("Mom + Dana", caregiver has no room) not found.
- TR2 (0.4): Some distinctive board copy found (1 phrases, 60% of UI strings); not opened side by side.
- TR1 (0.39): Some distinctive board copy found (6 phrases, 61% of UI strings); not opened side by side.
- GR1 (0.38): Some distinctive board copy found (2 phrases, 62% of UI strings); not opened side by side.
- LD2 (0.33): Some distinctive board copy found (4 phrases, 67% of UI strings); not opened side by side.
- TR10 (0.33): Some distinctive board copy found (6 phrases, 67% of UI strings); not opened side by side.
- TR11 (0.33): Some distinctive board copy found (3 phrases, 67% of UI strings); not opened side by side.
- TR9 (0.29): Some distinctive board copy found (1 phrases, 71% of UI strings); not opened side by side.
- TP1 (0.25): Some distinctive board copy found (1 phrases, 75% of UI strings); not opened side by side.
- TR5 (0.18): Some distinctive board copy found (2 phrases, 82% of UI strings); not opened side by side.
- AR1 (0.14): Some distinctive board copy found (1 phrases, 86% of UI strings); not opened side by side.

### viewports (10)

- BG1 (0.75): Stand it up (NeuBoard) exists behind ?neu=1: clock, next moment with one Done key, a lane per person (behind/up next), the whole day on one line, Leave the board. Boar...
- TD5-IP (0.67): Wide live Day (two-column list on tall iPad) exists behind ?neu=1; not rendered.
- TD5-D (0.62): Wide live Day (list beside the dial, stand-it-up key, Enter marks done) exists behind ?neu=1. Not rendered at 1440.
- TD5-IL (0.62): Wide live Day exists behind ?neu=1; iPad landscape breakpoints not rendered.
- BG4W (0.52): Counter view exists; the screen-off is black in both themes in code, so a separate white frame is not confirmed. Not rendered.
- BG3W (0.5): Day screen-off exists; 'read it across the yard' sizing for the wide variant not confirmed.
- QE-IP (0.38): Component exists with 768 and 1600 breakpoints in neu.css; the per-device frames were not rendered.
- QE-W (0.25): Component exists with 768 and 1600 breakpoints in neu.css; the per-device frames were not rendered.
- QE-D (0.22): Component exists with 768 and 1600 breakpoints in neu.css; the per-device frames were not rendered.
- QE-IL (0.22): Component exists with 768 and 1600 breakpoints in neu.css; the per-device frames were not rendered.

### hire-flow (7)

- HR10 (0.43): Some distinctive board copy found (3 phrases, 57%).
- HR5 (0.23): Some distinctive board copy found (3 phrases, 69% of UI strings); not opened side by side.
- HR8 (0.23): Some distinctive board copy found (2 phrases, 77% of UI strings); not opened side by side.
- HR3 (0.2): Some distinctive board copy found (1 phrases, 70% of UI strings); not opened side by side.
- HR7 (0.15): Some distinctive board copy found (2 phrases, 77% of UI strings); not opened side by side.
- HR4 (0.12): Some distinctive board copy found (1 phrases, 75% of UI strings); not opened side by side.
- HR2 (0.1): Some distinctive board copy found (2 phrases, 90% of UI strings); not opened side by side.

### one-tool (7)

- HX5 (0.8): A day-before card exists ("Event tomorrow · your day-before plan"). Board's Tomorrow page (weather line, Before guests, helpers, First up, the note for guests with hol...
- HX7 (0.8): A one-line "since you were here" narration and a "N more handled since you were here" line exist. Board's three-change page (reply, vendor confirmed, price) with the o...
- HX2b (0.33): Some distinctive board copy found (2 phrases, 56%).
- HX3 (0.25): Some distinctive board copy found (1 phrases, 62% of UI strings); not opened side by side.
- HX2 (0.22): Some distinctive board copy found (2 phrases, 50%).
- HX4 (0.17): Some distinctive board copy found (2 phrases, 82% of UI strings); not opened side by side.
- NV1 (0.17): Some distinctive board copy found (2 phrases, 50%).

### money-flow (7)

- MN11 (0.9): "Find a way back under" lists the recovery engine's ways with savings; engine copy "start with what's still flexible" exists. Board's hatched overflow, running "Picked...
- MN9 (0.88): "Nice-to-haves, not in this total: $low-$high" is built. "Where prices come from", "Real prices" and "Food per head" lines were not found.
- MN10 (0.22): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.
- MN2 (0.22): Some distinctive board copy found (2 phrases, 78% of UI strings); not opened side by side.
- MN3 (0.0): Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side.
- MN6 (0.0): Some distinctive board copy found (1 phrases, 86% of UI strings); not opened side by side.
- MN8 (0.0): Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side.

### day-flow (7)

- TA3 (1.1): Rain-plan code exists; board screen not confirmed.
- TD8 (0.8): "Draft everyone's part today" opens the app's own draft of each person's moments. Board's "Hold to text Jordan and Rae" not confirmed.
- TD10 (0.67): Parking note and blank-field guard exist in lib.
- TD5 (0.57): Live Day dial exists; the Live board states are not individually confirmed.
- TD11 (0.38): Some distinctive board copy found (5 phrases, 54%).
- TD9 (0.36): Some distinctive board copy found (7 phrases, 64% of UI strings); not opened side by side.
- TD1 (0.14): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.

### venue-flow (6)

- VN6 (0.45): Some distinctive board copy found (2 phrases, 55%).
- VN4 (0.33): Some distinctive board copy found (2 phrases, 67% of UI strings); not opened side by side.
- VN3 (0.12): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.
- VN1 (0.0): Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side.
- VN2 (0.0): Some distinctive board copy found (1 phrases, 88% of UI strings); not opened side by side.
- VN5 (0.0): Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "the venue steps are waiting."; "you said you'd...

### check-flow (5)

- CK2 (0.97): A step can be given to a helper and a link sent ("Send Jordan their job", helper link opens that job). The board's "Give a step to someone" sheet with a hold to text w...
- CK1 (0.5): Some distinctive board copy found (2 phrases, 50%).
- CK5 (0.5): Some distinctive board copy found (2 phrases, 50%).
- CK4 (0.38): Some distinctive board copy found (2 phrases, 62% of UI strings); not opened side by side.
- CK6 (0.25): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.

### nav-flow (5)

- CP1 (0.67): Same as C5.
- YP3 (0.67): 'Hand off {part}' sheet exists (hold to hand off) plus 'Give this to someone' per step. Board YP3 is marked Concept C11.
- NV7 (0.45): Some distinctive board copy found (3 phrases, 50%).
- YP2 (0.4): Same as C10 (Whose parts? filter, hold to hand off). Board shows it on Your plan's key grid; code has it on the All sections index only.
- NV4 (0.2): Some distinctive board copy found (1 phrases, 80% of UI strings); not opened side by side.

### invite-flow (4)

- IV3 (0.22): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.
- IV5 (0.2): Some distinctive board copy found (1 phrases, 78% of UI strings); not opened side by side.
- IV6 (0.17): Some distinctive board copy found (2 phrases, 83% of UI strings); not opened side by side.
- IV2 (0.1): Some distinctive board copy found (1 phrases, 89% of UI strings); not opened side by side.

### send-flow (4)

- SD1 (0.72): Messages timeline: newest first with true status. The "Written for you" lead card and the audience filter (Everyone/Guests/Helpers/Vendors) not found.
- SD5 (0.29): Some distinctive board copy found (2 phrases, 71% of UI strings); not opened side by side.
- YP1 (0.11): Your plan keys: CSS re-layout of the old yp rows plus a one-word key span. Not rendered.
- SD8 (0.0): Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side.

### seat-flow (4)

- SE5 (0.44): Some distinctive board copy found (4 phrases, 56%). Newly matched at 4cd2b0f80: "a seat for each guest, not a place at a table" in hostv2/src/NeuBxB.jsx.
- SE2 (0.33): Some distinctive board copy found (1 phrases, 67% of UI strings); not opened side by side.
- SE4 (0.29): Some distinctive board copy found (1 phrases, 71% of UI strings); not opened side by side.
- SE3 (0.22): Some distinctive board copy found (2 phrases, 75% of UI strings); not opened side by side.

### social-flow (4)

- SO8 (0.9): Event hashtag: suggestions from the event's own data plus "Your own hashtag", line on the invite. Board's Pick one / Type my own / No tag layout and recap wording not ...
- SO3 (0.8): Guest photos need the host's approval and the host can stop sharing one photo (code header, GuestPhotosV2.jsx:10). Board's "Let it show" card that raises out of the st...
- SO2 (0.59): Photo consent copy matches; the pre-event throwback not found. Board says Needs building.
- SO6 (0.33): Post-event guest photos and recap on the invite exist.

### calls-flow (3)

- CL5 (0.5): Some distinctive board copy found (3 phrases, 50%).
- CL2 (0.38): Some distinctive board copy found (2 phrases, 62% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "costly to change"; "the lit one is our pick. ta...
- CL3 (0.0): Some distinctive board copy found (2 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "every call is made."; "tap any key above to ch...

### date-flow (3)

- DT4 (0.12): Some distinctive board copy found (2 phrases, 88% of UI strings); not opened side by side.
- DT1 (0.11): Some distinctive board copy found (1 phrases, 71% of UI strings); not opened side by side.
- DT5 (0.0): Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "undo comes with it - every step, reminder and ...

### risk-flow (3)

- RK2 (0.5): Some distinctive board copy found (3 phrases, 50%).
- RK1 (0.44): Some distinctive board copy found (5 phrases, 56%).
- RK4 (0.3): Some distinctive board copy found (3 phrases, 60% of UI strings); not opened side by side.

### space-flow (3)

- SS2 (0.36): Some distinctive board copy found (1 phrases, 64% of UI strings); not opened side by side.
- SS4 (0.36): Some distinctive board copy found (5 phrases, 64% of UI strings); not opened side by side.
- SS1 (0.11): Some distinctive board copy found (1 phrases, 89% of UI strings); not opened side by side. Newly matched at 4cd2b0f80: "a buffet needs a seat for each guest, not a pla...

### warmth (3)

- WM5 (0.85): Wording standard: "Here's a calmer order", "Waiting on others" are in code. partDone.js deliberately avoids "Everyone's fed" (it says the plan does not hold that), so ...
- WM3 (0.7): Calm entry exists (ring, name, date, one ask, 'Everything else can wait.'). Photo well and 'a line in your words' (WM3) not found in it.
- WM4 (0.14): Round 2 welcome: "Comes with you" list, date ask and lesson exist; board notes the lesson-to-step tie is partial. Behind ?neu=1.

### share-flow (2)

- OM2 (0.97): Co-host sheet exists; remove-as-hold not confirmed.
- CO1 (0.38): Co-host invite state copy exists.

### feel (2)

- FB3 (0.97): Screen off exists; full-bleed toned host photo not confirmed in it.
- FL1 (0.97): Haptic calls exist in the dial; the glyph-motion + haptic + sound set was not found.

### - (2)

- W (0.29): Some distinctive board copy found (2 phrases, 69% of UI strings); not opened side by side.
- Guests (0.14): Some distinctive board copy found (2 phrases, 86% of UI strings); not opened side by side.

### whatsnew-flow (2)

- SN2 (0.62): What's new surface exists; footer line and opened state not individually confirmed.
- SN1 (0.4): What's new surface exists; footer line and opened state not individually confirmed.

### cal-flow (1)

- CA4 (0.67): Add a date sheet exists (What, Day, Time, Who, Note; Cancel and Save). Uses native date and time inputs, not the board's day/time pickers; the line "Yours only — it la...

### crab-flow (1)

- CR1 (0.0): Some distinctive board copy found (1 phrases, 100% of UI strings); not opened side by side.

### ask-flow (1)

- HP1 (0.33): Some distinctive board copy found (2 phrases, 50%).

### meaning-flow (1)

- MK4 (0.5): Some distinctive board copy found (3 phrases, 50%).

### pass-flow (1)

- PS4 (0.43): Some distinctive board copy found (4 phrases, 57%).

## Reskin rows that need an owner ruling

A ruling is a design call, not mine: does a board that draws a different structure count as done when code only restyled the old one? Rows newly resolved this run that read "reskin" (listed with status):

- C10 (partly): C10 · Your plan · co-hosts
- CA4 (partly): CA4 · Add a date · yours only
- GA7 (built): GA7 · Same person?
- GI9 (partly): GI9 · Replies arrive
- Glyphs (partly): 08 · Glyphs & controls
- HX5 (partly): HX5 · Tomorrow · the night before
- HX7 (partly): HX7 · Since you were here
- MK5 (built): MK5 · ⋯ Make it yours
- NV1-IP (built): NV1 · iPad portrait (820) · dock stays, the rail beside Then
- NV2 (built): NV2 · Menu · four keys
- RC3 (built): RC3 · A total that can’t be shared
- RC4 (built): RC4 · Receipts in Your money
- S2 (built): S2 · Shopping · quiet list
- SD1 (partly): SD1 · Messages — what you’ve sent, and what came of it
- SH4 (built): SH4 · Add items
- SO3 (partly): SO3 · Let it show · one tap
- SO8 (partly): SO8 · The tag · offered, never pushed
- TD8 (partly): TD8 · Everyone’s part · the app’s draft
- TR4 (partly): TR4 · Care pairs · room status
- W6 (partly): W6 · Food · who brings what lit
- YP1-IP (built): YP1 · iPad portrait · the keypad over the open part
- YP2 (partly): YP2 · Your plan · Jordan’s parts (C10)

The prior run's reskin rows (76 in total now, listed by `rebuild_vs_reskin.value` in the JSON) still await the same ruling. Rows tied to a viewport (NV1-IP, YP1-IP) are the most likely to be a real design question because the board shows a different arrangement.

## What I could not resolve, and why

- 13 read-me or feature-map boards (AF0, CL0, F10, GI0, HR0, HX0, IV0, MN0, RK0, SD0, SO0, TD0, W0). They describe other boards, so a status for them is a roll-up. The roll-up counts are in `children_rollup`; I did not make it a status.
- 36 rows have `rebuild_vs_reskin` = unknown: no hostv2/src or src UI file could be tied to them by evidence (library-only or no code).
- S3 and S4 are marked not built because they are options not picked (S5 records the pick as S2 + S1) and no code for them exists. That is a reading of S5, not a test.

## What I did not check

- No pixel comparison of any render to its board. Two renders viewed; the rest rely on spec assertions I did not red-proof.
- Only `?neu=1` was exercised, only at the 31 viewport sizes. No phone-size render of any non-viewport row.
- The 69 non-viewport rows resolved by reading board text against code and searching. Nothing was run to exercise their behavior, so "built" there means found, not working.
- C17 and C19: the offline queue was searched for, not exercised offline. GI9: the server batching exists in `backend/app/host_alerts.py` but no push was sent and the backend was not run.
- IV3 measured the deck once on one sample event. Other event types may deal a different count.
- The 11 oddly formatted prior evidence entries were not re-verified line by line.
- Out of scope: 15 RP* photo-receipt boards found on the canvas (RP-D, RP-IP, RP1, RP2, RP2b, RP3 through RP8b) being redrawn by another agent. No RP1k board was on the canvas when read. Neither is in the 393 rows.

