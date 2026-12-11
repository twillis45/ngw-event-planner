## 2026-12-11 · neu-light-slices

- Light only (`data-neu-light` on the shell): plates, keys, wells, the lit key and sheet tops take the light canvas recipe with both rims. Later depth-look rules in neu-states.css had re-tuned these for dark and dropped the rims, so light slices (Food, Venue, Date, Space, Guests, Your plan) had lost them.
- Dark untouched. Colours stay tokens. Test: `theLightSlicesWearTheCanvasSurface`.
- Not yet: element rules that write their own shadow lists (neu-dial.css, parts of neu-money/vendorcard) still skip the tokens.
- Follow-up (owner 05:36 "Yes"): the Day dial's ring and avatar and Money's well take the rims too, light only. Vendor and date rows already read the shared tokens; their remaining own shadows are status lights and hairlines, left as they are.

- Quiet Next step header (canvas NV1): on the phone, Next step shows the event name as a small muted line (13px), with the date line quiet below, so the step itself is the title. Your plan and other views keep the big name.
