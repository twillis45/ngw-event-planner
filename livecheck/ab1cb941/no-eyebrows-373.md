# #373 "no eyebrows" — before (local 9b5ae836) vs after (live ab1cb941), 390/1194/1440/1920

## Finding: one ALL-CAPS label left, set by an inline style
- **Where:** the People page (`?people=1&guests=old`), at all 4 widths.
- **What:** "Get responses" (or "Invites") is still uppercase with .1em tracking.
- **Source:** an inline style at `hostv2/src/PeopleSurface.jsx:520`: `<div className="of" style={{ letterSpacing: '.1em', textTransform: 'uppercase' }}>`.
- **Why #373 missed it:** #373 removed stylesheet rules, so an inline style survives.
- **Before #373,** the "People" heading was caps too. It's fixed now.

## Clean: no caps, no wide tracking, no one-side stripes
- **Where everyone stays:** trip seed `livecheck/seeds/trip-lodging.json`, hostv2, all 4 widths.
- **People you're hiring:** the vendor sheet. The top row "Which market" is a plain row, aligned with the card below. Before and after are identical for this plan.
- **Guest detail:** Ada Pine, at all 4 widths.
- **Toast (toast-373):** the 4px left stripe is gone. The edge is now an even 1px all round, and the toast stays in the same position at every width, with and without ?shell=new.
  - 1440: bottom-right, 45px from the edge.
  - 1920: bottom-right of the app frame, which is capped at about 1580×900. That leaves an empty ~160px band at the bottom of a 1080 screen; this predates #373.
  - At 1920 the toast covers one row's chevron while it shows.

## Unchanged (section-check, before = after)
- Lodging: 3 presses, 0 errors (small 1 at 1440/1920).
- Vendors: 17/19 presses, small 2 at 390/1194 and 10 at 1440/1920.
- People: 35 presses, small 10 or 21.
- hostv4: no lodging or vendor plan row, the same as before.
- typescale: 0 caps on the main screens, before and after.

## Nit (not #373)
- The vendor card chip reads "Tasting(s) complete overdue (Nov 27)".
