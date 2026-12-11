## 2026-12-11 · neu-runway-words

- Owner screenshot 05:16 (watch party a day out, "What is this asking?"): the runway between Today and Tomorrow said "4 this week".
- `planRunwayLine`: when the day is inside the week, the line counts steps and names the day ("4 steps before tomorrow", "1 step left today", "3 steps before the day"). Further out it is unchanged.
- Behind `?neu=1`, a day out (`data-runway-near`) the groove and its ends step aside; the line carries a chevron because the strip opens the checklist.
- Watch-party beer note: "Plan 2 drinks a guest in the first hour, then 1 an hour — what caterers buy for."
- Test: `src/lib/__tests__/theRunwayADayOutNamesTheDay.test.js` (4 checks).
- Based on `neu-calmer-order` (the runway line's current shape lives there).

- Follow-up (owner 12/11 5:46, "where is this taking me and what do you want me to do?" over the beer card): a drinks buy now reads "Get the drinks." (food and drinks: "Get the food and drinks."), not "Get the food.". The key still opens the shopping list at that line. The Watch Party beer note leads with the job: "Buy 4 a guest for a 3-hour game, 5 if it runs 4 hours. Caterers plan 2 the first hour, then 1 an hour." Pinned by src/lib/__tests__/aDrinksBuySaysDrinks.test.js.
