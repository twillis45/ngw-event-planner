# Dead-ends audit (2026-12-14)

Independent, read-only audit against the owner requirement "I want no dead ends." No file under `hostv2/src` or `src` was changed. Everything below was measured by driving the LOCAL e2e build (`AUTH_BYPASS=false npm run e2e:build`, `vite preview` on 5233; signed-in and signed-out via the 5277 mock bundle). Production was never touched. Base: `origin/neu-preview` at `0f7849681`.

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
