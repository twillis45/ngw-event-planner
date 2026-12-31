# Field-jump sweep

Owner ask (12/13/2026): "sweep app to make sure the buttons and links go to where the field or input is with halo ring", then three additions: the hero and every CTA must go to the CORRECT destination; iPad belongs in the matrix; iPad rotation.

**Reading taken.** Every button, link or CTA in the host app (`hostv2`, `?neu=1`) whose job is "go fill in or fix this" must, when pressed: (1) land on the right screen or sheet, (2) bring the target into view and not under a fixed bar, (3) move keyboard focus to it, (4) show the app's halo (the 2px `--neu-c-accent` ring `neu-fields.css` draws), including after a mouse or tap, where `:focus-visible` is false for programmatic focus. Non-input targets get the same ring token. No new ring color, no new tier.

**Where the checks live.** Inventory: `hostv2/test/fieldJumpInventory.test.mjs` (writes the block below; fails if this doc is stale). Spec: `hostv2/e2e/everyCtaLandsOnItsFieldWithTheHalo.spec.mjs` with `hostv2/e2e/focusLandingKit.mjs`. Title length: `hostv2/test/everyHeroTitleIsShort.test.mjs`.

## Results (every line names the check that produced it)

### 1. Inventory by kind (script: `hostv2/test/fieldJumpInventory.test.mjs`, 3 tests, drift-guarded)

| Kind | Count |
|---|---|
| Route literals naming a `focusField` in source (hostv2/src plus src) | 172 (59 distinct) |
| Step-vocabulary CTAs (`STEP_TARGETS`: Next-step hero button, checklist rows, Up next, Then in order) | 54 |
| Essentials raised on a bare plan | 4 |
| Help-sheet foundations ("Feeling stuck?": date, location, guest count, budget) | 4 |
| Of the route literals: legacy `src/App.js` (not the host app) / event-switch / in-sheet anchors | classified in section D |

Every non-legacy route resolves through the real `resolveRoute` (test 1). One does not: `crab-headcount` ("Set crab headcount", `src/lib/crabPlan.js:189`) is an in-sheet anchor, not a routed field; its handler now lands with the shared helper.

### 2. What failed BEFORE the fix (spec run against the unmodified bundle, 4 passed / 42 failed, 1 of 1 runs)

Measured on the baseline `dist` with the new spec, `--project=desktop`:
- **32 of 32 field-jump cells failed** (4 Help CTAs x 4 viewports x dark and light). Same cause everywhere: the landing is the page container or a rail row, never the field, and no halo is drawn (`focused:false`, `halo:null`, `focusVisible:false`). Examples measured: "Set the guest count" at 1440 left focus on the rail row "Feeling stuck?"; at 390 on `button.yp-row`; "Set the date", "Add the location" and "Set a budget" left focus on `div[Date & time].gk.gk-v2`, `div[Venue].gk.gk-v2`, `div[Your money].gk.gk-v2`.
- **4 of 4 hero cells failed**: Cancun hero headline 310 characters (limit 100), a refund-rule paragraph, over the button "Open the airports".
- **2 of 2 rotation-of-a-landed-field cells failed** before rotating (focus on `button.yp-row` / the rail row, no halo).
- Not defects, spec faults found and fixed without weakening a check: the phone and iPad-portrait tile cells timed out because the tab bar is hidden under a part page (each tile now starts from a fresh load); the tile-count rotation check compared two layouts that legitimately differ (now compares reachability, section 6).
- Passed on baseline: "Mark done" marks only the flights step (2 of 2), tiles open the screen they name at 1440 and 1180.

### 3. The shared fix (one helper, one CSS rule, one table)

- `hostv2/src/focusLanding.js`: `landOn(el)` scrolls the element to the middle, focuses with `preventScroll`, and sets `data-landed` (cleared on blur); `focusLanding(selectors)` polls for the first visible match and re-asserts once if a dialog or page container stole focus.
- `hostv2/src/landingTargets.js`: resolver result to ordered selectors (date, venue, guests entry, budget, album, hashtag, space notes). A landing with no entry means the screen itself is the target.
- `routeSheet` now wraps its original body (`routeSheetRun`) and calls `focusLanding` on success, so every route in the app gets it. The three one-off focus snippets (stage plan/after, place note, guests entry) and the crab anchor now call `landOn`.
- `hostv2/src/neu-fields.css`: non-input landed targets get the same 2px `--neu-c-accent` ring; `[data-landed]` carries a `scroll-margin` that keeps it clear of the fixed header and bottom bar. No new color, no new tier.
- Hero: `heroRecord` (src/lib/heroAsk.js) now takes the first sentence of a step and `shortLead` cuts it to a title (90 characters, 140 only when a quoted example must close), dropping the leading verb only before a noun phrase ("Book the flights" becomes "The flights", "Book with the airline" keeps "Book"). New step target `flights` ("Open the flights", the Getting here sheet) used by the four Couples Trip flight steps; `airports` stays for steps about the airports themselves.

### 4. Hero and CTA destination correctness (Cancun Couples Trip)

Reproduced first: hero headline "With the airline directly if you can. For a ticket bought at least seven days before departure ..." (310 characters), sub-line "Catch up on this step.", button "Open the airports", "Mark done".
- Cause (verified in code, not inherited): the step `t_flights_refund` (and `t_flights_home`, `t_flights_abroad`, `t_flights_help`) in `src/lib/playbooks/data/couplesTrip.js` carries a source-cited paragraph as its label with `target:'airports'`. `heroRecord` stripped "Book" and printed the rest whole; `STEP_TARGETS.airports` opens the Getting here sheet. Note: the coordinator's pointer to `src/lib/couplesTrip.js:335` is not where the label lives in this tree; the data file above is.
- Which side was wrong: both. The headline was a paragraph (shape fault in the shared title path), and the button named the airports for a step whose work is booking the flights (target fault in four steps).
- Scale: 937 playbook tasks, **563 labels over 90 characters** (the step paragraph the hero used to print). After the shared fix **0** hero headlines exceed 90 characters (140 for steps with a quoted example); guard: `hostv2/test/everyHeroTitleIsShort.test.mjs` (3 tests, fails for any step over the limit and for the Cancun step by name). Per-playbook table: section F.
- Not hand-edited: no label was rewritten. What is left: the long label is still the row title in "Then, in order" and in the checklist (those lists print the whole paragraph); the hero's sub-line "Expect to swap a few templates for faster substitutes." is unrelated to its step. Both are owner items, not fixed here.
- Spec (4 viewports): headline at most 100 characters and one sentence, starts with the step's verb phrase, button matches flight/airport/getting here, click opens "Getting here", no horizontal overflow. "Mark done" marks only the shown step (2 viewports).

Report of the three kinds the coordinator asked for:
1. **CTAs whose destination was wrong**: the four Help foundations landed on a container with no focus or halo (32 cells); the Cancun flights steps pointed at the airports list instead of the flights sheet (4 steps). `crab-headcount` had a one-off handler with no guaranteed halo.
2. **CTAs whose title and button disagreed**: the Cancun hero (4 playbook steps, all in `couplesTrip.js`). Other playbooks (elopement, group trip, team retreat) still use `airports` for steps that may be about flights; not audited step by step.
3. **CTAs with no destination at all (owner items)**: 124 checklist rows have no button (`everyChecklistRowHasADestination` ceiling 119; it already read 124 before any change here, so it is a pre-existing red); the many resolver landings whose target is "the screen itself" (section A to D, "no entry"); five plan parts with no door at iPad landscape width (section 6).

### 5. After the fix (final spec run, `--project=desktop`, workers 3, retries 0: 50 passed, 0 failed, 8.1 minutes)

- All 32 field-jump cells pass, dark and light, at 1440 mouse, 390 touch, 820x1180 and 1180x820 touch (halo 2px on the accent token, focus on the field, tap targets at least 44px). Hero (4), Mark done (2), tiles (4), rotation of a landed field (2), hero rotation (2) and plan-part reachability across rotation (2) pass.
- Two of the 50 are OWNER ITEM tests declared `test.fail()`: they stay green while the problem is true and turn red the day it is fixed (light-theme halo contrast; plan-part reachability at 1180x820).
- Light theme: the halo is the accent blue by the owner's 12/13 decision and measures **2.16:1** (date key on `230,233,237`) and **2.02:1** (inputs on `223,226,231`) against the light wells, below 3:1. Dark passes 3:1. No new ring color was introduced, so this is an owner decision.

### 6. iPad matrix and rotation

Layout regime per size (measured with `[data-shell-tab]` and `[data-shell-place]`): 390x844 and 820x1180 use the bottom tab bar, no side rail; 1180x820 (and 1440x900) use the side rail (Next step, Your plan, The Day, After, Feeling stuck?, Settings). So an iPad in landscape gets the desktop regime even with touch.
- Where behavior differs: the plan screen shows 22 plan-part tiles at 820x1180 and 15 at 1180x820. The 7 missing at landscape are `help` and `settings` (present as rail rows) and **five with no door at all: Make it yours, Share with family, Co-hosts, Ask No Guesswork, The One-Event Pass** (visible-label search of buttons, links and rail rows found none). Owner item; the OWNER ITEM test holds it.
- Rotation (spec, P to L to P and L to P to L, touch): the focused guest-count field stays `activeElement`, keeps its 2px accent halo, keeps typed "42", keeps its page, with no horizontal overflow, after each rotation (2 of 2 cells). A CTA tapped right after rotating still lands with the halo (2 of 2). The Next-step hero keeps its headline, its CTA stays at least 44px tall, no overflow, and the CTA tapped right after rotating opens Getting here (2 of 2).
- Components keyed to a breakpoint: grep found no `key={bp...}` remounts; 13 `bp ===` branches plus `matchMedia('(min-width: 1024px)')` (`splitWide`) and `(min-width: 1100px) and (orientation: landscape)`. The only state lost across the regime change that the spec measured is the tile grid's contents (above); typed text, focus and the open part page were not lost.
- vh/dvh: `neu-vp-shell.css:22` (`height:100dvh`), `neu-am.css` (`100dvh` minus stage padding), `neu-vp-day.css:56` (`max-height:calc(100dvh ...)`), `neu-hiring-card.css:107` (`max-height:80vh`), `neu-receipt.css:25` (`70vh`), `styles.css:207` (`.stagewrap{height:100dvh}` at max-width 1279 or max-height 699, which includes 1180x820), `styles.css:8135` and `:8681` (`88vh`, scroll). Reachability was measured only for the landed fields at 820 high (all in view and uncovered); each vh container was not individually tested for clipping.
- Not run / not covered: an open sheet or popover surviving rotation and a scrolled page staying put were not tested (only a part page with a landed field, and the hero and plan screens).

### 7. A stall that was the test's own, recorded so nobody chases it twice

Early versions of the plan-parts rotation test timed out (4 minutes, then 2) at a resize call. It looked like an app hang on rotating the plan screen. It was not: the test read the side rail with `locator.innerText()`, and a locator waits for an element that portrait never has until the test times out. Probes that rotated the same plan screen with a renderer heartbeat (five sequences, 8 rotations) never stalled and the renderer answered every time. The read is now `page.evaluate`. The earlier guess (a resize to the size the page already had) was wrong and is not claimed.

### 8. Red-proofs (one fault per check, the spec watched failing, then the fault removed)

Faults are injected into the page by `CTA_FAULT` in the spec (not edited into source, so nothing to restore), applied to the field-jump cells at 1440 mouse and 390 touch, dark.
| Fault | Check that must catch it | Result |
|---|---|---|
| `halo`: every outline and focus shadow removed | halo drawn, 2px, accent token | 8 of 8 cells failed ("no halo drawn") |
| `anchor`: the target loses its hook, as a `focusField` pointing at nothing | element exists, is focused | 8 of 8 cells failed |
| `cover`: a fixed bar over 25 to 65 percent of the screen, as a header that grew | not covered (`elementFromPoint`) | 8 of 8 failed; 4 report "covered by body" |
| `remount`: a resize replaces the inputs, as a breakpoint-keyed component does | focus, halo and typed text survive rotation | 2 of 2 rotation cells failed ("keyboard focus is on body, not the landing", no halo) |
An earlier version of the `halo` and `cover` faults used a style element and passed (8 of 8 green) because the page's style CSP blocks it; the faults now use a constructed stylesheet, and that false green is why the table is trusted only after the cells turned red.

### 9. Suites against the baselines

| Suite | Result | Baseline |
|---|---|---|
| hostv2 `npx vitest run` | 38 failed files, 43 failed tests, 1349 passed (my 2 new files pass) | 38 / 43, same: unchanged |
| jest `route|checklist|wcgw|sendingDoors` (+ heroAsk, aLateStep, stepTarget, couplesTrip) | 27 suites passed, 1 failed (`everyChecklistRowHasADestination` 124 vs ceiling 119) | the same 124 with my `couplesTrip.js` and `stepTarget.js` changes reverted: pre-existing |
| Playwright neighbors, desktop project: a11yFix2Focus, a11yFix2Ring, aKitSheetHoldsTheFocus, aPartsMoreSheetHoldsTheFocus, aDisclosureKeepsItsFocus, neuFeelingStuck, neuOpensAndAnswer | 29 passed | the known GA10 failures (neuOpensAndAnswer desktop+mobile) did not appear in the desktop run; mobile not run |
| Not run: noSmallCapitalsOnTheBoard, typeParity, moneyHasOneOwner, theStoreHeaderAndTheCart | | listed as pre-existing; unchanged by this work, not re-run |

### 10. What could NOT be verified

- Real iOS Safari, a real iPad, real keyboards and screen readers: none were used. The "keyboard-safe area" is a 62 percent-of-viewport approximation on touch, not a measured on-screen keyboard.
- WebKit: NOT RUN in any useful sense. Installed Playwright is 1.65.2 and expects `webkit-2388`; only `webkit-2311` is installed. Launching it by `executablePath` works (reports 27.2) but all 10 iPad cells timed out at 90 s with no assertion reached, so no WebKit result is claimed, for or against. Neither Chromium nor that WebKit is a real iPad. `CTA_BROWSER=webkit CTA_WEBKIT_EXE=<path to pw_run.sh>` is wired for when a matching build is installed.
- Hero states other than the Cancun "late" state (due today, waiting on others, all done), the "Then, in order" rows, "Today's session" and "Waiting on others" tiles, calendar rail rows, "Open the plan", nudges and checklist rows were NOT driven in a browser; the inventory covers their routes and the title-length test covers every step's headline, but their landings were not asserted per CTA.
- The two playbook-label paragraphs still shown whole in lists (section 4) and the 124 buttonless checklist rows are owner items.

## Generated inventory

<!-- BEGIN GENERATED INVENTORY -->
Counts (by script): **178** route literals naming a focusField (62 distinct), **58** step-vocabulary CTAs, **4** essentials on a bare plan, **4** Help-sheet foundations.

### A. Help sheet foundations ("Feeling stuck?")
| CTA | Lives in | Route | Lands (resolveRoute) | Expected landing element |
|---|---|---|---|---|
| Set the date | HostShellV2.jsx help sheet | `{"tab":"Event Details","focusField":"event-date"}` | date | `[data-dt-key]` or `[data-dt-row]` |
| Add the location | HostShellV2.jsx help sheet | `{"tab":"Event Details","focusField":"event-venue"}` | venue | `input[data-venue-field]` or `[data-vn-key]` |
| Set the guest count | HostShellV2.jsx help sheet | `{"tab":"Guests","focusField":"guests-entry"}` | guests:entry | `input[aria-label="Number of guests"]` or `#guests-entry-anchor input` or `#guests-counting-anchor input` |
| Set a budget | HostShellV2.jsx help sheet | `{"tab":"Budget","focusField":"budget"}` | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |

### B. Step vocabulary (Next step hero, checklist rows, Up next, Then in order): src/lib/stepTarget.js
| Target key | CTA label | Route | Lands (resolveRoute) | Expected landing element |
|---|---|---|---|---|
| day | See the day plan | `{"tab":"Event Day Schedule"}` | stage:day | the screen itself (no single field) |
| build-day | Build the day | `{"tab":"Event Day Schedule"}` | stage:day | the screen itself (no single field) |
| open-day | Open the day | `{"tab":"Event Day Schedule"}` | stage:day | the screen itself (no single field) |
| guests | Open guests | `{"tab":"Guests","focusField":"guests-entry"}` | guests:entry | `input[aria-label="Number of guests"]` or `#guests-entry-anchor input` or `#guests-counting-anchor input` |
| guest-list | Open your guest list | `{"tab":"Guests"}` | guests | the screen itself (no single field) |
| spread | Plan the menu | `{"tab":"Planning","focusField":"food-plan"}` | food | the screen itself (no single field) |
| list | Open the list | `{"tab":"Planning","focusField":"food-plan"}` | food | the screen itself (no single field) |
| bringing | Name who’s bringing what | `{"tab":"Planning","focusField":"bringing"}` | bringing | the screen itself (no single field) |
| bringing-drinks | Name who’s bringing what | `{"tab":"Planning","focusField":"bringing","group":"Drinks"}` | bringing | `[data-food-section="bringing"] [data-bringer-group="Drinks"]` |
| diet | Open the allergy counts | `{"tab":"Planning","focusField":"fp-diet"}` | food:diet | the screen itself (no single field) |
| allergy | Open the allergies | `{"tab":"Planning","focusField":"fp-allergy"}` | food:diet | the screen itself (no single field) |
| vendors | Open hiring | `{"tab":"Vendors","focusField":"vendor-add"}` | vendors | `[data-hr-role].is-lit [data-hr-hire]` or `[data-hr-role]:not(.is-booked):not(.is-diy) [data-hr-hire]` |
| vendor-docs | Open the paperwork | `{"tab":"Vendors","focusField":"vendor-add","vendorSection":"documents"}` | vendors | `[data-hr-role].is-lit [data-hr-hire]` or `[data-hr-role]:not(.is-booked):not(.is-diy) [data-hr-hire]` |
| vendor-deliveries | Check the delivery times | `{"tab":"Vendors","focusField":"vendor-add"}` | vendors | `[data-hr-role].is-lit [data-hr-hire]` or `[data-hr-role]:not(.is-booked):not(.is-diy) [data-hr-hire]` |
| vendors-tab | Open your vendors | `{"tab":"Vendors"}` | vendors | the screen itself (no single field) |
| parking | Open the parking note | `{"focusField":"parking-notes"}` | about-place:parking | `[data-place-note-edit] input` |
| rides | Open rides | `{"focusField":"ground"}` | ground | the screen itself (no single field) |
| stay | Open the stay | `{"focusField":"lodging"}` | lodging | the screen itself (no single field) |
| cvb | Find the visitors bureau | external link | new tab | n/a (opens a page) |
| arrivals | Open arrivals | `{"focusField":"air"}` | air | the screen itself (no single field) |
| airports | Open the airports | `{"focusField":"air"}` | air | the screen itself (no single field) |
| flights | Open the flights | `{"focusField":"air"}` | air | the screen itself (no single field) |
| travel | Open travel & stays | `{"tab":"Travel"}` | lodging | the screen itself (no single field) |
| where-staying | Open where everyone stays | `{"tab":"Travel"}` | lodging | the screen itself (no single field) |
| your-days | Open Your days | `{"focusField":"your-days"}` | days | the screen itself (no single field) |
| dinner | Open the dinner | `{"focusField":"dinner"}` | celebration | the screen itself (no single field) |
| venue | Open Venue | `{"tab":"Event Details","focusField":"event-venue"}` | venue | `input[data-venue-field]` or `[data-vn-key]` |
| details | Open the details | `{"tab":"Event Details"}` | venue | `input[data-venue-field]` or `[data-vn-key]` |
| invite | Open the invite | `{"focusField":"guests-invites"}` | guests:invites | the screen itself (no single field) |
| share-invite | Open share & invite | `{"focusField":"guests-invites"}` | guests:invites | the screen itself (no single field) |
| updates | Open updates to everyone | `{"tab":"Guests","focusField":"guests-updates"}` | guests:updates | the screen itself (no single field) |
| money | Open your money | `{"tab":"Budget","focusField":"hsp-budget"}` | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| sponsors | Open your sponsors | `{"focusField":"budget-sponsors"}` | budget:sponsors | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| sponsor-ask | Draft the sponsor ask | `{"focusField":"draft-sponsor-ask"}` | draft:sponsor-ask | the screen itself (no single field) |
| cost-split | Split the costs | `{"focusField":"cost-split"}` | split | the screen itself (no single field) |
| assign | Open Helpers | `{"focusField":"helpers"}` | helpers | the screen itself (no single field) |
| space | Open the space list | `{"tab":"Event Details","focusField":"space"}` | space | the screen itself (no single field) |
| place-notes | Open the place notes | `{"tab":"Event Details","focusField":"space"}` | space | the screen itself (no single field) |
| place-rules | Open the place rules | `{"focusField":"house-rules"}` | about-place:rules | `[data-place-note-edit] input` |
| borrowed | Open the borrowed list | `{"focusField":"space-borrowed"}` | space:borrowed | the screen itself (no single field) |
| weather | Plan for weather | `{"tab":"Event Details","focusField":"rain-plan"}` | rain | `[data-rain-options] button` |
| nudge | Open the nudge | `{"tab":"Guests","focusField":"rsvp-nudge"}` | guests:nudge | the screen itself (no single field) |
| chase | Open guests | `{"tab":"Guests","focusField":"guests-entry"}` | guests:entry | `input[aria-label="Number of guests"]` or `#guests-entry-anchor input` or `#guests-counting-anchor input` |
| crab | Open the crab plan | `{"focusField":"crab-plan"}` | crabs | the screen itself (no single field) |
| gifts | Log gifts and cash | `{"focusField":"after-gifts"}` | stage:after:gifts | the screen itself (no single field) |
| album | Add the album link | `{"focusField":"after-album"}` | stage:after:album @Photo album link | `[aria-label="Photo album link"]` |
| hashtag | Pick the hashtag | `{"focusField":"meaning-hashtag"}` | meaning:hashtag | `[data-event-hashtag] input` |
| date-options | Ask on the invite | `{"focusField":"date-options"}` | date:options | `[data-dt-row]` |
| set-date | Set the date | `{"tab":"Event Details","focusField":"event-date"}` | date | `[data-dt-key]` or `[data-dt-row]` |
| trip-details | Draft the trip details | `{"focusField":"draft-trip-details"}` | draft:trip-details | the screen itself (no single field) |
| rooms | Plan who sleeps where | `{"focusField":"lodging-rooms"}` | lodging:rooms | the screen itself (no single field) |
| reconfirm | Reconfirm each booking | `{"focusField":"reconfirm-sweep"}` | sweep:bookings | the screen itself (no single field) |
| rain | Plan for weather | `{"focusField":"rain-plan"}` | rain | `[data-rain-options] button` |
| seating | Open seating | `{"tab":"Seating"}` | seating | the screen itself (no single field) |
| timeline | Open your checklist | `{"tab":"Timeline"}` | tasks | the screen itself (no single field) |
| schedule | Open The Day | `{"tab":"Event Day Schedule"}` | stage:day | the screen itself (no single field) |
| budget-tab | Open your money | `{"tab":"Budget"}` | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| food | Open the food plan | `{"tab":"Planning","focusField":"food"}` | food | the screen itself (no single field) |

### C. Essentials raised on a bare plan: src/lib/phaseProgress.js
| Essential | Label | Route | Lands (resolveRoute) | Expected landing element |
|---|---|---|---|---|
| datetime |  | `{"tab":"Event Details","focusField":"event-date"}` | date | `[data-dt-key]` or `[data-dt-row]` |
| location |  | `{"tab":"Event Details","focusField":"event-venue"}` | venue | `input[data-venue-field]` or `[data-vn-key]` |
| headcount |  | `{"tab":"Guests","focusField":"guests-entry"}` | guests:entry | `input[aria-label="Number of guests"]` or `#guests-entry-anchor input` or `#guests-counting-anchor input` |
| budget |  | `{"tab":"Budget"}` | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |

### D. Every route literal in source (distinct focusField, with first site and count)
| focusField | Sites | First site | Label there | Lands (resolveRoute) | Expected landing element |
|---|---|---|---|---|---|
| `food-plan` | 24 | src/App.js:27891 | Open the food plan | legacy app (src/App.js), not the host app | the screen itself (no single field) |
| `guests-entry` | 16 | hostv2/src/HostShellV2.jsx:7072 | Set the guest count | guests:entry | `input[aria-label="Number of guests"]` or `#guests-entry-anchor input` or `#guests-counting-anchor input` |
| `ros-now` | 16 | src/App.js:9660 | See the day plan | stage:day | the screen itself (no single field) |
| `event-venue` | 11 | hostv2/src/HostShellV2.jsx:7071 | Add the location | venue | `input[data-venue-field]` or `[data-vn-key]` |
| `rain-plan` | 7 | src/App.js:9658 | Add rain backup | rain | `[data-rain-options] button` |
| `vendor-list` | 6 | src/lib/eventContextNudges.js:61 | Open vendors | vendors | the screen itself (no single field) |
| `event-date` | 5 | hostv2/src/HostShellV2.jsx:7069 | Set the date | date | `[data-dt-key]` or `[data-dt-row]` |
| `hsp-budget` | 5 | src/App.js:23482 | Budget | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| `parking-notes` | 5 | src/App.js:9659 | Add parking details | about-place:parking | `[data-place-note-edit] input` |
| `vendor-add` | 5 | src/CommandCenter.jsx:2216 |  | vendors | `[data-hr-role].is-lit [data-hr-hire]` or `[data-hr-role]:not(.is-booked):not(.is-diy) [data-hr-hire]` |
| `crab-plan` | 4 | src/lib/budgetRecovery.js:209 | Open the crab plan | crabs | the screen itself (no single field) |
| `host-decisions` | 4 | src/CommandCenter.jsx:4044 |  | decisions | the screen itself (no single field) |
| `lodging` | 4 | src/CommandCenter.jsx:1742 | Sort lodging | lodging | the screen itself (no single field) |
| `rsvp-nudge` | 4 | src/lib/planCalendar.js:246 | Open the nudge | guests:nudge | the screen itself (no single field) |
| `air` | 3 | src/lib/stepTarget.js:91 | Open arrivals | air | the screen itself (no single field) |
| `helpers` | 3 | src/lib/stepTarget.js:110 | Open Helpers | helpers | the screen itself (no single field) |
| `air-board` | 2 | src/lib/surfaceRegistry.js:864 |  | air | the screen itself (no single field) |
| `costshare` | 2 | src/lib/surfaceRegistry.js:1068 |  | costshare | the screen itself (no single field) |
| `guests-invites` | 2 | src/lib/stepTarget.js:102 | Open the invite | guests:invites | the screen itself (no single field) |
| `house-rules` | 2 | src/lib/placeIntelligence.js:40 | Open the place rules | about-place:rules | `[data-place-note-edit] input` |
| `next-step-hero` | 2 | src/CommandCenter.jsx:1364 |  | switches event (not a field) | the screen itself (no single field) |
| `space` | 2 | src/lib/stepTarget.js:54 |  | space | the screen itself (no single field) |
| `after-album` | 1 | src/lib/stepTarget.js:125 | Add the album link | stage:after:album @Photo album link | `[aria-label="Photo album link"]` |
| `after-gifts` | 1 | src/lib/stepTarget.js:124 | Log gifts and cash | stage:after:gifts | the screen itself (no single field) |
| `bringing` | 1 | src/lib/stepTarget.js:53 | Name who’s bringing what | bringing | the screen itself (no single field) |
| `budget` | 1 | hostv2/src/HostShellV2.jsx:7073 | Set a budget | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| `budget-sponsors` | 1 | src/lib/stepTarget.js:106 | Open your sponsors | budget:sponsors | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| `cost-split` | 1 | src/lib/stepTarget.js:108 | Split the costs | split | the screen itself (no single field) |
| `crab-headcount` | 1 | src/lib/crabPlan.js:189 | Set crab headcount | in-sheet anchor (id="crab-headcount"), read by getElementById | `#crab-headcount` |
| `date-options` | 1 | src/lib/stepTarget.js:127 | Ask on the invite | date:options | `[data-dt-row]` |
| `dinner` | 1 | src/lib/stepTarget.js:99 | Open the dinner | lodging | the screen itself (no single field) |
| `draft-sponsor-ask` | 1 | src/lib/stepTarget.js:107 | Draft the sponsor ask | budget | `button[aria-label^="Budget $"]` or `input[aria-label*="budget" i]` |
| `draft-trip-details` | 1 | src/lib/stepTarget.js:129 | Draft the trip details | venue | `input[data-venue-field]` or `[data-vn-key]` |
| `event-start` | 1 | src/lib/phaseProgress.js:146 |  | date | `[data-dt-key]` or `[data-dt-row]` |
| `food` | 1 | src/lib/stepTarget.js:140 | Open the food plan | food | the screen itself (no single field) |
| `fp-allergy` | 1 | src/lib/stepTarget.js:71 | Open the allergies | food:diet | the screen itself (no single field) |
| `fp-diet` | 1 | src/lib/stepTarget.js:69 | Open the allergy counts | food:diet | the screen itself (no single field) |
| `ground` | 1 | src/lib/stepTarget.js:81 | Open rides | ground | the screen itself (no single field) |
| `ground-riders` | 1 | src/lib/surfaceRegistry.js:916 |  | ground:riders | the screen itself (no single field) |
| `guest-roster` | 1 | src/lib/playbooks/index.js:2826 |  | guests | the screen itself (no single field) |
| `guests-updates` | 1 | src/lib/stepTarget.js:104 | Open updates to everyone | guests:updates | the screen itself (no single field) |
| `loadin-notes` | 1 | src/lib/placeIntelligence.js:37 |  | about-place:loadIn | `[data-place-note-edit] input` |
| `lodging-deadline` | 1 | src/lib/surfaceRegistry.js:842 |  | lodging:deadline | the screen itself (no single field) |
| `lodging-rooms` | 1 | src/lib/stepTarget.js:130 | Plan who sleeps where | lodging:rooms | the screen itself (no single field) |
| `meaning-hashtag` | 1 | src/lib/stepTarget.js:126 | Pick the hashtag | meaning:hashtag | `[data-event-hashtag] input` |
| `place-question-outdoor-permit` | 1 | src/lib/placeQuestions.js:198 |  | stage:plan:outdoor-permit @place-question-outdoor-permit | the screen itself (no single field) |
| `place-question-venue-step-free` | 1 | src/lib/placeQuestions.js:157 |  | stage:plan:venue-step-free @place-question-venue-step-free | the screen itself (no single field) |
| `reconfirm-sweep` | 1 | src/lib/stepTarget.js:131 | Reconfirm each booking | sweep:bookings | the screen itself (no single field) |
| `space-borrowed` | 1 | src/lib/stepTarget.js:114 | Open the borrowed list | space:borrowed | the screen itself (no single field) |
| `space-item-` | 1 | src/lib/helperResponsibility.js:218 |  | space:item: | the screen itself (no single field) |
| `venue-contact` | 1 | src/lib/placeIntelligence.js:39 |  | about-place:contact | `[data-place-note-edit] input` |
| `your-days` | 1 | src/lib/stepTarget.js:98 | Open Your days | lodging | the screen itself (no single field) |

### E. Template routes (focusField built at run time)
| Template | Site |
|---|---|
| `cap-hero-${eventId}` | src/App.js:27914 |
| `caprow-${i.key}` | src/lib/budgetRecovery.js:119 |
| `foodrow-${i.id}` | src/lib/budgetRecovery.js:153 |
| `crabline-${l.id}-count` | src/lib/crabPlan.js:209 |
| `crabline-${l.id}-price` | src/lib/crabPlan.js:238 |
| `cap-hero-${ev.id}` | src/lib/dayBefore.js:206 |
| `guests-invites-${ev.id}` | src/lib/dayBefore.js:268 |
| `bringing-${i.id}` | src/lib/helperResponsibility.js:144 |
| `fp-allergy-${ev.id}` | src/lib/phaseProgress.js:324 |
| `fp-diet-${event.id}` | src/lib/playbooks/index.js:4872 |

### F. Step labels over 90 characters, and what the hero headline shows for them (heroRecord, src/lib/heroAsk.js)
881 playbook steps; **562** have a label over 90 characters (the paragraph the hero used to print whole); after the shared fix **11** headlines still run over 90 (test/everyHeroTitleIsShort.test.mjs guards it).

| Playbook | Steps | Labels over 90 | Hero headline over 90 after the fix |
|---|---|---|---|
| Fundraiser / Gala | 42 | 37 | 0 |
| Birthday | 47 | 36 | 0 |
| Couples Trip | 37 | 35 | 0 |
| Reunion | 57 | 31 | 1 |
| PTA / Booster Fundraiser | 37 | 30 | 0 |
| Thanksgiving Hosting | 31 | 29 | 0 |
| Halloween Party | 29 | 27 | 0 |
| Retirement Party | 35 | 25 | 2 |
| New Year's Eve Party | 23 | 23 | 0 |
| Friendsgiving | 36 | 19 | 1 |
| Client Dinner | 27 | 17 | 0 |
| Holiday Party | 29 | 14 | 0 |
| Wedding | 25 | 14 | 0 |
| Anniversary | 28 | 13 | 1 |
| Vow Renewal | 27 | 13 | 0 |
| Juneteenth Cookout | 16 | 13 | 1 |
| Housewarming | 14 | 12 | 0 |
| Watch Party | 21 | 11 | 0 |
| Card Party | 14 | 11 | 0 |
| Quinceañera | 19 | 11 | 0 |
| Surprise Proposal | 14 | 11 | 2 |
| Repast | 16 | 11 | 1 |
| Kwanzaa Gathering | 14 | 11 | 0 |
| Group Trip | 16 | 11 | 0 |
| Day Party | 11 | 10 | 1 |
| Crab Feast | 14 | 10 | 0 |
| Crawfish Boil | 9 | 9 | 0 |
| The Cookout | 14 | 8 | 0 |
| Low Country Boil | 9 | 8 | 0 |
| Game Night | 13 | 7 | 1 |
| Board Meeting | 11 | 7 | 0 |
| Ethiopian Coffee Ceremony | 9 | 6 | 0 |
| Elopement | 11 | 6 | 0 |
| Fish Fry | 9 | 5 | 0 |
| Pupusa Gathering | 7 | 5 | 0 |
| Bachelorette Party | 10 | 3 | 0 |
| Conference | 13 | 3 | 0 |
| Dinner Party | 15 | 2 | 0 |
| Bachelor Party | 11 | 2 | 0 |
| Brunch | 13 | 2 | 0 |
| Get-Together | 9 | 1 | 0 |
| Bridal Shower | 8 | 1 | 0 |
| Engagement Party | 19 | 1 | 0 |
| Sunday Dinner | 12 | 1 | 0 |
<!-- END GENERATED INVENTORY -->
