# Calendars: audit for 10+ (12/14/2026)

Independent audit of every calendar surface in the host app, scored against the 10+ bar. Nothing was built or fixed; no product source was edited. Branch `neu-calendar-audit` from `origin/neu-preview` (`50c19cdfe`). Owner's shipping bar today is 8.0; the owner asked this audit for 10+, so the gap is recorded and not chased.

## Score

**6.0 / 10. Not at 8.0, nowhere near 10+.**

What is solid: every date the host calendar and its .ics file carry is right in New York, Tokyo and Auckland, across both DST dates, the leap day and the year boundary (12 of 12 runs, 0 day shifts). Add a date works end to end and survives a reload. The Day has no overflow at 390 or 360. Every focused control draws a ring. A sheet keeps its text, focus and place across an iPad rotation in both directions.

What holds it down: the month grid is never in the first viewport in the default look at any size; a guest in a UTC+13 zone gets a wrong calendar entry (a defect that sends wrong data to a real person); flights and lodging dates are not on the calendar at all; the grid has no arrow-key movement and 35 tab stops; today is distinguishable from a plain day by color alone; and the whole thing is untested on WebKit, a real phone, or a screen reader.

| | Needs for 8.0 | Needs for 10+ |
|---|---|---|
| Items | Items 1, 2, 3, 4, 5 in the ranked list below (guest .ics, grid in view, arrow keys, today without color, 44px cells) | All of (a), the (b) decisions answered, and every (c) check done by a real person on a real device |

## Method, and what ran

- Worktree `calendar-audit` (sibling under the scratchpad), Chromium only, through the shared lock. Bundle: `AUTH_BYPASS=false npm run e2e:build` of this worktree. A temporary spec `e2e/zzCalendarAudit.spec.mjs` plus a one-port config measured computed geometry; both were deleted before the commit. Raw numbers are committed in `hostv2/review-artifacts/calendar-audit/measurements.json`.
- Viewports: 1440x900 (mouse), 820x1180 and 1180x820 (touch, `hasTouch`), 390x844 and 360x780 (touch, `isMobile`). Rotation done with `setViewportSize` mid-session in both directions. Clock fixed to 12/14/2026, 10:00 AM New York.
- Both looks measured: the default look (what ships today) and `?neu=1` (the depth look, behind a flag).
- Seeded plan: an event on 12/20/2026 with 7 steps (leads from 14 days before to 1 day after), one vendor with a deposit and a balance date, one flight (12/18) and one lodging stay (12/18 to 12/21). That plan has 17 late rows on 12/14, which is what pushes the grid down (see item 2); a host with fewer late rows sees the grid higher.
- Runs: first full pass 17 of 48 tests, then killed by me because failures took 5 minutes each (an unset action timeout, my harness); second pass 43 of 44 (one rotation test failed on my own selector); third pass 16 of 16. Every figure below comes from a test that passed or from reading the file named.
- No iCalendar validator was installed (no `icalendar`, `vobject`, `ical.js`). I parsed every .ics with my own script (BEGIN/END, VERSION, PRODID, UID present and unique, DTSTAMP, DTSTART, DTEND after DTSTART, VALUE=DATE for all-day, CRLF, 75-octet lines, escaped commas and semicolons). That is a hand check, not a conformance run.

## Step 1: every calendar surface found

| # | Surface | Where |
|---|---|---|
| S1 | Host Calendar, default look: Today, Week, Month, Past due, Add a date | `hostv2/src/CalendarSheet.jsx`, `src/lib/planCalendar.js`, opened by `openSectionByName('Calendar')` |
| S2 | Host Calendar, depth look: month plate plus rail on a laptop or landscape iPad; "Show the month" key on a phone and portrait iPad | same file, `NeuCalendarRail.jsx`, `neu-vp-day.css`, flag `?neu=1` |
| S3 | Add a date sheet (what, day, time, who, note), and Remove this date | `CalendarSheet.jsx` `AddDateSheet`, `OwnSheet`, `addOwnDate` in `planCalendar.js` |
| S4 | Event-date setting ("Date & time" part page): native date inputs, or the depth look's month sheet | `DatePartPage.jsx`, `NeuDatePage.jsx` `NeuDaySheet`, `HostShellV2.jsx` (`aria-label="Event date"`), `CreatePage.jsx` (native date), `lib/eventDates.js` |
| S5 | Step sheet: Mark done, Change the date (native date input, `max` = event date) | `CalendarSheet.jsx` `StepSheet` |
| S6 | The Day live screen and its "Reminders in your calendar" sheet (.ics with alarms) | `DayPage.jsx`, `RemindersSheet.jsx`, `dayRemindersIcs` |
| S7 | Host "Add to my calendar" one-time .ics, and the subscription feed (webcal and https) | `CalendarSheet.jsx` `addToCalendar`, `Subscribe`; `planCalendar.js` `calendarIcs`, `calendarFeedItems`; `backend/app/routers/calendar_feed.py`; `src/lib/api/calendarFeed.js` |
| S8 | Guest invite: "Add to calendar" before a reply, Google link and Apple .ics after | `hostv2/src/InviteV2.jsx` (`gcalUrl`, `icsHref`, `data-invite-calendar`) |
| S9 | Legacy guest RSVP .ics and Google link, and the planner's Event Day .ics export (frozen CRA app; code read only) | `src/App.js` `RSVPFormView` (about 30492), `buildICS` (about 35555), "Add to calendar" day sheet (about 19468) |
| S10 | The `ce-date` picker (`SmartDateField`) | **`src/App.js` only.** hostv2 has no `ce-date`: it uses native `<input type="date">` and `NeuDaySheet` |
| S11 | Other date inputs (reply-by, vendor due dates, flights, lodging) | `NeuGuests.jsx`, `InviteRulesPage.jsx`, `LodgingCockpit.jsx`, `HostShellV2.jsx`; native inputs, not measured one by one |
| S12 | Desktop-shell calendar view | the same Calendar sheet inside the shell (S1/S2); there is no separate desktop calendar |

Specs that already cover calendar work (read, not trusted): `hostv2/e2e/theCalendar*.spec.mjs` (6), `theDayGoesInHerCalendar.spec.mjs`, `theGuestSeesTheWholeAddress.spec.mjs`, `theDayAtIpadAndDesktop.spec.mjs`. Backend: `backend/tests/test_calendar_feed.py`. Earlier audits: `docs/audits/INDEX.md` has no calendar row; the only earlier calendar claim is the unconfirmed triage on branch `origin/neu-triage-action` (`2026-12-13_ACTION_AND_INFO_IN_VIEWPORT_TRIAGE.md`).

## Step 2: leaders and the four properties

Leaders for the host's own calendar: Google Calendar, Apple Calendar, Fantastical, Notion Calendar, Cron. Leaders for the invite and add-to-calendar flow: Partiful, Luma, Eventbrite, Insight Timer's confirmation sheet. I looked at real screens on Mobbin (iOS, one intent per query, no project or event details in either query):

- Month with today and an event day, Partiful: [mobbin.com/screens/e3941f00-7e94-45bd-985d-58777aa969b1](https://mobbin.com/screens/e3941f00-7e94-45bd-985d-58777aa969b1). Today is a filled disc, the picked day a tinted disc, a day with a thing on it carries a thumbnail; the day's list sits directly under the grid in the first screen.
- Month with event chips, Google Calendar: [mobbin.com/screens/bb38200a-c07d-45df-ac89-ab6d722b2c0b](https://mobbin.com/screens/bb38200a-c07d-45df-ac89-ab6d722b2c0b). The grid is the first thing on screen and a floating plus is always in reach.
- Week strip with the day's list below, Rover: [mobbin.com/screens/e10665c4-1946-4a05-a188-e130838d3546](https://mobbin.com/screens/e10665c4-1946-4a05-a188-e130838d3546).
- Event detail with times, guests, reminder, Google Calendar: [mobbin.com/screens/cf44569a-9d69-403a-b292-f60e8b6e8299](https://mobbin.com/screens/cf44569a-9d69-403a-b292-f60e8b6e8299).
- "Attendance Confirmed ... See you at 07:00pm on July 20" with one dark "Add to Calendar" key and a quiet "Share event", Insight Timer: [mobbin.com/screens/ba656a70-b19b-42ff-a37e-41cfe13558e1](https://mobbin.com/screens/ba656a70-b19b-42ff-a37e-41cfe13558e1). The confirmation names the time and offers the one key.
- "Your video appointment has been added to your phone's calendar", Headspace: [mobbin.com/screens/0d2599af-6fe2-42b9-b212-e3b8f6a78282](https://mobbin.com/screens/0d2599af-6fe2-42b9-b212-e3b8f6a78282). Says what happened after the tap.

Four structural properties every column below scores (they are mine, stated before scoring):

- **P1 At a glance.** The month or week is in the first viewport, and today and each thing on a day are distinguishable without color alone.
- **P2 In reach.** The primary action (Add a date, Add to calendar) is in the first viewport, at least 44px, with a visible focus ring.
- **P3 True dates.** The date a person sees and the date in the file are the same day in every zone, all-day entries use `VALUE=DATE` with a later DTEND, the .ics is well formed, and a time carries its zone or says it floats.
- **P4 Operable.** Keyboard (Tab order, Escape, arrows move days), a screen-reader name that says the full date and what is on it, and state that survives a rotation.

## Step 3 and 4: the grid (scores out of 10; NR = not run)

| Surface | P1 At a glance | P2 In reach | P3 True dates | P4 Operable |
|---|---|---|---|---|
| S1 Host Calendar, default | **4.** Grid 463 to 881 px below the first viewport at all five sizes; today is a color-only tint | **7.** Add a date 44px tall at y 224 to 435 (inside); "Add to my calendar" is at y 1,513 to 3,595 of the page | **8.** 12 of 12 tz runs correct; no zone label anywhere | **4.** 35 tab stops, arrows do nothing, label says a count, not what is on the day |
| S2 Host Calendar, depth look | **7.** Grid and rail side by side at 1440 and 1180; on 820 and phone the grid is behind a key, 140 px below the fold at 390 | **7.** "+" is 44px, in view; "Or download a one-time copy" is 24px tall | **8.** same engine as S1 | **4.** same grid; rotation 1180 to 820 flips Today and hides the picked day |
| S3 Add a date | n/a | **8.** Opens in view, Save 32px tall at 1440 (44 at touch) | **7.** A past date is accepted; no zone; time floats | **7.** Focus lands on the dialog, Tab stays inside, Escape closes from the dialog but needs two presses from the text field |
| S4 Event date | **NR** at phone (harness could not open the page); 1440 and 820 default: no overflow, native input | **7.** | **8.** Moving the event moved every step; vendor due dates correctly stayed put | **5.** Native inputs (platform pickers, not measured); depth-look sheet disables past days |
| S5 Step sheet | n/a | **7.** | **7.** | **7.** Escape closes it and focus returns to the row (measured) |
| S6 The Day | **7.** No overflow at 390 or 360 | **6.** Stand it up 44px; Reminders row at y 744 (inside) to 987 (below, at 390x844 depending on state); dial beads 6 to 14 px | **7.** Reminders file valid; times float | **5.** |
| S7 Host .ics and feed | n/a | **5.** Add to my calendar is the last thing on a long page | **8.** Valid; stable UIDs; but 3 lines over 75 octets and non-ASCII lines reach 98 to 102 bytes; the feed drops a date's note | **NR** |
| S8 Guest invite | n/a | **8.** Add to calendar 44px, in view | **3.** wrong in UTC+13 zones; no DTSTAMP; no trailing CRLF; no time even when the host set one | **NR** screen reader; choices 32px tall with a mouse, 46 at touch |
| S9 Legacy .ics (code read) | n/a | n/a | **3.** all-day DTEND equals DTSTART; a 10 PM or later start ends before it starts | **NR** |
| S10 `ce-date` | n/a | n/a | n/a | **NR**: legacy only, out of the hostv2 audit |

## What the measurements say

### P1: the grid is not in view in the default look

Month grid top, from `grid|*` in `measurements.json`, with 17 late rows above it:

| Viewport | Grid top (page y) | Off the bottom of the first viewport |
|---|---|---|
| 1440x900 | 1,087 | 524 px |
| 1180x820 | 1,063 | 580 px |
| 820x1180 | 1,306 | 463 px |
| 390x844 | 1,330 | 763 px |
| 360x780 | 1,384 | 881 px |

In the default look a host who opens Month sees "No date yet", then a 17-row Past due list, then the grid. Screenshots opened: `cal-def-phone-390x844-month.png` (the heading, nav, and the start of the Past due list; no grid) and `cal-def-ipad-820x1180-month.png` (same). In the depth look the grid is the first plate at 1440 and 1180 (`cal-neu-desktop-1440x900-month.png`, opened, with dots, rings, a legend and the rail beside it) but on 390 it is 140 px below the fold and on 820 it is behind the "Show the month" key (92 px below the fold once shown). A leader shows the grid first.

Today versus a plain day, default look, measured: border 1px solid steel with a faint tint, no weight change, no mark. Color only. The event day has a 2px border (a width cue); a late day gets a ring glyph (a shape cue). Depth look: today is a pressed plate with bold type, the event day a 2px inset ring and bold: distinguishable without color.

Cell borders, default and depth look: 33 of 35 month cells have a border at 1.1 to 1.2:1 against the surface (the 3:1 control-border bar is missed by a wide margin). Text contrast passed (0 failures of 85 to 100 text nodes) on the calendar in both looks. The Day, depth look, has one failure: "Bay Catering hasn't arrived" at 4.16:1 (needs 4.5). My contrast numbers inside dialogs and over the invite paper are unreliable (gradient and blurred backgrounds produced ratio 1.0 artifacts), so they are NOT RUN for the date sheet and the guest invite.

### P2: reach, taps, focus

- Add a date: in the first viewport at all five sizes, both looks, 44px tall; default look 104 to 109 px wide. The triage's "57 px and 139 px below the fold" is refuted for the Calendar sheet (see corrections).
- Under 44px: 35 default-look month cells are 42x48 at 360 wide (the depth look too); "Or download a one-time copy" 24px tall (depth look, every size where it shows); "Catch up in the checklist" 32px at 1440; Cancel and Save in the Add sheet 32px tall at 1440; the reminders "10 minutes before" and "At the time" keys 40px; the Day's dial beads (the buttons named by moment) are 6 to 14 px in the depth look; guest invite "Forward this invite" 32px; the invite's own small checkbox 22px.
- Focus: all 32 tabbed controls (16 default, 16 depth look, at 1440) showed a 2px solid outline. I did not measure the ring's contrast against the surface.
- Tab order, default look: Done, Today, Week, Month, Add a date, undated step, Previous month, Next month, Catch up, then 35 day cells one by one.

### P3: dates are true

- Host calendar and file, 12 runs (NY, Tokyo, Auckland; 3/14/2027 DST start with a 3-day span, 11/7/2027 DST end, 2/29/2028, 1/1/2027 with a span): the today cell, the event cell(s), every step's DTSTART (leads -14, -1, 0, +1) and the own date's DTSTART/DTEND matched an expected day computed with UTC date math. 0 mismatches. Spans produce one entry per day. A timed event is a floating local time (no zone), so it reads at the same clock hour wherever the calendar is.
- Guest invite, same three zones (`tz|*` in the JSON): New York and Tokyo are correct. **Auckland is wrong**: the all-day end is computed with `new Date(last + 'T12:00:00')` then `.toISOString()`, which is UTC, so noon in a UTC+13 zone is the day before in UTC.

| Event | Expected DTSTART / DTEND | Auckland got |
|---|---|---|
| 11/7/2027, one day | 20271107 / 20271108 | 20271107 / **20271107** (zero length) |
| 2/29/2028, one day | 20280229 / 20280301 | 20280229 / **20280229** |
| 3/14 to 3/16/2027 | 20270314 / 20270317 | 20270314 / **20270316** (one day short) |
| 1/1 to 1/2/2027 | 20270101 / 20270103 | 20270101 / **20270102** |

The Google link carries the same wrong `dates=`. Auckland is on UTC+13 from late September to early April, and the same arithmetic fails for any zone at +13 or +14. The comment above it says "DTEND is exclusive, so last day + 1": true in the two zones I would have tested by default, false in these.
- Guest .ics also has no DTSTAMP (required by RFC 5545), no trailing CRLF, and the host's start time never goes in: a 6 PM dinner lands as an all-day entry. A comma in the event name becomes a space ("Rosa's Dinner, Party" became "Rosa's Dinner  Party").
- Host one-time .ics: valid on my checks (37 events, UIDs unique, VALUE=DATE with later DTEND, 9:00 AM alarms, the own date's note escaped `Bring cash\, and ID\; ok`). Defects: `fold` in `planCalendar.js` cuts at 74 UTF-16 units, not octets, so lines of 76 octets appear in my sample and a Node check of the same function gave 98 and 102 byte physical lines with accented or curly characters. The server feed's `_fold` is byte-safe (checked by running `feed_ics` in Python: no line over 75). The feed does not carry an own date's note; the file does.
- Time zone is stated nowhere in the host UI. Times float. For a host at home that is right; for a destination trip it means the entry shows the host's local clock, not the venue's.
- Plan data on the calendar: the event day(s), steps by lead, vendor promises, deposit and balance due dates, reply-by, suggested sends and the host's own dates appear, and a step's day moves with the event date (round trip: change the event date through the native input and "Move everything" and the event cell moved to 12/24, "Buy ice" to 12/23; the vendor's balance date correctly stayed on 12/19). **A flight's date and a lodging check-in/out do not appear:** `planCalendar.js` has no flight or lodging reader, the 12/18 cell said "3 items" (steps only), and neither string was in the .ics (`flightOrLodgingInIcs: false`). This is a missing feature, not a bug against a promise, but "every date here comes from your checklist and your vendors" is the screen's own claim and a host may assume bookings are on it.
- Past dates: Add a date accepts a date before today (Save enabled with 12/1/2026). There is no "end before start" input on the calendar; the Date & time editor guards it in `dateEditorSays` (code read, not driven).

### P4: operable

- Keyboard on the month grid: focusing a cell and pressing ArrowRight, ArrowDown, PageDown or Home did nothing (active date unchanged, picked day unchanged), in both looks. 35 Tab stops.
- Screen-reader names: a cell's `aria-label` reads "Friday, December 18, 4 items" or "Sunday, December 13, 7 items, 6 late"; it gives the full date and a count, not what is on it. The week header letters are `aria-hidden` while the grid is `role="grid"` with `columnheader`s, so the grid has no readable headers. NOT RUN with a real screen reader; this is DOM only.
- Escape: closes the step sheet in one press (focus returns to the step). The Add a date sheet closes in one press when focus is on the sheet, but with the cursor in the text field the first press only moves focus to the sheet container and a second press closes it (measured twice, once in the rotation test).
- Rotation (touch, Chromium): default look, 820 to 1180 and 1180 to 820, with the Add sheet open and "Walkthrough" typed: sheet still open, text kept, focus kept on the input, picked day and Month view kept, no horizontal overflow, the sheet not clipped. Depth look 820 to 1180 with the month shown: same, passed. Depth look 1180 to 820: sheet and text survive, but the view flips from the always-on Month to Today and the picked-day heading is gone (the host's selected date is no longer shown after the turn). Inner scroll position of a long sheet was not measured (NOT RUN).
- Overflow (scrollWidth minus innerWidth): 0 on every calendar, Day, date and invite measurement at every size. **The Day's 40px overflow at 390 is refuted** here: 0 at 390 and 360, default and depth look.

### Day reminders and the Day

The Day (default look) at 390x844 has the Reminders row inside the viewport in one run (y 744 to 801) and below it in another (y 930 to 987); it depends on the plan. The file: 1 event left once the day's earlier moments had passed; valid, with `TRIGGER:-PT10M`. The reminder lead keys are 40px. The depth look has no reminders row at all in my runs (`no reminders row`), so a host in the depth look cannot add the Day to a calendar app from here.

## Corrections table

| Claim | Where | What I measured |
|---|---|---|
| Calendar "Add a date" 57 px (390) and 139 px (360) below the fold | triage doc, branch `origin/neu-triage-action` | **Refuted for the Calendar sheet.** y 224 to 268 at 390x844 and 360x780, default look; y 632 and 650 depth look; all inside. The triage measured a different surface or state (`part-calendar`, `calendar-rail`); I did not reproduce its fixture. |
| The Day live: 40 px overflow at 390 | same triage | **Refuted** for my seeded live day: 0 px at 390 and 360, both looks. Could depend on a state I did not seed. |
| "Dates are local YYYY-MM-DD strings ... a calendar never shifts a day across a time zone" | `planCalendar.js` header | **True for the host calendar and file** (12 of 12). **False for the guest invite's .ics and Google link** in UTC+13 and +14 zones. |
| "DTEND is exclusive, so last day + 1" | `InviteV2.jsx` | Correct only where noon local is the same UTC date; wrong in Auckland summer. |
| "Lines longer than 75 octets are folded (RFC 5545 §3.1)" | `planCalendar.js fold` | Folds at 74 UTF-16 units; non-ASCII text produces 76 to 102 byte lines. Server `_fold` is byte-based and right. |
| "Every date here comes from your checklist and your vendors" | calendar foot | True; it also means flights and lodging are absent. |
| Controls "at least 44px" scan on the Calendar | `theCalendarAtIpadAndDesktop.spec.mjs` | Passes because its scope (`.neu-cal-cols`) leaves out the foot; "Or download a one-time copy" is 24px. |
| The `ce-date` picker cannot be driven by puppeteer | memory note | True but beside the point: `ce-date` exists only in the frozen legacy `src/App.js`. hostv2's date inputs are native and drove fine in Playwright. |
| Add to my calendar "On a phone it opens the calendar app's Add all screen" | `CalendarSheet.jsx` comment | NOT RUN: needs a real iPhone. |

## Closed and open

Closed (measured today, passed): host calendar dates across zones, DST, leap day and year boundary; Add a date create, show, persist across reload and remove; event-date move carries steps and leaves fixed dates fixed; no horizontal overflow on any calendar surface or the Day; 44px Add a date at every size; focus rings on every tabbed control; the Add sheet and step sheet trap Tab and return focus; sheet text, focus and picked day survive rotation in the default look and in the depth look going to landscape; host one-time .ics and the server feed are well formed on my hand checks; the triage's two calendar-adjacent claims are refuted.

Open: everything in the ranked list below.

## Ranked list

Tag (a) is code a builder can do now, with its machine check and the fault that turns it red. Tag (b) is an owner decision. Tag (c) needs real people.

1. **(a) Guest invite .ics and Google dates wrong in UTC+13 and +14 zones; plus missing DTSTAMP, trailing CRLF, no time.** Compute the end with local date fields (or UTC arithmetic on the date string), add DTSTAMP and a closing CRLF, carry `startTime`. Check: Playwright with `timezoneId` Pacific/Auckland over the four dates above, asserting DTEND is DTSTART plus the span in days, DTSTAMP present, file ends in CRLF. Red-proof: put back `toISOString()` and watch 4 of 4 Auckland cases fail (this audit's failing state).
2. **(a) Month grid in the first viewport in the default look.** Fold or move Past due and No date yet below the grid. Check: `[data-cal-month]` bottom at most `innerHeight` at 1440x900, 820x1180, 390x844, 360x780 with the 17-late seed. Red-proof: today's order fails all five (463 to 881 px over).
3. **(a) Arrow-key movement and one tab stop on the grid** (roving tabindex), and a cell label that says what is on the day. Check: ArrowRight moves `document.activeElement.dataset.date` by one, PageDown by a month, tabbable cells equal 1, label contains the first item's name. Red-proof: today's grid (35 stops, arrows no-op).
4. **(b) Flights and lodging on the calendar.** Decide whether a flight's depart and arrive date and a lodging stay belong on the host calendar and in the .ics. If yes, it is (a): add readers in `planCalendar.js` and check that the seeded 12/18 flight and 12/18 to 12/21 stay are in the cell label and the file. Red-proof: today (absent).
5. **(a) Today without color, 44px cells at 360, and the small controls.** A mark on today's cell (weight, shape or label), cells at least 44 wide at 360, "Or download a one-time copy" 44px, reminders lead keys, Cancel and Save, dial beads. Check: computed style differs between today and plain on a non-color property; every control in `[data-calendar]`, the foot, and the dialogs measures 44px. Red-proof: today's 42px cells and 24px link.

Further (a), unranked: cell borders at 3:1 or replaced by a non-border cue (1.1 to 1.2:1 now); byte-aware `fold` in `planCalendar.js` (check: no physical line over 75 octets with accented and curly text); carry an own date's note into the feed; first Escape in the Add sheet's text field closes it or says why not; keep the host's selected day visible after a depth-look landscape to portrait turn; add the Day reminders row to the depth look; the 4.16:1 "hasn't arrived" text.

Further (b): is the default look or `?neu=1` the ship target (it decides which findings are real today); should the guest file say the event's time zone, or float; whether a past date should be accepted; where a time zone label belongs for a trip.

(c) Real people: an actual iPhone and iPad in Safari (the guest invite's `data:` .ics link download, "Add All", Google subscribe and Apple's "Remove Alerts"), the real date pickers, VoiceOver and TalkBack on the grid, real travel across zones, a real host adding dates, a real iPad rotation.

## What I could not verify

- WebKit and real Safari: Chromium only. No iPhone, no iPad. `data:` .ics links in iOS Safari are untested.
- Screen readers: names read from the DOM only.
- Real time zones: browser time-zone emulation only (Chromium `timezoneId`).
- The Date & time part page at phone widths (the harness could not open it), and the depth-look day sheet beyond one desktop capture.
- Contrast on dialogs and the invite paper (measurement artifacts); focus ring contrast; the invite screenshots (`invite-*-before-reply.png` and `*-calchoices.png`) were taken mid reveal and the one I opened was blank, so the invite's look is NOT seen by eye.
- A dialog's inner scroll position across rotation; the 12 other date inputs (S11); the legacy app (S9) beyond reading the code; the subscription feed against a real calendar app.
- Screenshots I opened: `cal-def-phone-390x844-month`, `cal-def-ipad-820x1180-month`, `cal-neu-desktop-1440x900-month`, `add-def-phone-390x844-sheet`, `rotate-def-820to1180`, `day-def-phone-390x844`, `invite-phone-390x844-calchoices`. The rest are saved in `hostv2/review-artifacts/calendar-audit/` and were not opened.

## Files

`hostv2/review-artifacts/calendar-audit/`: screenshots, `measurements.json` (all numbers above), `sample-host-plan.ics`, `sample-day-reminders.ics`.
