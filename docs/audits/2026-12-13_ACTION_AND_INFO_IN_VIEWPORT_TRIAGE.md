# Action and information in the viewport: triage

Date: December 13, 2026. Branch `neu-triage-action` (from `origin/neu-preview`). Read-only measurement: no product code changed.

The owner's frame: "what you're going to key on is where the action lives." For every screen and viewport the tool asks six questions, each answered by a measurement in a real browser, not by looking.

| Letter | Question | Measured as |
|---|---|---|
| A | Is there a primary action at all? | The declared action (a table written from the screen's title and label) is found on the screen. |
| V | Is it in the initial viewport, no scrolling? | Bounding rect fully inside the viewport; otherwise px and viewport-heights below the fold. |
| R | Is it reachable? | At least 44x44 CSS px (including pseudo-element hit area), `elementFromPoint` at its center returns it or a descendant, not under a fixed header, nav, or bottom bar, not clipped by an overflow container. |
| M | Is the main information in the initial viewport? | Headline figure, status, or step title is fully inside, not truncated (ellipsis, line clamp, overflow hidden), not covered. |
| T | Does the action survive rotation? | `setViewportSize` mid-session with the screen open (820x1180 and 1180x820, 390x844 and 844x390), then re-measured. |
| - | Competing actions / label disagreement | More than one lit primary in the first view; declared label versus the app's own primary marker (`.cta`, `.primary`, `.is-lit`, `.neu-af-cta`, `type=submit`). |

A cell is the five letters, for example `AVRMT`. A dot means that check failed; a dash means it does not apply (read-only screen, or no rotation cell for that viewport).

## How it was run

- Tool: `hostv2/e2e/triage/actionTriage.mjs` (Playwright, Chromium, writes JSON), `probe.mjs` (in-page measurement), `declared.mjs` (the declared table), `guestFixtures.mjs`, `report.mjs` (matrix and ranking). Output: `hostv2/e2e/triage/out/` (raw run JSON, `action-triage.scored.json`, `matrix.md`). This is a measurement tool, not a gating spec.
- Build: `AUTH_BYPASS=false npm run e2e:build`, served with `vite preview` on port 9233 (I ran my own preview rather than editing `playwright.config.mjs`). Every Playwright run went through the shared `pwlock.sh`.
- Viewports: phone 390x844 and 360x780, iPad portrait 820x1180, iPad landscape 1180x820, desktop 1440x900. Touch emulation (`hasTouch`, `isMobile`) on phone and iPad.
- Layout regime recorded per cell. Phone and iPad portrait use the dock tabs. iPad landscape and desktop use the sidebar plus a master/detail Your plan, where a row docks a card whose one key is "Open <part>" and the real part page is one more press (measured separately as `-opened`).
- Seeds: the Ahead plan (Rosa's Harvest Dinner, no flights), the Cancun trip with three fares, an empty plan, an over-budget plan, a 200-guest plan, plus Watch Party plans for a late step (4 days) and a step due today (7 days), a pending-RSVP plan for "waiting," and the Wrapped plan for "all done." The Day is measured with the clock at 3:41 PM on the day; After with a past event.
- Result: 396 scored cells over 137 screen ids (parts count once as a page and once as a docked card or opened page on rail layouts). By check: A fails 21 of 376 applicable, V fails 31, R fails 34, M fails 73, T fails 98 of 227 rotation cells. M and T are inflated by instrument limits, described under "Reading the numbers."

## Reading the numbers (what I trust and what I do not)

I read screenshots for the cells below and report each as CONFIRMED (screenshot agrees with the measurement) or UNCONFIRMED (measured, screenshot not read, or the screenshot disagrees).

1. Many "declared action not on screen" results in earlier runs were errors in my declared table (a regex that missed answer rows such as "Yes, plus-ones are welcome"). I fixed the table for question-first screens and re-ran; only the final runs (f, g, h, i, j) are used here. The same risk remains for any screen where I have not read the screenshot.
2. The M check ("no main info found for first heading") fires when the screen has no heading element or my declared regex missed. Treat the 73 M failures as a to-verify list, not 73 defects. Example: `over-next-step` scored 8 for "no main info found for Bring the plan inside your budget," but the screenshot shows "Make the food call." with "Spending is $68 over your budget." in view. That is a declared-table miss, not a defect.
3. Phone rotation to 844x390 leaves 390 px of height, so any screen with a hero plus a card will push the action down. 98 T failures are dominated by this. The numbers are real for a phone held sideways, but a phone is rarely used sideways for this app; I rank rotation below first-view failures.
4. Where the 44 px rule fails on a text link (for example "Paste their email or text") that is a design choice to review, not a bug I can prove.

## Ranked: weakest screens by measured failure (worst first)

Score is the sum over viewports (absent action 6; below the fold 3 plus up to 3 for distance; covered 4; under 44 px 1; main info below the fold 3, truncated 1, covered 3, missing 2; rotation loss 2; competing primaries 1). Each row says whether I read the screenshot.

| # | Screen | Worst cell | The numbers | Status |
|---|---|---|---|---|
| 1 | `guest-invite-design-preview` (Design your invite, from the invite kit) | all 5 viewports (46) | Declared action never found; the click on "Design" timed out at 8 s at every viewport. At phone 390 the screenshot shows the design sheet half slid in from the right with "Looks right" clipped at the right edge (x about 690 of 780). | UNCONFIRMED. Could be a capture during the slide animation (harness) or a sheet that never settles. Needs a retest with a settle wait, then human eyes. |
| 2 | `flights-chosen` (Delta kept, one fare) | phone (5.2) | "I booked it - add my code" is 158 px below the fold (0.19 viewport-heights). After turning to 844x390 it is 1,291 px below. Only "Compare" is in the first view. | CONFIRMED by screenshot: the Delta card fills the screen, the booking action is below it. |
| 3 | `flights-link-typed-fare` (Read it, from a pasted link) | phone (5.3) | "Add to my fares" is 250 px below the fold (0.30). The app's own primary on this screen is "Paste the results back on Find fares," so the declared and lit actions disagree. | CONFIRMED by screenshot: only "Find a fare" and "Open this search on Kayak" are reachable in the first view; the typed-fare form is not. |
| 4 | `part-family` / `trip-part-family` (Share with family) | phone (8) | Title "Share with family," no share or copy-link control; only "Done" and "Sections." The copy says "Sign in and keep this plan first." | CONFIRMED by screenshot: a screen named for an action with no action. Likely gated on sign-in; the e2e build is not signed in, so a signed-in state is NOT CHECKED. |
| 5 | `part-pass` / `trip-part-pass` (The One-Event Pass, $39) | phone (8) | Price and pitch, no buy button; a green panel says it is free in preview. | CONFIRMED by screenshot. No action is correct today (preview). It becomes a "no action" screen the day the pass launches. |
| 6 | `part-cohosts` / `trip-part-cohosts` | phone (8) | Declared "Invite a co-host" not found; app marks no primary. | UNCONFIRMED (screenshot not read; probably the same sign-in gate as family). |
| 7 | `calendar-rail` | phone and phone-small (8, 6) | Declared "Add a date / Open the calendar" not found on phone; reachable and present at iPad and desktop. After turning, action not reachable. | UNCONFIRMED. |
| 8 | `part-calendar` | phone (5.1) | "Add a date" 57 px below the fold at 390x844 (0.07), 139 px at 360x780 (0.18), 494 px after turning. Reached at iPad portrait. | UNCONFIRMED but the offsets are small and plausible. |
| 9 | `part-vendors` (People you're hiring) | phone and iPad portrait (4) | No heading found; after turning to 844x390 the action is 52 px below the fold (phone), 117 px at iPad. | UNCONFIRMED. |
| 10 | `part-vendors-opened` | iPad landscape (7.1) | Measured "Paste their email or text" 117 px below the fold. | CONTRADICTED by screenshot: the label is inside the first view (about 530 px down). The measured rect is probably a taller hidden box; I rate this a measurement artifact. |
| 11 | `part-budget` | phone-small (3) | "Log a payment" clipped by the header chip ("Your plan, Your money") at 360x780. | UNCONFIRMED. |
| 12 | `the-day-live` | phone (3) | Main info truncated: content 430 px wide in a 390 px viewport (403 vs 360 on phone-small); hidden overflow. | UNCONFIRMED. A 40 px overflow on the day screen is worth a look. |
| 13 | `your-plan`, `trip-your-plan` | iPad landscape, desktop (4) | Main info truncated ("overflow-x hidden 74>1") and covered by the plan-name chip. | UNCONFIRMED; likely a rail title, not the real headline. |
| 14 | `search-palette` | iPad portrait/landscape (3) | Result target 536x18 px (under the 44 px minimum); not reachable after turning. | UNCONFIRMED. |
| 15 | Next-step hero on phone, rotated to 844x390 | next-step 226 px, trip-next-step 366, big-next-step 322, next-waiting 225, empty-the-day 366 | Action below the fold after turning. | CONFIRMED by screenshot (`next-step__phone__rot.jpg`): the sidebar layout appears and the hero title spills, so no answer key is in view. |

## Screens with no primary action

- `part-family`, `trip-part-family`: no share control in the unsigned-in state (confirmed).
- `part-pass`, `trip-part-pass`: no buy control; correct while the pass is free in preview (confirmed).
- `part-cohosts`, `trip-part-cohosts`: declared action not found (unconfirmed).
- `calendar-rail` at phone widths (unconfirmed).
- `after` (the "How it'll land" read-out), `guest-family-view`: no control by design (read-only). Counted as "-," not as failures. A read-only guest surface is fine, but nothing on it tells the family member what to do next; that is a copy question for the reviews.
- `guest-invite-design-preview` at every viewport: no action found, see row 1.
- The app's own markers (`AUTO`) find no primary on 58 declared screens. Most are question-first pages and answer-row screens (Next step uses answer rows, not a `.cta`), so "no AUTO primary" is a naming gap in the app's markup, not an empty screen.

## Screens with two competing primaries

- `trip-part-decisions` (phone, iPad portrait): "How do you set the budget" and "Decide the budget together first - Our pick" both lit.
- `trip-part-decisions-opened`, `part-decisions-opened` (iPad landscape, desktop): two to four lit answer rows ("Fully DIY - Our pick," "A city trip or a road trip - Our pick"). These are an answer list with a recommended pick, so the app is probably doing this on purpose; I list them because the owner asked.
- `empty-your-plan` (desktop): "Open Date & time" and "Add your address" both lit.
- `flights-link-typed-fare`: declared "Add to my fares" versus lit "Paste the results back on Find fares" (disagreement).
- Declared versus app-marked disagreements in all (23 screens) are in `out/matrix.md` under DISAGREE; the ones I trust after reading screenshots are `flights-link-typed-fare` and the Next-step hero on the late, today, and waiting seeds (declared "Football Watch Party" is my table error there).

## Guest-facing surfaces (these matter most)

All measured at five viewports, with `?rsvp=CODE`, `?helper=CODE`, `?vendor=TOKEN`, `?family=CODE`, and the invite kit preview.

| Surface | Action | Phone 390 first view | iPad portrait / landscape | Desktop | After turning |
|---|---|---|---|---|---|
| RSVP invite | "Yes, I'm in" 99x48 (phone), 209x48, 135x64, 166x64 | inside, reachable | inside, reachable | inside, reachable | phone 844x390: 225 px below the fold. iPad both ways pass. |
| Helper link | "I've got it" 234x46 | inside, reachable | inside, reachable | inside, reachable | phone 844x390: 0 px below the fold (fully gone from the view by an edge; flagged by the check). |
| Vendor brief | "All good - I'm confirmed" 310x46 | inside, reachable | inside, reachable | inside, reachable | phone 844x390: 304 px below the fold. |
| Family view | none by design | main info inside | inside | inside | passes |
| Invite preview in the host | "Design Today's cream" 342x63 | inside, reachable (after the calm entry is dismissed) | inside | inside | phone 844x390: 226 px below the fold. |
| Invite design preview | not found at any viewport | see row 1 | see row 1 | see row 1 | see row 1 |

Reading: the guest action is in the first view and at least 44 px on every guest page at every portrait size and at iPad landscape. The measured weakness is sideways phones (the guest holding the phone in landscape), where the RSVP and vendor-brief action sits 225 to 304 px below the fold. The family view gives the guest nothing to do, by design. The invite-design preview is the one guest-adjacent surface I could not measure.

First measurement of the invite preview in the host was taken under the calm entry overlay ("Open the plan"); I caught that from the screenshot, re-ran with the overlay dismissed, and only the corrected record is used.

## Layout regime per viewport

Measured from the page's content width (`measureFor`): phone and phone-small land in the Reading 760 bucket (83 cells each); iPad portrait, iPad landscape, and nearly all desktop cells land in the Content 1180 bucket (58, 86, 82); desktop shows Full once and Reading 760 three times (the guest helper, vendor brief, and family pages). So the iPad portrait layout is the 1180 content width at 820 px, which is where the dock tabs and a wide content column meet; no iPad portrait cell failed on the first view for that reason.

## What could not be verified

1. Real iPad and iPhone Safari. Everything ran in Playwright Chromium with touch emulation. Safe-area insets, the dynamic toolbar, and rubber-band scrolling are not modeled.
2. Real keyboards. "Keyboard-safe" is approximated as the action center sitting in the top half of the viewport; no software keyboard was raised.
3. Screen readers. Nothing here speaks to focus order or announcements.
4. NOT CHECKED: iPad portrait for `part-space`, `part-seating`, `part-tasks`, `part-calendar`, `part-decisions`, `part-risks`, `part-messages`, `part-split`, `part-meaning`, `part-family`, `part-cohosts`, `part-ask`, `part-help`, `part-settings`, `part-pass` and the matching `trip-part-*` pages (risks through pass). The harness timed out clicking the Your plan tab after the first few parts at that viewport (the tab was already selected). The iPad landscape and desktop docked cards and opened pages for these parts are measured.
5. NOT CHECKED: all ten flights stages at iPad landscape and desktop. The harness waited for `[data-neu-flights]` to be visible and it was not, three runs in a row. The trip Bookings screenshot at desktop shows the Compare screen rendering with "Use this one" buttons in view, so I believe this is my selector, not the app. Flights are measured at phone, phone-small, and iPad portrait.
6. NOT CHECKED: `guest-invite-design-preview` (see row 1), and any signed-in state for Share with family and Co-hosts.
7. The "waiting on others" Next-step state exists only as a desktop tile (`[data-dn-tile="waiting"]`); on phone the seed renders as an ordinary Next-step hero, so there is no phone "waiting" state to measure.
8. The shared Playwright lock drops locks older than 25 minutes, so a few of my long runs overlapped other agents' runs. Timing-sensitive cells (settle waits) may have been measured under CPU load; the extra wait when fewer than four controls had rendered (`slowFill`) is the guard.
9. Coverage is not complete and the owner's bar this go-round is 8 of 10; the gaps above are listed rather than chased.

## Proposed order for the 10+ independent reviews

Tags: (a) code check a script or spec can settle, (b) owner call on intent or copy, (c) real players on real devices.

1. Guest RSVP, helper link, vendor brief on a real iPhone in portrait, then held sideways. (c) First, because a guest is a stranger who will not forgive a missing button. The measured risk is sideways only (225 to 304 px below the fold).
2. Flights "Getting here" chosen and typed-fare screens on phone. (a) A spec asserting the primary is in the first view at 390x844 and 360x780, red-proofed by restoring the 158 px and 250 px offsets. Then (c) a player booking a fare.
3. Next-step hero on a phone, including late, due today, and all done. (c) The hero is the first thing every host sees; the measured items are rotation only, so this is a confirmation pass, not a rescue.
4. Share with family and Co-hosts, signed in versus signed out. (b) The owner decides whether an unsigned host should see an empty screen or a sign-in action. (a) Then a spec that asserts the control exists when signed in.
5. The One-Event Pass. (b) Owner decides the launch state; today it has no action by design, and the check should be re-run the day the pass ships.
6. Invite design preview (the sheet that never settled for the click). (a) First fix the harness or the slide animation, then (c) a player on iPad.
7. Calendar (`part-calendar`, `calendar-rail`) at phone. (a) 57 px and 139 px offsets are small; one layout change likely clears both. Then (c).
8. The Day live and the 40 px overflow at 390. (a) A spec on `scrollWidth <= innerWidth`. Then (c) on the day itself.
9. Your plan rail title on iPad landscape and desktop ("overflow-x hidden 74>1"). (a) Check whether the covered main info is the real headline or a chip.
10. Decisions screens with several "Our pick" answers. (b) Owner decides whether a recommended pick counts as a second primary.
11. Search palette result row height (18 px target at iPad). (a) A 44 px minimum spec; (c) a player using touch.
12. Real-device pass on iPad in both rotations for the parts not measured at iPad portrait. (c) After (a) fixes the harness.

## Artifacts

- Screenshots read for this report: `hostv2/review-artifacts/action-triage/` (`flights-chosen__phone.jpg`, `flights-link-typed-fare__phone.jpg`, `part-family__phone.jpg`, `next-step__phone__rot.jpg`, `guest-invite-design-preview__phone.jpg`, `part-vendors-opened__ipad-landscape.jpg`).
- Raw results: `hostv2/e2e/triage/out/run-f.json` through `run-j.json`; merged and scored: `action-triage.scored.json`; matrix and lists: `matrix.md`.
- Re-run: `node hostv2/e2e/triage/report.mjs out/run-f.json out/run-g.json out/run-h.json out/run-i.json out/run-j.json` for the matrix. The measuring script is `hostv2/e2e/triage/actionTriage.mjs` (env `TRI_BASE`, `TRI_VP`, `TRI_OUT`, `TRI_SHOTS`, `TRI_ONLY`, `TRI_SCREENS`).

## Matrix (screen by viewport)

Columns: phone 390x844, phone-small 360x780, iPad portrait, iPad landscape, desktop. "not reached" means NOT CHECKED (items 4 and 5 above) or, for a part page on a rail layout, that the screen is measured as a docked card plus an "-opened" page instead.

| Screen | phone | phone-small | ipad-portrait | ipad-landscape | desktop |
|---|---|---|---|---|---|
| `calm-entry` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `next-step` | `AVRM.` | `AVRM-` | `AVRM.` | `AVR.T` | `AVR.-` |
| `your-plan` | `AVRMT` | `AVRM-` | `AVRM.` | `AVR.T` | `AVR.-` |
| `the-day` | `AVRMT` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `after` | `---MT` | `---M-` | `---MT` | `---MT` | `---M-` |
| `search-palette` | `AVRM.` | `AVRM-` | `AV.M.` | `AV.M.` | `AV.M-` |
| `settings-you` | `AVRMT` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `calendar-rail` | `...M.` | `...M-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `part-datetime` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `part-venue` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `part-guests` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `part-food` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `part-budget` | `AVRM.` | `A..M-` | `AVRM.` | not reached | not reached |
| `part-vendors` | `AVR..` | `AVR.-` | `AVR..` | not reached | not reached |
| `part-space` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `part-seating` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `part-tasks` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-calendar` | `A..M.` | `A..M-` | not reached | not reached | not reached |
| `part-decisions` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-risks` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `part-messages` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-split` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `part-meaning` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `part-family` | `...M.` | `...M-` | not reached | not reached | not reached |
| `part-cohosts` | `...M.` | `...M-` | not reached | not reached | not reached |
| `part-ask` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-help` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-settings` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `part-pass` | `...M.` | `...M-` | not reached | not reached | not reached |
| `trip-next-step` | `AVRM.` | `AVRM-` | `AVRM.` | `A...T` | `AVR.-` |
| `trip-your-plan` | `AVRMT` | `AVRM-` | `AVRM.` | `AVR.T` | `AVR.-` |
| `trip-the-day` | `AVRMT` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `trip-after` | `---MT` | `---M-` | `---MT` | `---MT` | `---M-` |
| `trip-part-datetime` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-venue` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-guests` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-food` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-budget` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-vendors` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-days` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-tasks` | `AVRMT` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-calendar` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `trip-part-decisions` | `AVRMT` | `AVRM-` | `AVRM.` | not reached | not reached |
| `trip-part-risks` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-messages` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-split` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-meaning` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-family` | `...M.` | `...M-` | not reached | not reached | not reached |
| `trip-part-cohosts` | `...M.` | `...M-` | not reached | not reached | not reached |
| `trip-part-ask` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-help` | `AVRM.` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-settings` | `AVRMT` | `AVRM-` | not reached | not reached | not reached |
| `trip-part-pass` | `...M.` | `...M-` | not reached | not reached | not reached |
| `flights-empty-no-airport` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-find-no-service` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-find-with-service` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-results` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-none` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-unreachable` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-compare` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-chosen` | `A..M.` | `A..M-` | `AVRMT` | not reached | not reached |
| `flights-booked` | `AVRM.` | `AVRM-` | `AVRMT` | not reached | not reached |
| `flights-link-typed-fare` | `A..M.` | `AVR.-` | `AVRM.` | not reached | not reached |
| `empty-calm-or-question` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `empty-your-plan` | `AVRMT` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `empty-the-day` | `AVRM.` | `AVRM-` | `AVRM.` | `A...T` | `AVR.-` |
| `empty-after` | `---MT` | `---M-` | `---MT` | `---MT` | `---M-` |
| `over-next-step` | `AVR..` | `AVR.-` | `AVR..` | `AVR..` | `AVR.-` |
| `over-money` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `big-next-step` | `AVRM.` | `AVRM-` | `AVRM.` | `AVR.T` | `AVR.-` |
| `big-guests` | `AVRMT` | `AVRM-` | `AVRMT` | `...M.` | `...M-` |
| `next-late` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `next-today` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `next-waiting` | `AVRM.` | `AVRM-` | `AVRM.` | `AVR.T` | `AVR.-` |
| `next-all-done` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `the-day-live` | `AVR..` | `AVR.-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `after-count` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `guest-rsvp-invite` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `guest-helper-link` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `guest-vendor-brief` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `guest-family-view` | `---MT` | `---M-` | `---MT` | `---MT` | `---M-` |
| `guest-invite-preview-host` | `AVRM.` | `AVRM-` | `AVRMT` | `AVRMT` | `AVRM-` |
| `guest-invite-design-preview` | `.....` | `....-` | `.....` | `.....` | `....-` |
| `part-datetime (docked card)` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-datetime-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-venue (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-venue-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-guests (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-guests-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-food (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-food-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-budget (docked card)` | not reached | not reached | not reached | `AVRM.` | `AVRM-` |
| `part-budget-opened` | not reached | not reached | not reached | `AVR.T` | `AVRM-` |
| `part-vendors (docked card)` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-vendors-opened` | not reached | not reached | not reached | `A....` | `A...-` |
| `part-space (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-space-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-seating (docked card)` | not reached | not reached | not reached | `AVRM.` | `AVRM-` |
| `part-seating-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-tasks (docked card)` | not reached | not reached | not reached | `AVRM.` | `AVRM-` |
| `part-tasks-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-calendar (docked card)` | not reached | not reached | not reached | `AVRM.` | `AVRM-` |
| `part-calendar-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-decisions (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-decisions-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-risks (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-risks-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-messages (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-messages-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `part-split (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `part-split-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-datetime (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-datetime-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-venue (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-venue-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-guests (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-guests-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-food (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-food-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-budget (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-budget-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-vendors (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-vendors-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-days (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-days-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-tasks (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-tasks-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-calendar (docked card)` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-calendar-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-decisions (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-decisions-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-risks (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-risks-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-messages (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-messages-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |
| `trip-part-split (docked card)` | not reached | not reached | not reached | `AVR..` | `AVR.-` |
| `trip-part-split-opened` | not reached | not reached | not reached | `AVRMT` | `AVRM-` |

