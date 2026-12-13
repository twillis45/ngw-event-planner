## 2026-12-10 neu-cal-flip: the calendar page flip (canvas FL2, ?neu=1)
- Switching the calendar rail between Days and Months (the key or a pinch) turns the view like a calendar page: rotateX around the top edge, 320ms (the board's pageFlip token), transform only so the rail never changes height. Reduced motion: a plain swap.
- FL2 gives the motion as tokens only (pageFlip 320, "dateMoved: calendar page flips 320"); there is no drawn flip, and the rail has no month-to-month paging, so only the Days/Months switch flips.
- Files: hostv2/src/NeuCalendarRail.jsx, hostv2/src/neu.css; test hostv2/test/calendarPageFlip.test.mjs (pinchToMonths.test.mjs updated for the shared switch).
