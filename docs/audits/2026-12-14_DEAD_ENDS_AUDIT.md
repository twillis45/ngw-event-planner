# Dead-ends audit (2026-12-14)

Independent, read-only audit against the owner requirement "I want no dead ends." No file under `hostv2/src` or `src` was changed. Everything below was measured by driving the LOCAL e2e build (`AUTH_BYPASS=false npm run e2e:build`, `vite preview` on 5233; signed-in and signed-out via the 5277 mock bundle). Production was never touched. Base: `origin/neu-preview` at `0f7849681`.

**Round 2 (12/15/2026) is section 8 at the end: a real denominator, a matrix, per-axis coverage, and the rotation root cause. Read it first.** Sections 1 to 7 are round 1, unchanged except where section 8 says it changed them.

**Is "no dead ends" true today? No.** Measured: 4 dead-control root causes, 1 wrong-landing root cause (the same screen is also the one loop), 0 hard traps, 0 empty ends, 1 unexplained-disabled root cause, plus 3 soft exit/focus defects and 2 rotation anomalies. Details and counts are in section 2. All of it is the neu look except the lodging finder and The Day, which are in both looks.

## 1. Definitions used

1. Dead control: a visible control that, when clicked or pressed, produces no URL, screen, sheet, scroll, focus or state change and no network call, or throws a console error.
2. Wrong landing: the label names a place and the app lands elsewhere, or on a different section, or under a sticky header.
3. Trap: a screen or state with no way forward and no way back (no Back, Done, Escape or outside tap), including after rotation.
4. Empty end: a screen with no content and no action.
5. Unexplained disabled: a disabled control with no visible reason.
6. Row with no destination: a checklist or plan row that looks tappable with no button or handler.
7. Loop: a step that returns the host to where they started with no progress.

Method: a Playwright breadth-first crawler (`scripts/zzDeadEndsCrawl.spec.mjs` with `scripts/zzDeadEndsKit.mjs`) presses every visible control on every screen it reaches and records before and after (URL, screen key, scroll, layers, focus, console errors, network). Targeted probes (`scripts/zzDeadEndsProbes.spec.mjs`, P1 through P15) re-measure every crawler claim before it is listed here; several crawler claims were refuted that way (section 5). Rotation and door census: `scripts/zzDeadEndsRotate.spec.mjs`. Aggregation: `scripts/analyze.mjs` into `data/summary.json`.

## 2. Findings, deduped by root cause

Counts below are measured. "Screens" counts distinct screen keys on which the cause was seen in the crawl or probe.

| # | Definition | Root cause | Screens | Measure | Evidence |
|---|---|---|---|---|---|
| F1 | 1 and 6 | The Day: the phase header rows ("The event", "8 to go", the round marker, retreat's "Setup" and "Day 1") carry `cursor:pointer` and no handler. Click and Enter change nothing. "Before guests arrive 0 of 9" is a real button and works. | The Day in couples, retreat and nearly-done, at 1440, 1180 and 390 (about 9 screen keys) | P11: click and Enter produce no change; spans 940x18, 54x18, 22x22 not inside a button | `shots/probes/day-Theevent.png`, `day-togo.png`, `data/probe-theday-rows.json` |
| F2 | 1 | Neu vendor card (after "Hire" on a vendor row): the sheet's "Done" button and the "set status" chip do nothing (Done count stays 1, "Where it stands" stays open); headings show a pointer cursor with no handler. Escape closes. | Every vendor card in wedding, birthday and elopement (crawl: 75, 42 and 82 dead records, about 13 distinct cards) | P12: Done and status chip produce no change | `shots/probes/vendor-neu-1.png`, `vendor-neu-2.png`, `data/probe-vendor-neu.json` |
| F3 | 1 and 6 | Fully done state: the default-look month rows ("December 2026 ... Done", 6 of 6) and the neu-look step rows (7 of 9 on the first phase) do nothing when pressed. | 2 looks, couples done at 1440 | Crawl, couples done | `shots/couples-done-d1440-default-dark-x/`, `shots/couples-done-d1440-neu-dark-x/` |
| F4 | 2 and 7 | Lodging finder ("Go find some places.", from Your plan "Travel & where you are staying"): "Add the venue address" and "Change it" do a full page navigation to `/?elegant=1&theme=dark&focus=event-venue` and land on the Next step page ("How much do you want to spend?"), not the venue field. "The rest of the plan" also lands on Next step. Each replays the "No Guesswork Events" splash (present at 300 ms, gone at 1500 ms). | 1 screen, 3 buttons, 1440 and 390 | P13 | `shots/probes/lodging-d1440-*.png`, `lodging-p390-*.png`, `data/probe-lodging-*.json` |
| F5 | 5 | Disabled controls with no visible reason (the reason is an empty field above): "Read this link", "Add this fare", "Save the flights" (Getting here), "Ask" (Ask No Guesswork), "Save" (Venue), "Use it" (Money), "The rooms are held" and "That's the plan, not booked" (lodging finder), "Earlier" (The Day), "Invite" (Co-hosts), "Write the news to post it". | 25+ records across configs, about 20 distinct controls | Crawl disabled census, `explained` false except "Add" (split costs) and "Save it" (money) | `data/summary.json` key `disabled` |
| F6 | 3 (soft) | Escape does nothing on the vendor "More" menu (the "People you're hiring" menu over a vendor card). A visible close button exists, so this is not a trap; the close button was not directly pressed. | 1 menu | P15: first Escape leaves "Hold to remove" on screen | `shots/probes/vendormore-Escape.png`, `shots/birthday-mid-d1440-neu-dark-x/trap-1.png` |
| F7 | 3 (soft) | Focus stays on the opening row while an aria-modal dialog is open for Who's going (Guests kit) and Messages. Other parts move focus in. | 2 screens | P10 (1440: `button.srail-row`, 390: `button.yp-row`) | `data/probe-focusparts-*.json` |
| F8 | 3 (rotation) | Calendar sheet in 1180x820 landscape (neu) shows no Back or Done, only the rail and Escape. | 1 screen | Rotate census: exits 3 in portrait, 0 in landscape | `shots/rotate/calendar-neu-2-landscape.png` |
| F9 | 7 (rotation, cause unconfirmed) | Turning 820x1180 to 1180x820 with Calls to make or Your checklist open (neu) puts a second sheet on top ("What kind of trip is it?", "If you are going to Europe ..."), layers 1 to 2. Turning back removes it. The host did not ask for it. | 2 screens | Rotate census | `shots/rotate/calls-neu-2-landscape.png`, `checklist-neu-2-landscape.png` |
| F10 | 2 (candidate) | Step button "Open the stay" on a team retreat lands on "Not a destination event." (a page that says the button does not apply). Group trip lands on "Name the town." (asks for input, explained). | 1 screen | P14 | `data/probe-stepbtn-retreat.json` |

Per-definition totals: definition 1 has 4 root causes (F1, F2, and F3 counted once per look); definition 2 has 1 confirmed (F4) and 1 candidate (F10); definition 3 has 0 hard traps and 3 soft defects (F6, F7, F8); definition 4 has 0; definition 5 has 1 (F5); definition 6 has 0 beyond F1 and F3 (every neu step row opens, 0 of 127 do not); definition 7 has F4, and F9 as an unconfirmed rotation anomaly.

### Step buttons (P14, neu look, 1440, every distinct button label per plan pressed once)

| Plan | Steps | "Check it off" only | Distinct buttons pressed | All landed somewhere |
|---|---|---|---|---|
| Couples trip | 31 | 12 | 9 | yes |
| Wedding | 24 | 4 | 11 | yes |
| Birthday | 21 | 2 | 9 | yes |
| Elopement | 18 | 4 | 12 | yes |
| Group trip | 20 | 1 | 17 | yes |
| Team retreat | 13 | 2 | 8 | yes |

The 25 "Check it off only" steps are honest check-offs with no destination. Whether they count as "rows with no destination" is an owner call. The airports target (`stepTarget.js`, `focusField:'air'`) lands on the Getting here sheet for elopement, group trip and team retreat; whether focus reaches the airport field was NOT confirmed (focus was on the dialog container).

### Candidate list from the brief, confirmed or refuted

| Candidate | Result |
|---|---|
| Share with family has no share control | Confirmed for the default look at 1440, 1180 and 390 and for neu at 390: only "Done" (plus "Back to all sections" at 390). Text says to sign in and keep the plan first. Neu at 1440 and 1180 was not reached (door not found). Signed-in reached the sheet in the crawl and still showed only "Done". |
| Five iPad landscape parts have no rail door | Confirmed that the rail rows are venue, guests, food, budget, vendors, days, tasks, calendar, decisions, plus Settings. The five parts are not dead ends because each has another door (Your plan rows and the search palette). Not a dead end by definition 1 to 7. |
| "See what's below" never tested | Still not driven. It exists only on the nothing-due calm state ("Quiet until ..."), not on the neu calm entry (P4 false at 1440, 820 and 390). Not reached by any of my seeds. |
| 124 checklist rows without a button | Not reproduced. The `everyChecklistRowHasADestination` spec is not in this branch. My own census: 0 of 127 neu step rows fail to open; the crawl's bare `.frow` counts are in `data/summary.json` key `rows`. |
| Elopement, group trip and team retreat airports steps | Driven. All land on the Getting here sheet (P14). Field focus unconfirmed. |
| Signed-out host on signed-in screens | Driven (couples, 1440 and 390, default look). Messages shows "Sign in to post updates and read guests' questions" with a Sign in link. 0 empty ends. |
| Pass sheet does not reopen after sign-in | Not driven (needs the 5266 and 5288 bundles; no probe written). |
| Load-failure screen | Not driven. Listed per the owner's parking instruction; not ranked. |

## 3. Coverage

19 crawl configurations, 5,203 presses, 428 screens reached, 568 discovered but not reached (time box of 13 minutes per config). **Reached 43.0 percent of discovered screens (428 of 996).** Screen keys repeat across configurations, so the true unique-screen coverage is lower than the table implies; I did not compute it.

| Plan | State | Viewport | Look and theme | Signed | Reached | Left | Percent |
|---|---|---|---|---|---|---|---|
| Couples | mid | 1440x900 | default, dark | in | 30 | 32 | 48 |
| Couples | mid | 1440x900 | default, dark | out | 33 | 56 | 37 |
| Couples | mid | 1440x900 | default, dark | n/a | 30 | 34 | 47 |
| Couples | mid | 1440x900 | neu, dark | n/a | 27 | 70 | 28 |
| Couples | mid | 1180x820 touch | default, dark | n/a | 30 | 31 | 49 |
| Couples | mid | 820x1180 touch | neu, dark | n/a | 29 | 38 | 43 |
| Couples | mid | 390x844 touch | default, dark | out | 31 | 28 | 53 |
| Couples | mid | 390x844 touch | default, dark | n/a | 29 | 30 | 49 |
| Couples | mid | 390x844 touch | neu, light | n/a | 25 | 63 | 28 |
| Couples | nearly done | 1440x900 | default, dark | n/a | 30 | 33 | 48 |
| Couples | done | 1440x900 | default and neu, dark | n/a | 2 and 2 | 0 | 100 |
| Couples | new | 1440 neu calm; 390 default | dark | n/a | 1 and 1 | 0 | 100 |
| Wedding | mid | 1440x900 | neu, dark | n/a | 23 | 13 | 64 |
| Birthday | mid | 1440x900 | neu, dark | n/a | 21 | 2 | 91 |
| Elopement | mid | 1440x900 | neu, dark | n/a | 24 | 6 | 80 |
| Group trip | mid | 1440x900 | neu, dark | n/a | 29 | 71 | 29 |
| Team retreat | mid (hand-built seed) | 1440x900 | default, dark | n/a | 31 | 61 | 34 |

Not driven, with the reason:
- Team retreat created by typing a sentence: the create screen never offered "Put my plan together" for three phrasings and asked the host to pick an occasion; I did not confirm whether "Team Retreat" is reachable under "See every occasion". The retreat plan was seeded by hand (empty timeline, checklist drafted from the playbook).
- Wedding, birthday, elopement, group trip and retreat at 1180, 820 and 390, and at 390 light; every plan in light theme except couples at 390.
- Default look for wedding, birthday, elopement and group trip.
- Default-look rotation for calendar, calls, checklist, money, settings, share with family and the pass: the rotation test never opened those screens (it stayed on the Next step hero), so those 7 are not driven. Default-look rotation was valid only for search, Who's going, Your plan and The Day. Neu-look rotation was valid for 13 screens (section F8 and F9 are the only anomalies; Escape closes layers after turn).
- About 60 chips on the lodging finder (filters) because the screen changes under the crawler; not individually pressed.
- Pass sheet reopen after sign-in, the load-failure screen, "See what's below".
- Signed-in 5266 and 5288 bundles other than the 5277 signed-in crawl.

Rotation detail (820x1180 to 1180x820 and back): no vertical clipping, no horizontal overflow, Escape closes the layer after the turn on calendar, calls, checklist, money, search and Who's going, and the part pages convert to sheets with content preserved. Exceptions F8 and F9.

## 4. Ranked fix list

Tags: (a) code, (b) owner decision, (c) real people.

1. **F2 neu vendor card Done and status chip (a).** Highest reach: every vendor added with Hire. Machine check: after Hire, pressing Done removes the card (count of "Where it stands" is 0) and pressing the status chip changes its label or opens a picker. Red-proof: make the Done handler a no-op and watch the check fail.
2. **F4 lodging finder exits (a).** Machine check: "Add the venue address" and "Change it" keep `location.origin` and path unchanged (no reload, no splash) and place focus on the venue field; "The rest of the plan" lands on the Your plan screen. Red-proof: restore `location.href = ...?focus=event-venue` and watch the splash-and-Next-step assertion fail.
3. **F1 The Day phase rows (a, or b if the owner wants them to expand).** Machine check: on The Day, every element with computed `cursor:pointer` is a button, link or inside one, or a press changes state. Red-proof: reapply `cursor:pointer` to the phase header.
4. **F3 done-state checklist rows (a).** Machine check: in the done state each row either opens a read-only review or reports no pointer cursor; a press must not be a silent no-op in either look. Red-proof: reintroduce the inert handler.
5. **F7 focus into the dialog (a).** Machine check: after opening Who's going and Messages, `document.activeElement` is inside the `[aria-modal=true]` element. Red-proof: remove the focus call.
6. **F6 Escape on the vendor More menu (a).** Machine check: Escape closes the menu and leaves the card. Red-proof: stop the Escape handler.
7. **F5 disabled with no reason (a).** Machine check: every disabled button has visible text or `aria-describedby` naming what is missing. Red-proof: strip the hint from one control.
8. **F8 and F9 rotation (a).** Machine checks: the calendar sheet has a visible Back or Done in landscape; layers count is unchanged across a turn for calls and checklist. Red-proof: reinstate the second sheet.
9. **F10 retreat "Open the stay" (b).** Hide the step for non-destination events, or rename the button. Owner choice.
10. **Share with family has only Done when signed out (b).** Owner decides whether the sheet should offer a sign-in action or a share control. Also whether "Check it off only" steps (25 of 127) count as rows with no destination, and whether the retreat create flow should recognize the occasion.
11. **VoiceOver, real iPad and live server (c).** See section 6.

## 5. Crawler claims refuted by a probe (not findings)

- Palette scrim "obscured": caused by stale `data-zz` stamps in my kit. After the fix, P7 shows every palette row opens at 300 ms and 1200 ms, at 1440 and 390.
- "Sesame allergy" dead: P6 shows all 16 allergy and diet chips toggle `aria-pressed`.
- Text inputs flagged dead (Ask No Guesswork, Your question, split costs "For example: Sam"): they are inputs.
- 8 console errors on signed-out runs ("Getting here", "Sign in"): my signed-out API mock answers 401; not a product fault. 0 console errors on every other run.
- The crawler's one "trap" (the vendor More menu) is a keyboard-only defect (F6), not a trap.
- 258 raw "wrong landing" records were mostly synonym and title differences; only F4 and F10 survived a screenshot check. Candidates not triaged: the palette row "Plan the command board" lands on Next step budget at 1440 default, the Calendar pane at neu 1440, Your plan at 390 and 820; "Open the guests" in Updates and questions lands on the "Calendar" pane under neu.

## 6. Refused and not verified

Refused (never pressed): Delete (Couples Trip, Mom's 60th Birthday, Elopement, Girls Trip, Team Retreat, Wedding), Delete my account, Sign out, Mark as paid and Mark paid in full (including press and hold), Hold to remove a vendor, every Send (the day's details, arrival plan, trip details, house norms, helper run), "Subscribe in my calendar app", "The shopping list Nothing to buy yet", the Pass purchase controls, and the external links ("Search Airbnb", Vrbo, hotels, Google flights). 46 refused records and 39 external links are in `data/summary.json`.

Not verified: a real iPad (touch emulation only); VoiceOver and any screen-reader behavior; the live server (local mocks only, so billing, real sync, deploy and the production load-failure path are untested); light theme beyond couples at 390; the 5266 and 5288 bundles; whether the 124-versus-119 checklist ceiling still holds on live.

## 7. Reproduce

`hostv2/review-artifacts/dead-ends-audit/scripts/` holds the specs and analyzer; copy the `zzDeadEnds*` files to `hostv2/e2e/`, build with `AUTH_BYPASS=false npm run e2e:build`, and run each spec by explicit path under the shared Playwright lock. Data: `data/`. Screenshots: `shots/` (crawl screenshots beyond the ones cited above were not committed, to keep the branch small).

## 8. Round 2: full coverage (12/15/2026)

Same rules as round 1: read-only on product code, local e2e build only, shared Playwright lock only, no port changes, nothing purchased, deleted, sent, signed out or marked paid. Base commit unchanged (`0f7849681`). Specs: `scripts/zzDeadEndsSweep.spec.mjs` (door sweep), `zzDeadEndsTier2.spec.mjs` (one hop past a door), `zzDeadEndsRotProbe.spec.mjs` (rotation root cause), `zzDeadEndsGaps.spec.mjs` (named gaps), `zzDeadEndsEvents.mjs` (plan seeds), `buildInventory.mjs`, `analyzeSweep.mjs`, `coverage.mjs`, `buildRound2Tables.mjs`.

### 8.1 The answer

**Is "no dead ends" true on the local build for the screens reached? Yes for hard dead ends, no for the whole list.** Across 91 sweep cells and 2,509 door opens, no screen was found with no way out: every opened layer closed with Escape or a visible Back, in every cell, after a turn included (the sweep's 36 "needed more than one exit" records are explained in 8.5, not traps). The defects from round 1 (F1 to F10) all still stand: none was re-measured in the new cells except F8 and F9, which section 8.5 sharpens. Two new candidates appear (F11, F12).

**It is not true that every screen was reached.** Of the 110 inventoried screens, 58 were reached by title (53% of the screen population), and the other 52 were not. 52 of 110 is a gap, not a rounding: the unreached list is in 8.7. Pressing every control was done only in round 1 (5,203 presses, 19 configs); round 2 opened doors and recorded controls, it did not press them. Never-coverable items (real iPad and iPhone, VoiceOver, the real server, real signed-in accounts) are in 8.8.

### 8.2 The denominator (Phase 1)

`data/inventory.json` lists what CAN exist, read from source (`HostShellV2.jsx` sheet kinds and overlays, `sectionDirectory.js` doors, `PartsKitV2.jsx` part pages, `GuestsKitV2.jsx` pages, the palette, `stepTarget.js`). Each id has a title, how it is reached, and what state it needs.

| Population | Ids |
|---|---|
| Screens (tabs, sheets, part pages, settings sections, guests-kit pages, overlays, pages) | 110 |
| Shell states (calm, load failure, and so on) | 5 |
| Guest-facing pages (invite, RSVP, helper, family, vendor brief, preview, ask, updates, photos) | 8 |
| Step targets (`STEP_TARGETS`) | 55 |
| **Unique ids** | **178** |

Known weakness: a few ids are one screen drawn two ways (for example `sheet:budget` and `part:money`), so the screen count can be about 10 too high. I did not collapse them; the 52 unreached shrinks by at most the same few. A listed screen that no crawl reaches is reported in 8.7 as unreached, not as dead code, because I did not read the code to prove it unreachable.

### 8.3 The matrix, defined before it was run

Axes: plan type (49 playbook types plus a honeymoon variant of Couples Trip; **the typed-sentence flow was not driven, every plan was seeded by hand** as a stored event, and "honeymoon" is not a separate type in the app, so it is Couples Trip with a honeymoon sentence), state (new, mid, nearly done, done, late, over budget, under budget, no date, no guests; **snoozed was not exercised**, its store key was not found), viewport (1440x900, 1180x820 touch, 820x1180 touch, 390x844 touch, 844x390 sideways touch), look (default and `?neu=1`), theme (dark and light), auth (signed-out only: the e2e seed has no legitimate local signed-in test identity that the app trusts, so **signed-in screens are blocked and untested here**, with one mock-session exception in 8.6 b).

Design: pairwise, plus four hard rules.

| Rule | Plan | Cells run | Result |
|---|---|---|---|
| 1. Every inventoried screen in every viewport and both looks at least once | the door sweep on Couples Trip and Wedding at all 10 viewport-look pairs, plus round 1's crawl | 20 anchor cells, 8 rotation | 41 of 110 screens reached at all 10 pairs; 58 at one or more; unreached listed in 8.7. **Rule not met.** |
| 2. Every plan type reaches every screen it can show | one cell per plan type (50), viewport and look rotated so all 10 pairs occur, both themes | 50 | Every door each type offered opened (see per-type table), except the Date row (`part:datetime`) in the neu look at 1440 and 1180, which the sweep did not find as a visible row (29 cells). **Door level only, one cell per type**: the screens past the door were not walked for each type. |
| 3. Every state on Next step, calm, checklist and Money | couples trip, 8 states at 1440 default and 390 neu, plus mid | 16 + anchors | Next step, checklist and Money opened and closed in all 9 states. **Calm was not reached in any cell** (8.6 a). |
| 4. Both themes on every screen at one viewport | couples trip light at 1440 default and neu, 390 default and neu, plus 820, 844 | 6 light anchors, plus 25 light cells in the type sweep | Doors opened at 98.4% (light) against 98.7% (dark). Light was not run on every screen, only on every door. |

### 8.4 Coverage per axis (door sweep, 91 cells)

"Opened / present" counts doors that exist in that cell. No duplicate visit is counted: a door is one open in one cell.

**By viewport**

| vp | cells | doors opened / doors present | per-cell range of doors opened |
|---|---|---|---|
| d1440 | 24 | 672 / 680 (98.8%) | 27 to 29 |
| t1180 | 14 | 387 / 394 (98.2%) | 27 to 29 |
| t820 | 15 | 369 / 383 (96.3%) | 10 to 29 |
| p390 | 24 | 639 / 639 (100.0%) | 10 to 30 |
| l844 | 14 | 370 / 377 (98.1%) | 10 to 29 |

**By look**

| look | cells | doors opened / doors present | per-cell range of doors opened |
|---|---|---|---|
| default | 45 | 1189 / 1203 (98.8%) | 10 to 29 |
| neu | 46 | 1248 / 1270 (98.3%) | 10 to 30 |

**By theme**

| theme | cells | doors opened / doors present | per-cell range of doors opened |
|---|---|---|---|
| dark | 60 | 1622 / 1644 (98.7%) | 10 to 30 |
| light | 31 | 815 / 829 (98.3%) | 10 to 29 |

**By state**

| state | cells | doors opened / doors present | per-cell range of doors opened |
|---|---|---|---|
| new | 2 | 58 / 58 (100.0%) | 29 to 29 |
| mid | 75 | 1977 / 2013 (98.2%) | 10 to 30 |
| nearly | 2 | 58 / 58 (100.0%) | 29 to 29 |
| done | 2 | 56 / 56 (100.0%) | 28 to 28 |
| late | 2 | 58 / 58 (100.0%) | 29 to 29 |
| over | 2 | 58 / 58 (100.0%) | 29 to 29 |
| under | 2 | 58 / 58 (100.0%) | 29 to 29 |
| nodate | 2 | 56 / 56 (100.0%) | 28 to 28 |
| noguests | 2 | 58 / 58 (100.0%) | 29 to 29 |

**By plan type** (50 types seeded)

| plan | cells | viewport and look | doors opened / present | unreached |
|---|---|---|---|---|
| anniversary | 1 | d1440 default dark | 27 / 27 | none |
| baby-shower | 1 | d1440 neu light | 27 / 28 | part:datetime |
| bachelor-party | 1 | t1180 neu light | 27 / 28 | part:datetime |
| bachelorette-party | 1 | t1180 default dark | 27 / 27 | none |
| birthday | 1 | t820 neu light | 27 / 27 | none |
| board-meeting | 1 | p390 default dark | 27 / 27 | none |
| bridal-shower | 1 | p390 neu light | 27 / 27 | none |
| brunch | 1 | l844 default dark | 27 / 27 | none |
| card-party | 1 | l844 neu light | 27 / 28 | part:datetime |
| client-dinner | 1 | d1440 default light | 27 / 27 | none |
| conference | 1 | d1440 neu dark | 27 / 28 | part:datetime |
| couples-trip | 33 | d1440 default dark; p390 neu dark; d1440 default light; d1440 neu dark; d1440 neu light; l844 default dark; l844 default light; l844 neu dark; p390 default dark; p390 default light; p390 neu light; t1180 default dark; t1180 default light; t1180 neu dark; t820 default dark; t820 neu dark; t820 neu light | 949 / 955 | part:datetime, sec:help |
| crab-feast | 1 | t1180 neu dark | 29 / 30 | part:datetime |
| crawfish-boil | 1 | t820 default light | 24 / 26 | sec:help, part:datetime |
| day-party | 1 | t820 neu dark | 28 / 28 | none |
| dinner-party | 1 | p390 default light | 27 / 27 | none |
| elopement | 1 | p390 neu dark | 30 / 30 | none |
| engagement-party | 1 | l844 default light | 27 / 27 | none |
| ethiopian-coffee-ceremony | 1 | l844 neu dark | 27 / 28 | part:datetime |
| fish-fry | 1 | d1440 default dark | 28 / 28 | none |
| friendsgiving | 1 | d1440 neu light | 27 / 28 | part:datetime |
| fundraiser-gala | 1 | t1180 default dark | 27 / 27 | none |
| game-night | 1 | t1180 neu light | 27 / 28 | part:datetime |
| gender-reveal | 1 | t820 default dark | 23 / 25 | sec:help, part:datetime |
| get-together | 1 | t820 default dark | 23 / 25 | sec:help, part:datetime |
| graduation | 1 | t820 neu light | 10 / 10 | none |
| group-trip | 1 | p390 default dark | 10 / 10 | none |
| halloween-party | 1 | p390 neu light | 10 / 10 | none |
| holiday-party | 1 | l844 default dark | 10 / 10 | none |
| honeymoon | 1 | l844 neu light | 29 / 30 | part:datetime |
| housewarming | 1 | l844 neu light | 27 / 28 | part:datetime |
| juneteenth-cookout | 1 | d1440 default light | 28 / 28 | none |
| kwanzaa-gathering | 1 | d1440 neu dark | 27 / 28 | part:datetime |
| low-country-boil | 1 | t1180 default light | 28 / 28 | none |
| new-year-s-eve-party | 1 | t1180 neu dark | 27 / 28 | part:datetime |
| pta-booster-fundraiser | 1 | t820 default light | 23 / 25 | sec:help, part:datetime |
| pupusa-gathering | 1 | t820 neu dark | 27 / 27 | none |
| quincea-era | 1 | p390 default light | 27 / 27 | none |
| repast | 1 | p390 neu dark | 27 / 27 | none |
| retirement-party | 1 | l844 default light | 27 / 27 | none |
| reunion | 1 | l844 neu dark | 28 / 29 | part:datetime |
| sunday-dinner | 1 | d1440 default dark | 27 / 27 | none |
| surprise-proposal | 1 | d1440 neu light | 27 / 28 | part:datetime |
| sweet-16 | 1 | t1180 default dark | 27 / 27 | none |
| team-retreat | 1 | t1180 neu light | 27 / 28 | part:datetime |
| thanksgiving-hosting | 1 | t820 default dark | 23 / 25 | sec:help, part:datetime |
| the-cookout | 1 | t820 neu light | 28 / 28 | none |
| vow-renewal | 1 | p390 default dark | 27 / 27 | none |
| watch-party | 1 | p390 neu light | 27 / 27 | none |
| wedding | 10 | d1440 default dark; d1440 neu dark; l844 default dark; l844 neu dark; p390 default dark; p390 neu dark; t1180 default dark; t1180 neu dark; t820 default dark; t820 neu dark | 266 / 271 | part:datetime, sec:help |

**Per-cell table** (every cell run; "present" excludes doors that do not exist in that cell, such as Co-hosts on a plan type without it)

| cell | doors present | opened | unreached | controls on opened doors | disabled | rotation: second layer | needed more than one exit |
|---|---|---|---|---|---|---|---|
| anniversary-mid-d1440-default-dark | 27 | 27 | - | 239 | 3 | not turned | 0 |
| baby-shower-mid-d1440-neu-light | 28 | 27 | part:datetime | 608 | 1 | not turned | 0 |
| bachelor-party-mid-t1180-neu-light-rot | 28 | 27 | part:datetime | 610 | 1 | 0 | 0 |
| bachelorette-party-mid-t1180-default-dark-rot | 27 | 27 | - | 218 | 3 | 0 | 0 |
| birthday-mid-t820-neu-light-rot | 27 | 27 | - | 288 | 3 | 2 | 3 |
| board-meeting-mid-p390-default-dark-rot | 27 | 27 | - | 267 | 3 | 0 | 0 |
| bridal-shower-mid-p390-neu-light-rot | 27 | 27 | - | 276 | 4 | 0 | 0 |
| brunch-mid-l844-default-dark-rot | 27 | 27 | - | 228 | 3 | 0 | 0 |
| card-party-mid-l844-neu-light-rot | 28 | 27 | part:datetime | 287 | 4 | 0 | 0 |
| client-dinner-mid-d1440-default-light | 27 | 27 | - | 223 | 3 | not turned | 0 |
| conference-mid-d1440-neu-dark | 28 | 27 | part:datetime | 610 | 1 | not turned | 0 |
| couples-trip-done-d1440-default-dark | 28 | 28 | - | 289 | 10 | not turned | 0 |
| couples-trip-done-p390-neu-dark | 28 | 28 | - | 316 | 9 | not turned | 0 |
| couples-trip-late-d1440-default-dark | 29 | 29 | - | 326 | 9 | not turned | 0 |
| couples-trip-late-p390-neu-dark | 29 | 29 | - | 361 | 9 | not turned | 0 |
| couples-trip-mid-d1440-default-dark | 29 | 29 | - | 302 | 9 | not turned | 0 |
| couples-trip-mid-d1440-default-light | 29 | 29 | - | 302 | 9 | not turned | 0 |
| couples-trip-mid-d1440-neu-dark | 30 | 29 | part:datetime | 727 | 4 | not turned | 0 |
| couples-trip-mid-d1440-neu-light | 30 | 29 | part:datetime | 727 | 4 | not turned | 0 |
| couples-trip-mid-l844-default-dark-rot | 29 | 29 | - | 312 | 9 | 0 | 0 |
| couples-trip-mid-l844-default-light-rot | 29 | 29 | - | 312 | 9 | 0 | 0 |
| couples-trip-mid-l844-neu-dark-rot | 30 | 29 | part:datetime | 351 | 11 | 0 | 0 |
| couples-trip-mid-p390-default-dark-rot | 29 | 29 | - | 354 | 9 | 0 | 0 |
| couples-trip-mid-p390-default-light-rot | 29 | 29 | - | 354 | 9 | 0 | 0 |
| couples-trip-mid-p390-neu-dark-rot | 29 | 29 | - | 359 | 10 | 0 | 0 |
| couples-trip-mid-p390-neu-light-rot | 29 | 29 | - | 359 | 10 | 0 | 0 |
| couples-trip-mid-t1180-default-dark-rot | 29 | 29 | - | 295 | 9 | 0 | 0 |
| couples-trip-mid-t1180-default-light-rot | 29 | 29 | - | 295 | 9 | 0 | 0 |
| couples-trip-mid-t1180-neu-dark-rot | 30 | 29 | part:datetime | 725 | 4 | 0 | 0 |
| couples-trip-mid-t820-default-dark-rot | 27 | 25 | sec:help, part:datetime | 289 | 9 | 3 | 3 |
| couples-trip-mid-t820-neu-dark-rot | 29 | 29 | - | 373 | 11 | 2 | 3 |
| couples-trip-mid-t820-neu-light-rot | 29 | 29 | - | 373 | 11 | 2 | 3 |
| couples-trip-nearly-d1440-default-dark | 29 | 29 | - | 300 | 9 | not turned | 0 |
| couples-trip-nearly-p390-neu-dark | 29 | 29 | - | 356 | 10 | not turned | 0 |
| couples-trip-new-d1440-default-dark | 29 | 29 | - | 300 | 9 | not turned | 0 |
| couples-trip-new-p390-neu-dark | 29 | 29 | - | 362 | 9 | not turned | 0 |
| couples-trip-nodate-d1440-default-dark | 28 | 28 | - | 318 | 8 | not turned | 0 |
| couples-trip-nodate-p390-neu-dark | 28 | 28 | - | 380 | 8 | not turned | 0 |
| couples-trip-noguests-d1440-default-dark | 29 | 29 | - | 309 | 8 | not turned | 0 |
| couples-trip-noguests-p390-neu-dark | 29 | 29 | - | 361 | 9 | not turned | 0 |
| couples-trip-over-d1440-default-dark | 29 | 29 | - | 314 | 7 | not turned | 0 |
| couples-trip-over-p390-neu-dark | 29 | 29 | - | 365 | 8 | not turned | 0 |
| couples-trip-under-d1440-default-dark | 29 | 29 | - | 310 | 7 | not turned | 0 |
| couples-trip-under-p390-neu-dark | 29 | 29 | - | 356 | 8 | not turned | 0 |
| crab-feast-mid-t1180-neu-dark-rot | 30 | 29 | part:datetime | 704 | 1 | 0 | 0 |
| crawfish-boil-mid-t820-default-light-rot | 26 | 24 | sec:help, part:datetime | 223 | 3 | 2 | 2 |
| day-party-mid-t820-neu-dark-rot | 28 | 28 | - | 315 | 4 | 1 | 2 |
| dinner-party-mid-p390-default-light-rot | 27 | 27 | - | 271 | 3 | 0 | 0 |
| elopement-mid-p390-neu-dark-rot | 30 | 30 | - | 375 | 7 | 0 | 0 |
| engagement-party-mid-l844-default-light-rot | 27 | 27 | - | 238 | 3 | 0 | 0 |
| ethiopian-coffee-ceremony-mid-l844-neu-dark-rot | 28 | 27 | part:datetime | 279 | 4 | 0 | 0 |
| fish-fry-mid-d1440-default-dark | 28 | 28 | - | 243 | 3 | not turned | 0 |
| friendsgiving-mid-d1440-neu-light | 28 | 27 | part:datetime | 613 | 1 | not turned | 0 |
| fundraiser-gala-mid-t1180-default-dark-rot | 27 | 27 | - | 242 | 3 | 0 | 0 |
| game-night-mid-t1180-neu-light-rot | 28 | 27 | part:datetime | 613 | 1 | 0 | 0 |
| gender-reveal-mid-t820-default-dark-rot | 25 | 23 | sec:help, part:datetime | 207 | 3 | 2 | 2 |
| get-together-mid-t820-default-dark-rot | 25 | 23 | sec:help, part:datetime | 203 | 3 | 2 | 2 |
| graduation-mid-t820-neu-light-rot | 10 | 10 | - | 165 | 2 | 0 | 0 |
| group-trip-mid-p390-default-dark-rot | 10 | 10 | - | 121 | 1 | 0 | 0 |
| halloween-party-mid-p390-neu-light-rot | 10 | 10 | - | 160 | 2 | 0 | 0 |
| holiday-party-mid-l844-default-dark-rot | 10 | 10 | - | 92 | 1 | 0 | 0 |
| honeymoon-mid-l844-neu-light-rot | 30 | 29 | part:datetime | 324 | 7 | 0 | 0 |
| housewarming-mid-l844-neu-light-rot | 28 | 27 | part:datetime | 275 | 4 | 0 | 0 |
| juneteenth-cookout-mid-d1440-default-light | 28 | 28 | - | 240 | 3 | not turned | 0 |
| kwanzaa-gathering-mid-d1440-neu-dark | 28 | 27 | part:datetime | 612 | 1 | not turned | 0 |
| low-country-boil-mid-t1180-default-light-rot | 28 | 28 | - | 231 | 3 | 0 | 0 |
| new-year-s-eve-party-mid-t1180-neu-dark-rot | 28 | 27 | part:datetime | 612 | 1 | 0 | 0 |
| pta-booster-fundraiser-mid-t820-default-light-rot | 25 | 23 | sec:help, part:datetime | 226 | 3 | 2 | 2 |
| pupusa-gathering-mid-t820-neu-dark-rot | 27 | 27 | - | 301 | 5 | 1 | 2 |
| quincea-era-mid-p390-default-light-rot | 27 | 27 | - | 275 | 3 | 0 | 0 |
| repast-mid-p390-neu-dark-rot | 27 | 27 | - | 274 | 4 | 0 | 0 |
| retirement-party-mid-l844-default-light-rot | 27 | 27 | - | 241 | 3 | 0 | 0 |
| reunion-mid-l844-neu-dark-rot | 29 | 28 | part:datetime | 312 | 4 | 0 | 0 |
| sunday-dinner-mid-d1440-default-dark | 27 | 27 | - | 236 | 3 | not turned | 0 |
| surprise-proposal-mid-d1440-neu-light | 28 | 27 | part:datetime | 616 | 1 | not turned | 0 |
| sweet-16-mid-t1180-default-dark-rot | 27 | 27 | - | 227 | 3 | 0 | 0 |
| team-retreat-mid-t1180-neu-light-rot | 28 | 27 | part:datetime | 621 | 1 | 0 | 0 |
| thanksgiving-hosting-mid-t820-default-dark-rot | 25 | 23 | sec:help, part:datetime | 210 | 3 | 2 | 2 |
| the-cookout-mid-t820-neu-light-rot | 28 | 28 | - | 323 | 4 | 1 | 2 |
| vow-renewal-mid-p390-default-dark-rot | 27 | 27 | - | 292 | 3 | 0 | 0 |
| watch-party-mid-p390-neu-light-rot | 27 | 27 | - | 294 | 4 | 0 | 0 |
| wedding-mid-d1440-default-dark | 27 | 27 | - | 232 | 3 | not turned | 0 |
| wedding-mid-d1440-neu-dark | 28 | 27 | part:datetime | 635 | 3 | not turned | 0 |
| wedding-mid-l844-default-dark-rot | 27 | 27 | - | 251 | 3 | 0 | 0 |
| wedding-mid-l844-neu-dark-rot | 28 | 27 | part:datetime | 330 | 6 | 0 | 0 |
| wedding-mid-p390-default-dark-rot | 27 | 27 | - | 286 | 3 | 0 | 0 |
| wedding-mid-p390-neu-dark-rot | 27 | 27 | - | 329 | 5 | 0 | 0 |
| wedding-mid-t1180-default-dark-rot | 27 | 27 | - | 223 | 3 | 0 | 0 |
| wedding-mid-t1180-neu-dark-rot | 28 | 27 | part:datetime | 633 | 3 | 0 | 0 |
| wedding-mid-t820-default-dark-rot | 25 | 23 | sec:help, part:datetime | 222 | 3 | 3 | 3 |
| wedding-mid-t820-neu-dark-rot | 27 | 27 | - | 347 | 6 | 2 | 3 |

**Tier 2 (one hop past a door: Settings sections and deep links)**

| cell | page | opened | title | clipped | h-overflow | controls | exits |
|---|---|---|---|---|---|---|---|
| d1440 default | settings:account | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 default | link-settings | yes | You & settings | no | no | 17 | Done |
| d1440 default | link-invite | yes | Your invite | no | no | 13 |  |
| d1440 default | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| d1440 default | link-air | yes | Getting here | no | no | 19 | Done |
| d1440 default | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| d1440 default | link-lodging | yes | Go find some places. | no | no | 34 |  |
| d1440 default | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 default | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 default | link-family | yes | The plan didn’t load | no | no | 0 |  |
| d1440 default | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 default | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| d1440 default | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| d1440 neu | settings-account | yes | Your account | no | no | 4 | Done |
| d1440 neu | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| d1440 neu | link-settings | yes | You & settings | no | no | 11 | Done |
| d1440 neu | link-invite | yes | Your invite | no | no | 13 |  |
| d1440 neu | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| d1440 neu | link-air | yes | Getting here | no | no | 10 | Done |
| d1440 neu | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| d1440 neu | link-lodging | yes | Go find some places. | no | no | 39 |  |
| d1440 neu | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 neu | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 neu | link-family | yes | The plan didn’t load | no | no | 0 |  |
| d1440 neu | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| d1440 neu | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| d1440 neu | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| l844 default | settings:account | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| l844 default | link-settings | yes | You & settings | no | no | 17 | Done |
| l844 default | link-invite | yes | Your invite | no | no | 13 |  |
| l844 default | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| l844 default | link-air | yes | Getting here | no | no | 19 | Done |
| l844 default | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| l844 default | link-lodging | yes | Go find some places. | no | no | 34 |  |
| l844 default | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 default | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 default | link-family | yes | The plan didn’t load | no | no | 0 |  |
| l844 default | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 default | link-invite-preview-edit | yes | Couples Trip | YES | no | 2 |  |
| l844 default | link-invite-preview-card | yes | Couples Trip | YES | no | 2 |  |
| l844 neu | settings-account | yes | Your account | no | no | 4 | Done |
| l844 neu | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| l844 neu | link-settings | yes | You & settings | no | no | 11 | Done |
| l844 neu | link-invite | yes | Your invite | no | no | 13 |  |
| l844 neu | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| l844 neu | link-air | yes | Getting here | no | no | 10 | Done |
| l844 neu | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| l844 neu | link-lodging | yes | Go find some places. | no | no | 39 |  |
| l844 neu | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 neu | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 neu | link-family | yes | The plan didn’t load | no | no | 0 |  |
| l844 neu | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| l844 neu | link-invite-preview-edit | yes | Couples Trip | YES | no | 2 |  |
| l844 neu | link-invite-preview-card | yes | Couples Trip | YES | no | 2 |  |
| p390 default | settings:account | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| p390 default | link-settings | yes | You & settings | no | no | 18 | Done |
| p390 default | link-invite | yes | Your invite | no | no | 13 |  |
| p390 default | link-pass | yes | The One-Event Pass | no | no | 3 | Done |
| p390 default | link-air | yes | Getting here | no | no | 20 | Done |
| p390 default | link-trim | yes | Food, drinks & supplies | no | no | 11 | Done |
| p390 default | link-lodging | yes | Go find some places. | no | no | 34 |  |
| p390 default | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 default | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 default | link-family | yes | The plan didn’t load | no | no | 0 |  |
| p390 default | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 default | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| p390 default | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| p390 neu | settings-account | yes | Your account | no | no | 4 | Back |
| p390 neu | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| p390 neu | link-settings | yes | You & settings | no | no | 11 | Back |
| p390 neu | link-invite | yes | Your invite | no | no | 13 |  |
| p390 neu | link-pass | yes | The One-Event Pass | no | no | 3 | Done |
| p390 neu | link-air | yes | Getting here | no | no | 11 | Done |
| p390 neu | link-trim | yes | Food, drinks & supplies | no | no | 11 | Done |
| p390 neu | link-lodging | yes | Go find some places. | no | no | 39 |  |
| p390 neu | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 neu | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 neu | link-family | yes | The plan didn’t load | no | no | 0 |  |
| p390 neu | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| p390 neu | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| p390 neu | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| t1180 default | settings:account | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 default | link-settings | yes | You & settings | no | no | 17 | Done |
| t1180 default | link-invite | yes | Your invite | no | no | 13 |  |
| t1180 default | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| t1180 default | link-air | yes | Getting here | no | no | 19 | Done |
| t1180 default | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| t1180 default | link-lodging | yes | Go find some places. | no | no | 34 |  |
| t1180 default | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 default | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 default | link-family | yes | The plan didn’t load | no | no | 0 |  |
| t1180 default | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 default | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| t1180 default | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| t1180 neu | settings-account | yes | Your account | no | no | 4 | Done |
| t1180 neu | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| t1180 neu | link-settings | yes | You & settings | no | no | 11 | Done |
| t1180 neu | link-invite | yes | Your invite | no | no | 13 |  |
| t1180 neu | link-pass | yes | The One-Event Pass | no | no | 2 | Done |
| t1180 neu | link-air | yes | Getting here | no | no | 10 | Done |
| t1180 neu | link-trim | yes | Food, drinks & supplies | no | no | 10 | Done |
| t1180 neu | link-lodging | yes | Go find some places. | no | no | 39 |  |
| t1180 neu | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 neu | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 neu | link-family | yes | The plan didn’t load | no | no | 0 |  |
| t1180 neu | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| t1180 neu | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| t1180 neu | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| t820 default | settings:account | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| t820 default | link-settings | yes | You & settings | no | no | 18 | Done |
| t820 default | link-invite | yes | Your invite | no | no | 13 |  |
| t820 default | link-pass | yes | The One-Event Pass | no | no | 3 | Done |
| t820 default | link-air | yes | Getting here | no | no | 20 | Done |
| t820 default | link-trim | yes | Food, drinks & supplies | no | no | 11 | Done |
| t820 default | link-lodging | yes | Go find some places. | no | no | 34 |  |
| t820 default | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 default | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 default | link-family | yes | The plan didn’t load | no | no | 0 |  |
| t820 default | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 default | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| t820 default | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |
| t820 neu | settings-account | yes | Your account | no | no | 5 | Done |
| t820 neu | settings:plan | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:area | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:alerts | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:look | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:data | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:help | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | settings:improve | no (no such key button in this look/size) |  | no | no |  |  |
| t820 neu | link-settings | yes | You & settings | no | no | 12 | Done |
| t820 neu | link-invite | yes | Your invite | no | no | 13 |  |
| t820 neu | link-pass | yes | The One-Event Pass | no | no | 3 | Done |
| t820 neu | link-air | yes | Getting here | no | no | 11 | Done |
| t820 neu | link-trim | yes | Food, drinks & supplies | no | no | 11 | Done |
| t820 neu | link-lodging | yes | Go find some places. | no | no | 39 |  |
| t820 neu | link-rsvp | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 neu | link-helper | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 neu | link-family | yes | The plan didn’t load | no | no | 0 |  |
| t820 neu | link-vendor | yes | This link isn’t live anymore | no | no | 0 |  |
| t820 neu | link-invite-preview-edit | yes | Couples Trip | no | no | 2 |  |
| t820 neu | link-invite-preview-card | yes | Couples Trip | no | no | 2 |  |

### 8.5 Rotation (Phase 3): root cause of the second layer

Method: for every door in every cell flagged `rot`, open the door at 820x1180 or 390x844 (or 1180x820 or 844x390 for the sideways cells), turn, record layers, focus, clipping and exits, turn back, record again (`scripts/zzDeadEndsSweep.spec.mjs`). Then a dedicated probe on the three screens that stacked (`zzDeadEndsRotProbe.spec.mjs`, `data/rotprobe-*.json`, `shots/rotate/rp-*`).

Measured:

- **Phone, 390x844 to 844x390 and back: clean.** One layer throughout on Your checklist, Calls to make and What could go wrong, in both looks; focus stays on the sheet; no clipping in any of the 24 phone cells.
- **iPad, 820x1180 to 1180x820, with Your checklist, Calls to make or What could go wrong open: a second layer appears, and one more stays behind after turning back.** Reproduced in up to 15 cells per door (all t820 cells) across plan types, both looks and both themes (`sweep-flags.json`: STACKED 28 records on 3 doors). On the turn to landscape the screen gains the lead item as an extra dialog ("What kind of trip is it?", "If you are going to Europe ...") beside the list, and focus moves to it. Turning back to portrait leaves two layers: the page, inert, and a second copy of the same page on top. Escape closes one, Back or a second Escape closes the other. Tapping the visible "Your plan" Back reaches zero layers in all 5 probes. **So the host is never trapped, but a turn costs them one extra exit, and the sweep recorded 36 of those as "no exit" because it pressed Escape once.** That is a measuring artifact I fixed in the probe, not a dead end.
- **Cause (read from source, not changed):** `HostShellV2.jsx` around line 18109 passes `auto={!partsBeside && !partsUnder && partsNew && splitWide && (railUp || shellSide) && leadShut !== partPage}` to `PartsKitV2`, and the comment beside it says that from 1194 beside the sidebar "a page with nothing beside it opens its lead item there". At 1180 wide the shell crosses `splitWide` and the page opens its lead item on its own; the open card is then a `role=dialog` on top, and it is not closed when the width falls back below the split. That is the handler. It is designed behavior in landscape, and the defect is the stale layer on the way back. I did not bisect it with a code change (read-only rule), so this is a reading of the source plus the measured layer counts, not a bisect.
- **Calendar in landscape (F8):** the sweep records a visible Back disappearing between portrait and landscape for Calendar in 8 cells (neu, 820 to 1180). Escape still closes it. Same finding as F8, now seen across plan types.
- **LOSTEXIT on tabs and Venue, Space and Seating (60 records):** the tab names ("Your plan", "The Day") counted as exits, and at 1180 the tabs are in the sidebar; for Venue, Space and Seating the sidebar replaces the Back button. Not a defect; listed so the count does not look like one.
- **STATELOST flags (31):** the same cells as STACKED; the added second layer changes the page text length. Not an independent finding.
- Horizontal overflow and vertical clipping: 0 records in 91 cells.

### 8.6 The named gaps (Phase 4)

| Gap | Result | Trusted? |
|---|---|---|
| (a) "See what's below" in the nothing-due state | **Not closed.** 30 seeds tried (5 plans x 3 states x 2 looks). The calm headline ("Quiet until ...") showed in the default look for the done couples and elopement seeds, but the button was absent in all 30, so no press was possible at any of the five viewports. The calm veto needs an empty queue, zero open calls, no overdue rows, no money worry and no steps inside 7 days (`HostShellV2.jsx` 6213 to 6274); a playbook plan always carries open calls, and once the day passes the open calls drop but the screen becomes After. I could not build a state satisfying all five without the call-answer keys. From the source: in the shell, the button only calls `goShellTab('plan')` (line 14819), so it cannot scroll under a header; that is a reading, not a run. | No (not run) |
| (b) Pass sheet after a signed-out host signs in | **Intent is lost.** On the 5288 bundle, 390x844: the pass sheet shows "Sign in to get the pass"; tapping it lands on "You & settings" (sign-in). After a session lands (simulated by writing the session and firing the storage event; no magic-link email was sent and no account made) the host stays on "You & settings" and the pass sheet does not reopen; after a reload (what a magic link does) they land on Next step ("How much do you want to spend?"), also without the sheet. 0 checkout requests. Not a trap, but the host has to find the pass again. The app stores `ngw-return-snap-<event id>`, which may be meant to restore this on a real sign-in return; I did not drive the real return, so the finding is conditional on a simulated session. | Partly (simulated session) |
| (c) Load-failure screen | With the `HostShellV2` chunk blocked, at 1440 and 390 the host sees one line, "Couldn't load — please refresh.", and **no button** (`data-app-failed="load"`, zero buttons or links). A host who opened the app from the home screen has no browser refresh control. Listed, not ranked (parked). | Yes |
| (d) Airports step: does focus reach the airport field | From the round 1 step-button probe (neu, 1440): "Open the airports" on elopement and group trip lands on Getting here with focus on the sheet container, not on the airport field; the team retreat lands on Getting here saying "This is a local event" (see F10). My dedicated re-drive found no rows and recorded nothing, so **no other viewport was driven**. | Yes at 1440 only |
| (e) 124 versus 119 | Reproduced: `src/__tests__/everyChecklistRowHasADestination.test.js` fails on this base (`Expected <= 119, Received 124`; 4 of 5 pass), across 826 rows in 49 playbooks. The 124 rows are in `data/checklist-no-destination.json` by playbook (Halloween 12, Gala 10, NYE 7, Client Dinner 6, Holiday Party 6, and so on). The ceiling was last changed on 12/10 (116 to 119); later playbook edits (Thanksgiving and Friendsgiving diet steps, copy sweeps) are the likely cause. I did not bisect the commits. **The repo's own check is red on the audited base.** | Yes (jest run) |
| (f) Share with family, neu, 1440 and 1180 | The door opened in all 15 neu cells at 1440 and 1180 (sweep `sec:family`): reached. The sheet's content (only a Done when signed out) is as in round 1. | Yes |
| (g) Re-drive F1 (The Day rows), F2 (vendor card), F3 (done rows) at all five viewports, both looks | **Not done.** The sweep opened The Day and the checklist at all five viewports and found no new inert row class, but it does not press the rows, so F1 to F3 were not re-measured. Stated as open. | No |
| (h) Retreat "Open the stay" | Reproduced only from the round 1 probe (lands on "Not a destination event."); my re-drive found no row. | Round 1 only |
| (i) F6, F7, F8 at all viewports | F8 seen across plan types (8.5). F6 and F7 were not re-driven. | F8 only |
| (j) Disabled controls | 26 distinct (screen, control) pairs met in the sweep, 20 never carry a reason. See 8.9. | Yes |
| Kit false positives | The fixes (own-state check, text fields, 401 bucket, `document.querySelectorAll` stamps) are in the kit but **the round 1 crawl was not re-run to confirm they are gone**; the new sweep does not press controls and does not use them. | No |

### 8.7 Unreached screens (the final list)

58 of 110 screens reached by title. Not reached by any sweep, tier 2 probe or the round 1 crawl (title match; a screen with a different title in the app than in the inventory would be listed here wrongly, so treat this as an upper bound on the gap):

sheet:nav, invite-check, invite-design, invite-sent, sections, draft, celebration, remind, calmer, shop-run, qr, sweep, thanks, guests (default); settings sections plan, area, alerts, look, data, help, improve (7 of 8: the neu key buttons were not found after the first section opened, which may be my selector); guests-kit invite, invite-design, invite-message, invite-rules; overlays calm-entry, calm-top, oaat, round-two, day-board, day-more, vendor-card, vendor-more, receipt, item-sheet, photo-viewer, invite-full, flights-filters, whats-new, calendar-reminders, shell-menu, all-sections; pages create, trip-flights, neu-wrapped, neu-thanks-run, pair-travelers, after, neu-date, neu-calls, neu-seats.

Some of these were reached in round 1 under a different title (round 1 reached the vendor card, the vendor More menu and the calm entry); the title match here does not know that, so the real count is somewhat higher than 58. I did not reconcile the two lists by hand.

Guest-facing pages (8 in inventory): the deep links opened. With the mock API, `?rsvp=`, `?helper=` and `?vendor=` show "This link isn't live anymore ..." and `?family=` shows "The plan didn't load", each with no control (0 buttons), at all five viewports; invite-preview edit and card open. **The live guest pages (the invite itself, its Ask, Updates and Photos) were not seen**, because they need a real invite code.


### 8.9 Disabled controls (gap j), every one met in the sweep

"Reason on the page" means a title, `aria-describedby`, or helper text next to the control. Most of these wait for input in the field above them, which a sighted host can infer; none says so.

| Screen | Control | Cells met | Cells with a reason on the page |
|---|---|---|---|
| Ask No Guesswork | Ask | 76 | 0 |
| Calendar | "N steps done" (progress chip as a disabled button) | 29 | 2 |
| Calendar | Save it | 6 | 6 |
| Getting here | Read this link | 32 | 0 |
| Getting here | Add this fare | 18 | 0 |
| Getting here | Save the flights | 18 | 0 |
| Go find some places. | The rooms are held | 32 | 0 |
| Go find some places. | That’s the plan, not booked | 32 | 0 |
| How it landed. | Preview what guests see | 1 | 0 |
| How it landed. | Save it | 1 | 0 |
| How much do you want to spend? | Use it | 12 | 0 |
| How much do you want to spend? | Save it | 5 | 5 |
| Is H:MM right? (The Day sheet) | Earlier | 22 | 0 |
| People you’re hiring | Read this link | 14 | 0 |
| Split the costs | Add | 43 | 43 |
| The Day | Earlier | 24 | 0 |
| Venue | Save | 75 | 0 |
| Who sits where | One table fewer | 2 | 0 |
| Your money | Use it | 15 | 0 |
| Your money | Save it | 11 | 11 |

Totals: 26 distinct (screen, control) pairs by exact title (20 after merging the time and count variants above); 15 of those 20 never carry a reason; the rest carry one in some or all of their cells. The strongest case is the Calendar chip: a progress count drawn as a disabled button. This is F5, widened from round 1's list (it now includes the Calendar chip, "Ask" in 76 cells and "Who sits where: One table fewer").

### 8.10 New and changed findings

| # | Definition | What | Evidence |
|---|---|---|---|
| F9 (changed) | 7 (rotation) | Root cause named (8.5): the lead item opens on its own at 1180 wide; the stale layer returns on the way back to 820. Not a trap: Escape then Back reach zero layers. Phone is clean. Affects Your checklist, Calls to make and What could go wrong, both looks, every plan type tried. | `data/rotprobe-*.json`, `shots/rotate/rp-*`, `sweep-flags.json` |
| F11 (new, candidate) | 1 | At 820x1180 in the default look (menu drawer), the "Feeling stuck?" row did not respond to a tap within 3.5 s in 7 of 7 cells; the 9 rows around it opened. Cause unconfirmed (it may be an actionability problem in my tap, not the product; the screenshot shows the drawer taller than the screen). Needs a direct probe. | `shots/sweep/*-sec-help-nochange.png` |
| F12 (new) | 2 | The pass sheet does not come back after a signed-out host signs in (simulated session): the host lands on Settings, then Next step. | `data/gap-pass-signin.json`, `shots/gaps/pass-*` |
| F13 (new, listed not ranked) | 4 (shell state) | The load-failure screen has one line and no button. | `data/gap-loadfail-*.json`, `shots/gaps/loadfail-*.png` |
| F14 (new) | repo check | `everyChecklistRowHasADestination` fails on the audited base: 124 rows without a destination against a ceiling of 119. | jest run, `data/checklist-no-destination.json` |
| F5 (widened) | 5 | 26 disabled pairs by exact title, 20 with no reason in any cell (8.9). | `data/sweep-disabled.json` |

Not new and not re-measured: F1 to F4, F6, F7, F10 (8.6 g, h, i).

### 8.11 Ranked fix list, re-ranked

1. **F2 neu vendor card Done and status chip (code).** Unchanged from section 4: machine check, red-proof as given there.
2. **F4 lodging finder exits (code).** As section 4.
3. **F14 red checklist-destination test (code, smallest).** The check already exists and fails; either give the 5 newest rows a destination or lift the ceiling with a written reason. Red-proof is the current red run.
4. **F9 stale layer after turning an iPad back to portrait (code).** Machine check: with Your checklist open at 820x1180, set the viewport to 1180x820 and back; `[role=dialog]` count must equal the count before the turn. Red-proof: restore the `auto` open without its close-on-narrow.
5. **F1, F3 inert rows (code or owner).** As section 4.
6. **F12 pass sheet after sign-in (owner question).** Question: after a signed-out host taps "Sign in to get the pass" and signs in, should the pass sheet reopen? Recommendation: yes, using the stored return snapshot; machine check: with a session present and `ngw-return-snap-<id>` set, loading the app opens `#sheet-title` "The One-Event Pass".
7. **F13 load-failure screen (owner question, parked).** Question: should it carry a "Try again" button? Recommendation: yes; check: `[data-app-failed=load] button` count is at least 1 when the chunk is blocked.
8. **F5 disabled with no reason (code).** As section 4, widened by 8.9; start with the Calendar chip and Money "Use it".
9. **F7, F6, F8, F11 (code, after a probe for F11).**
10. **F10 retreat "Open the stay", Share with family sign-in (owner).** As section 4.
11. **Real devices, VoiceOver, live server (people).** See 8.12.

### 8.12 Not verified

- A real iPad and iPhone: every turn here is a viewport change with touch emulation; real rotation animation, the iOS address bar and safe areas were not exercised.
- VoiceOver and any screen reader; real keyboard on a tablet.
- The live server: billing, real sync, deploy, the production load-failure path.
- Real signed-in accounts and the real magic-link return (the sign-in return in 8.6 b is simulated).
- Calm ("Quiet until ...") and its "See what's below" button, at any viewport.
- Pressing every control in the new cells (round 2 opened doors; round 1 pressed 5,203 controls in 19 configs).
- Snoozed state; the typed-sentence plan creation flow; the live guest invite pages.
- 52 of 110 screens (8.7), 7 of 8 neu Settings sections included.
- Re-running the round 1 crawl after the kit fixes.

### 8.13 Reproduce round 2

Copy `scripts/zzDeadEnds*.spec.mjs`, `zzDeadEndsKit.mjs` and `zzDeadEndsEvents.mjs` to `hostv2/e2e/`. Door sweep: `DE_SWEEP="couples-trip~mid~t820~neu~dark~1" npx playwright test e2e/zzDeadEndsSweep.spec.mjs --config=playwright.deadends.config.mjs --project=desktop` (cell format `plan~state~viewport~look~theme~rotate`). Then `node scripts/analyzeSweep.mjs`, `node scripts/coverage.mjs`, `node scripts/buildRound2Tables.mjs`. The sweep timing cutoff in the analyzers reads a file in the scratchpad (`q1.stage`); set `DE_CUTOFF` to a millisecond timestamp to reproduce it elsewhere. 91 cells, about 3 hours of wall time under a shared lock, of which most was waiting.
