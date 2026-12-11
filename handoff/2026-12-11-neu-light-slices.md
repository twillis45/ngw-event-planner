## 2026-12-11 · neu-light-slices

- Light only (`data-neu-light` on the shell): plates, keys, wells, the lit key and sheet tops take the light canvas recipe with both rims. Later depth-look rules in neu-states.css had re-tuned these for dark and dropped the rims, so light slices (Food, Venue, Date, Space, Guests, Your plan) had lost them.
- Dark untouched. Colours stay tokens. Test: `theLightSlicesWearTheCanvasSurface`.
- Not yet: element rules that write their own shadow lists (neu-dial.css, parts of neu-money/vendorcard) still skip the tokens.
