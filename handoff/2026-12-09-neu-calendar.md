## 2026-12-09 · neu-calendar — the calendar in the depth look (?neu=1)

Owner screenshot 12/9 13:09: the picked "Month" circled; "collapse" on Past due; "red looks weird" on the late dates.

- `CalendarSheet.jsx` (neu only): Past due folds to "Past due · N" with a chevron key; the list opens on tap. Default look unchanged.
- `neu.css`: the view switch is a carved well with the picked key raised; late dates are ink with one amber LED on the heading; month-grid late rings are smaller LED-amber so three and "+N" fit in a day.
- Test: `hostv2/test/theDepthLookCalendar.test.mjs`.
- Owner screenshot 12/9 13:10 ("does this match the cal screens we created on canvas?"): the rail now reads like CA1. Height follows its beads (84px each, no fixed 440px), the date is the small line and what is due the line you read, late is ink with one LED, and the big "N late" headline is hidden behind the flag (the rail says it once). The rail counts late by the checklist's overdue flag, so it matches Past due (it said 11 against the headline's 10). Still different from the canvas: the Today/Week/Month toggles remain until pinch-to-months (CA3) is built.
- Owner screenshot 12/9 13:32 ("doesn't move"; "4 steps done" printed over "Today"): the rail moves. A raised knob with the LED sits on today; drag it (or anywhere on the carved track) and it rides the finger, the nearest day stands out with a 5ms tick as you pass it, and letting go opens that day below. Rows never overlap: \`railLayout\` (neuMode.js) keeps each at least 64px below the last and sizes the rail to fit. Reduced motion: the knob jumps.
