# #400 + #407 group B part pages — live f0346e0b (first seen 1:18 PM EST, Dec 1, 2026)

New behind ?parts=new: Date & time, Space, seats & helpers, and Who sits where (#407: its empty headline comes from
lib/sectionHeadlines). Probe: parts-367.cjs with ONLY=date,space,seating at 390/1194/1440/1920, ?parts=new with and
without shell=new, on a made-up plan (12 guests, 30 days out) and the built-in sample. Signed out, writes aborted.

## Result: 47/48 pass, no page errors, no sideways scroll
- Space, seats & helpers: path is The place · Tables · What to bring. "What to bring" is lit first and the action is
  "Get the plates" ("Still to get: plates, glasses, flatware and 2 more."). Rows: Who's helping, The place (6 to check,
  checked on Venue), Dates, Tables (set on Who sits where), and Decor, cleanup and rentals.
- Who sits where (sample): "Seated so far 0 of 2", 1 table, Tables ± stepper, "Still need a seat: Denise & Ray, The Okafors".
  Path is Tables · Seated, with Seated lit. The top-bar action reads "Open seating" (stepTarget) and opens the seating sheet.
- Date & time: made-up plan "Start to finish 2 of 2 done" with no action (right: nothing left); the sample has an open step.
  Opens from the header date button on the default shell, and from the side list under shell=new from 1194.
- From 1440 the path stands as its own column beside the page (pathAside), as with Food, Venue and Money.

## The 1 miss
- ~~Date & time can't be reached at 390 under shell=new~~ — withdrawn (probe miss): it is the first row of the phone's
  Your plan tab ([data-yp-part="datetime"]); parts-367 now matches that row and opens it (95c7da3a/parts-390new, 9/9).

## Probe changes (not app findings)
- Group B lights its step by its own priority (partPathsB .order: "What to bring" before The place, "Seated" before
  Tables), so the "first open step is lit" rule is waived for space and seating.
- Date & time opens from the header date button on the default shell.
- A finished page may have no action.

## Still open (from before)
- 1920: an empty band right of the page and path columns (see the seating screenshot at 1920).
