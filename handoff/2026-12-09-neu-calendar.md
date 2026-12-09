## 2026-12-09 · neu-calendar — the calendar in the depth look (?neu=1)

Owner screenshot 12/9 13:09: the picked "Month" circled; "collapse" on Past due; "red looks weird" on the late dates.

- `CalendarSheet.jsx` (neu only): Past due folds to "Past due · N" with a chevron key; the list opens on tap. Default look unchanged.
- `neu.css`: the view switch is a carved well with the picked key raised; late dates are ink with one amber LED on the heading; month-grid late rings are smaller LED-amber so three and "+N" fit in a day.
- Test: `hostv2/test/theDepthLookCalendar.test.mjs`.
