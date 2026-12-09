## December 9, 2026: the depth look, P2 the Day dial and P3 the calendar rail (branch `neu-p2-day-dial`, stacked on #554, not merged)

Owner, 4:41 AM: build from the approved boards, not restyled screens. P2 and P3 were approved on 12/8 and never built until now. Phase 4 (#555) is closed for the same reason; the invite and the trip get built from IV and TR.
- **P2, the Day dial** (`NeuDayDial.jsx`, `dialDots` in `neuMode.js`), behind `?neu=1` on The Day, above the walk-through:
  - The day's moments sit around a raised ring, using the same run of show and the same `dayIdx` as the walk-through, so the dial and the walk-through can never show different moments.
  - The current moment is lit. Ticked moments are done (the `rosDone` ledger). On the live day, passed and unticked moments are behind (amber). Untimed moments are penciled (dashed).
  - The middle is a carved well: "time · N of M", the moment's name, and whose it is.
  - Tap a dot, or use Earlier/Later (chevron glyphs, 44px targets).
- **P3, the calendar rail = C4** (`NeuCalendarRail.jsx`, `railBeads`), behind `?neu=1` on top of the Calendar:
  - One carved rail where distance is time: done is one bead, today carries the LED and "N late", each coming day shows its first step and "+ N more", and the day itself is the lit bead.
  - Nearer days get more room (position √(days/span)), and beads never overlap.
  - A bead opens its day in the Month view.
  - It reads `planCalendar`'s items, so it matches the checklist. It carries its own `data-neu`, since sheets may render outside the shell root.
- **Styles** in `neu-money.css`. Tests: `theDayDialTurnsTheDay.test.mjs`, `theCalendarIsOneRail.test.mjs`. The pure functions were run by hand with node. Nothing was rendered.

