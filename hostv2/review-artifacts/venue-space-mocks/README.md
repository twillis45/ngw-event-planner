# Venue page and Space sheet: one fact, one home (mocks only)

No app code changed. Every PNG is the real built app (`?neu=1`, made-up data, `@example.com`) screenshotted by Playwright. "Mock" images are the live DOM rewritten with the app's own classes and tokens (`neu-dt-row`, `nsp-row`, `nsp-state`, `nsp-group`, `nsp-hero`, `nsp-next`). The generator is throwaway and is not committed. `measurements.json` holds every number below.

## What the design-canvas board intended (Venue and Space artboards only)

- Venue (VN4): the hero is the place name only. Four rows with short subs that do not restate anything: Where ("A private home · our place"), The address ("Town set — prices, weather and the rain plan read from it"; the street is never printed), The space and access, Booked. Then "The place notes". VN7 puts "Change the place" in the ⋯ sheet.
- Space (SS1, BX-space-D): hero is the seat count; doors for What to bring (5 still needed), Who's helping (2), Borrowed (0 of 2 back). No place checks, dates, destination, indoors/outside or decor rows.

## What the app draws now

- Venue: the hero is the whole typed string. A maps link repeats the address. "Where" prints "A venue · <full string>". "The address" prints "<town> · <street>".
- Space: leads with a place hero ("6 of 6 set") and six place rows, then Indoors/outside, Destination event, Dates, Decor, Seating, What to bring (5 inline rows), Borrowed (inline form plus a sentence restating the items), Who's helping. About 2,580px tall at 390 (3 screens). The 12/15 rebuild added the place block and the other-page rows beyond the board.

## Inventory: where each fact is stated now, and its single home

| Fact | Stated now | Single home |
|---|---|---|
| Venue name | Venue hero; Where row; Space "Venue / location" | Venue hero |
| Street address | Venue hero (single string); maps link; Address row; Space "Venue / location" (twice); "Guest arrival" row | Venue hero (name line plus one address link) |
| Kind (home or venue) | Where row | Where row |
| Town and "weather read from it" | Address row | Address row, status only |
| Parking, rain, contact, rules, load-in | Space rows; Venue "Check the space" | Venue > "The space and access" |
| Indoors or outside | Space sheet | Venue > "The space and access" |
| Destination event | Space sheet | Venue "Change the place" (⋯) |
| Dates, your days | Space sheet; Date & time | Date & time |
| Decor, cleanup, rentals | Space sheet; part page | Food, drinks & supplies |
| Rain plan | Space row; risks pane | Rain backup row on Venue > space and access |
| Seating (tables) | Space sheet; Who sits where | Space shows result and stepper; Seats page owns the plan |
| What to bring, Borrowed, Helpers | Space sheet | Space |
| Booked | Venue row and ask | Venue |
| Place status count | Venue "All set"; Space "6 of 6 set" | Venue only |

## The recommended option

- Venue: the hero is the only place the address appears. "Where" and "The address" become status rows (Set, one action) with subs that do not restate the place. Same four rows, same layout.
- Space: keeps Seating, one door row for What to bring, Who's helping, Borrowed (0 of 2 back, neutral "Not back"). Drops the place block, Indoors/outside, Destination, Dates, Decor, the inline borrowed form and the restating sentence. Hero says what is still needed and offers one "Next" key.
- Sketch (390 only): Venue > "The space and access", the new home for the four place checks and Indoors/outside. It is a sketch to show the moved content fits; it has a flaw (the Indoors/outside label is squeezed by the segmented control).

## Measured (script, not by eye). Current vs mock

| Measure | Venue 390 | Venue 1440 | Space 390 | Space 1440 |
|---|---|---|---|---|
| Venue name on screen | 2 vs 1 | 2 vs 1 | 1 vs 0 | 1 vs 0 |
| Address on screen | 4 vs 1 | 4 vs 1 | 2 vs 0 | 2 vs 0 |
| Rows | 4 vs 4 | 4 vs 4 | 21 vs 8 | 21 vs 8 |
| Scroll height (screens) | 1.03 vs 1.0 | 0.87 vs 0.76 | 3.06 vs 1.63 | 2.56 vs 1.49 |
| Controls under 44px | 0 vs 0 | 0 vs 0 | 0 vs 0 | 0 vs 0 |
| Rows under 52px | 0 vs 0 | 0 vs 0 | 3 vs 1 | 5 vs 1 |
| Smallest text (px) | 13 vs 13 | 13 vs 13 | 13.5 vs 13.5 | 13.5 vs 13.5 |
| Lowest contrast, dark | 6.19 vs 6.19 | 6.19 vs 6.19 | 5.33 vs 6.19 | 5.33 vs 6.19 |
| Lowest contrast, light | 4.97 vs 4.97 | 4.97 vs 4.97 | 4.99 vs 6.28 | 4.99 vs 6.28 |
| Sideways scroll | none | none | none | none |

820 results match this pattern (see `measurements.json`). Theme is proven per run: `data-theme` plus body background luminance (dark 0.0144, light 0.8122). Space 390 full-page height: about 2,581px current vs 1,373px mock. The access sketch has 5 rows, 0 controls under 44px, lowest contrast 4.99 (light).

## Departures from the board

- The board's Address sub reads "Town set — prices, weather and the rain plan read from it". The mock says "Weather and prices read from it" (shorter, fits one line at 390).
- The mock's Space matches the board's (no place checks); the app today does not.
- Where the board prints a name only, the mock also keeps one address link under the name, because the app's hero carries it today. Owner call.

## Owner decisions needed

1. Fold Where and The address into one row? That makes the path 3 lights instead of 4. Mocks keep 4.
2. Place-check editors and Indoors/outside need a new home on Venue (pushed "The space and access" view, sketched at 390 only). Today `a.space` opens the Space sheet for them.
3. The place count today splits 4 checks (space) and 2 (location, arrival). The mock treats location and arrival as covered by the Address row. Confirm.
4. `venueFor.name` must split name from address. Today one typed string becomes the whole hero.
5. A neutral "Not back" state for borrowed items.

## Uncertainties

- Mocks are DOM rewrites, not new components; real code may differ in spacing.
- Contrast is approximate where backgrounds are gradients.
- One Space row (the seating stepper) is 46px, below the 52px ideal but above the 44px floor.
- Only 390 was sketched for the access view.
- Unrelated, not fixed: `space-sheet.css` `.nsp-segkey[aria-pressed="true"]` uses an inset left bar, which UX_12 bans on shapes.
