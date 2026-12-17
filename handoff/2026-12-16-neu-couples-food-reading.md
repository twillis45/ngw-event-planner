## 12/16/2026 — neu-couples-food-reading: on a trip with no menu to plan, Food reads one way

Branch `neu-couples-food-reading` (from `neu-preview` at f952e4571). Owner rulings 12/16 (A, B, C). Unit: `hostv2/test/couplesFoodKey|PriceLine|Hero.test.mjs`. Rendered: `hostv2/e2e/couplesFoodReading.spec.mjs`. Captures: `hostv2/review-artifacts/couples-food-reading/`.

- **A. The key.** Cause: the Food path worded its menu step from the stay's meal service (`stayServes`, meals === 'all'), but a rental or hotel's open calls are also the stay's own (`stay_*`, from `stayFoodDecisionsFor`), so they read "Make the 3 menu calls". One owner: `src/lib/partPaths.js` (`menuCallsLabel`, the step label), now fed by `foodPathState.stayCalls` (every open call is a `stay_*` call). The Your plan row (`litKeyFor`) and the page read the same path, so both change. `stayServes` still gates only the Dietary needs row (unchanged).
- **B. The price line.** One place printed "Nothing is priced yet": the Food page lead in `hostv2/src/PartsKitV2.jsx` (the other hits are the budget copy and the shop bar, different sentences about spending). It now reads `tripFoodReading` through `foodLeadReading` (`src/lib/tripFood.js`): "Included in the stay." for all-inclusive and cruise, the estimate when there is one, nothing otherwise. A non-trip keeps its own line (`legacy`).
- **C. The hero.** `HostShellV2.jsx` built `heroes.food` and returned `{ figure: '—' }` when `tripFoodReading` was `notSet`; `PartsKitV2` printed it in a 40px heading (`.neu-vp-fig`). It now returns null, so no hero figure. Rows keep their dash ("The shopping list — · Which meals are cooked in?", "Food across the trip —").
- Superseded tests: `couplesLeftovers.test.mjs` (a hotel and a rental keep "The menu") and `e2e/couplesLeftovers.spec.mjs` (`hero === '—'`) pinned the old behavior; both now pin the ruling.
- What's new: one entry (3 bullets).

Open: cabin, family, hostel, mix and day-trip stays also read "Answer the N stay questions" now (same cause; the owner named four stays, the rule is "no menu to plan"). Whether the Food path's "Dietary needs" row should stay on a rental or hotel is not ruled; unchanged.
