## 2026-12-09 · neu-cal-months · Pinch to months (canvas CA3, ?neu=1)

- Owner's list item 4. The calendar rail folds to weeks under their months on a two-finger pinch (spread to go back); a Months / Days key does the same for one finger and keyboards.
- `neuMode.railMonths(items, today, eventDate)`: weeks (Mon start) grouped by month; the event day stands alone; counts, done, this week from the items. A deeper, wider well means more is due.
- Built on #583 (calendar CA1). Test: `hostv2/test/pinchToMonths.test.mjs`.
