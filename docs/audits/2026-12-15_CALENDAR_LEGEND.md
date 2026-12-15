# The Calendar has a legend (2026-12-15)

Builder record, branch `neu-calendar-legend`. Not scored.

Owner, 12/15/2026 10:09, screenshot of the Calendar month in the depth look, light, desktop: "yellow circles can't be read. cal needs a legend."

## What the month grid can show (read from code)

Renderer: `hostv2/src/CalendarSheet.jsx` (the month branch), marks from `monthDayMarks` in `src/lib/planCalendar.js`, styles in `styles.css`, `neu.css`, `neu-vp-day.css`. The rail, Week and Today views draw no marks of this kind; only the month grid does.

| State | Meaning | Trigger (code) | Visual (before) | Accessible name (before) |
|---|---|---|---|---|
| Late mark | A step that is open and whose day has passed. In the status words, late needs you. | An item with `overdue && !done` (`stepIsLate`, a vendor or money date before today, a send suggestion before today). Late sorts first, so it is never the one hidden in "+N". | Hollow amber ring, 9px, 1.3 stroke (`.cal-mlate`, `--neu-status-needs`) | None on the mark (`aria-hidden`); the cell label said "N late" |
| Due mark | An open step due on or after today | An open, non-event, non-"sent" item, not overdue | Grey dot, 6px (`.cal-mdot`, `--muted`) | None on the mark; the cell label gave the item count |
| "+N" | More than three open things that day | `open.length - 3` after the first three marks | Muted bold text (`.cal-more`) | None; the cell label gave the full count |
| Today | This day | `c.date === today` | Raised key (neu), steel border (base) | Not said in the cell label |
| The day | The event day (or a day of a multi-day event) | An `event` item on that date | Inset 2px ink ring, pill shape (`.has-event`) | Not said in the cell label |
| Picked | The day whose steps are listed below the grid | `c.date === picked` | Pressed in | `aria-pressed` |
| Other month | A day outside the shown month | `!c.inMonth` | Faint number | Same label |
| Done | Nothing is drawn. Done and "sent" rows make no mark. | `done` or `kind === 'sent'` | none | Counted in the cell label's item total |

Note on done: a done step draws no mark, and the cell's item count (`its.length`) includes done rows and the event day itself, so a day can say "3 items" with two marks. Not changed here; it is the count the Calendar has always read. Flagged below.

The one legend that existed was a wide-only line, `A dot is a step due that day; a ring is one that is late. Tap a day to see its steps.`, in muted 13px under the grid. It did not show on a phone and did not say what "+N", today or the ringed day mean.

## Measured before (e2e `theCalendarHasALegend.spec.mjs`, red on the unchanged preview)

Contrast of the mark against the well it sits on (WCAG 1.4.11 asks 3:1):

| | Light 1440 / 1180 | Light 820 / 390 | Dark 1440 / 1180 | Dark 820 / 390 |
|---|---|---|---|---|
| Late ring (amber `#F0A12E` stroke) | 1.64:1 | 1.75:1 | 7.84:1 | 7.57:1 |
| Due dot (`--muted`) | 6.28:1 | 6.28:1 | 6.19:1 | 6.19:1 |
| "+N" text | 5.89:1 | 6.28:1 | 6.41:1 | 6.19:1 |

So the owner's report is measured: in light the amber ring is under 2:1 and 9px, thin enough to read as a smudge. The grey dots already clear 3:1; what was missing for them is a word.

## What changed

1. **The late mark stays a ring (shape, so color is never alone) but is drawn two circles deep**: the amber core (`--neu-status-needs`, 2.4 of 16 units) over the same circle wider in the status ring token (`--neu-c-led-warn-ring`: `#B06400` in light, the amber itself in dark). That is the app's own rule for every amber light on the pale plate (neuTokens `$light` "(B)"). 14px where the cell has room (481px and up), 11px on a phone so three of them still fit a day. No new hex.
2. **One key under the month grid** (`MonthKey`, `[data-neu-cal-key]`): Late, Due, +N, Today, The day, each a swatch drawn by the grid's own class plus a word. It is a `role="group"` named "What the marks mean" with a tab stop. It replaces the old wide-only sentence, so it also shows on a phone, once the month is shown.
3. **The day cell's label** now says "today" and "the day" (the marks are `aria-hidden`, so these were silent): "Tuesday, December 15, today, 3 items".
4. **One source for the words**: `hostv2/src/statusLegend.js` (`STATUS`: Needs you / Next up / Done with their tokens; `CALENDAR_KEY`: the month's five entries). `neu-one-plan-list` was not on origin when this was built, so there was nothing to import. **That branch can adopt `STATUS` directly** (word and token per state) so amber means one thing on the plan tiles and in this key.

## Verification

See the handoff entry for run counts. Screenshots: `hostv2/review-shots/cal-legend/{light,dark}-{D,IL,IP,P}.png` (untracked, not committed).

## Not verified, and owner calls

- Real devices, VoiceOver and TalkBack, WebKit. The tab stop and the group name are measured in Chromium only.
- Non-neu (legacy) Calendar: the late mark is the new two-circle ring there too (its color falls back to the ring's own amber), but no key is drawn; the legacy look is out of scope.
- The old sentence's "Tap a day to see its steps" is gone with it. The picked-day list under the grid is the answer to a tap; say if you want the hint back as a sixth key line.
- **Owner call: late and "needs you" are one amber but two words.** In the key the late mark says "Late · needs you", the plan tiles' amber says "Needs you". Same state, the key carries both words. If you want one word everywhere, say which; it is a one-line change in `statusLegend.js`.
- **Owner call: the cell's item count includes done steps** while marks show only open ones, so "3 items" can sit over one dot. It was not changed (it would change a count the checklist and Week also read); propose "N open" if you want them to agree.

## One status table (follow-up, coordinator 12/15/2026)

`hostv2/src/statusLegend.js` `STATUS` is now the one table for needs (amber, "Needs you"), next (blue, "Next, what the plan does next"), open (grey, "Open, still to do") and done (green, "Done, pressed in"). `planDoors.js` `PLAN_STATES` reads its words, color names and notes from it, and the Calendar's late entry is `status: 'needs'` plus its own qualifier. Both screens' text is unchanged. Guard: `hostv2/test/theStatusWordsHaveOneSource.test.mjs` (each plan legend status equals its STATUS entry; the Calendar's late entry names a real status and says `STATUS.needs.word`; neither consumer, comments stripped, holds a status word literal). Red-proofed: a changed table word, a literal `'Needs you'` in `planDoors.js`, and a literal `needs you` in `CalendarSheet.jsx` each fail it.

Words that differ between the two screens today, each kept as is:
- Amber: the plan legend says "Needs you"; the Calendar key says "Late" with "needs you" after it. Same state, the Calendar adds the qualifier "Late".
- Grey: the plan legend says "Open, still to do"; the Calendar key says "Due, a step on its day" (its own word, not derived: Due is a step's day, not the status). The grey is the same status.
- Blue: only the plan legend shows it ("Next"). The earlier `STATUS.now` "Next up" was never shown and is gone.
- The plan legend's "The one you're looking at", the Calendar's "+N", "Today" and "The day" are not statuses and stay in their own files.
Pre-existing red, not from this change: `singleSourceRatchets` hexInCss (`neu.css` 7 to 9, `styles.css` 174 to 176) is red on origin/neu-preview before this follow-up.
