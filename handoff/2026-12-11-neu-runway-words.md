## 2026-12-11 · neu-runway-words

- Owner screenshot 05:16 (watch party a day out, "What is this asking?"): the runway between Today and Tomorrow said "4 this week".
- `planRunwayLine`: when the day is inside the week, the line counts steps and names the day ("4 steps before tomorrow", "1 step left today", "3 steps before the day"). Further out it is unchanged.
- Behind `?neu=1`, a day out (`data-runway-near`) the groove and its ends step aside; the line carries a chevron because the strip opens the checklist.
- Watch-party beer note: "Plan 2 drinks a guest in the first hour, then 1 an hour — what caterers buy for."
- Test: `src/lib/__tests__/theRunwayADayOutNamesTheDay.test.js` (4 checks).
- Based on `neu-calmer-order` (the runway line's current shape lives there).
