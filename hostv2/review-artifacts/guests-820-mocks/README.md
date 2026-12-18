# Guests at 820 (iPad portrait): audit and one recommended mock

Mocks only. No app code changed. `mock-*` PNGs are the app's own stylesheet, tokens and classes, rendered in the built app with the Guests markup swapped for the recommended layout. `current-*` are the app as it is. Made-up data. Numbers: `measurements.json`.

## What is wrong now at 820
- Guests uses the old kit page ("Your guests, start to finish", seats, accordion groups), not the depth look. The depth look is chosen for phone and the 1024+ pair only; the 601-1023 layout falls through. Names above the fold with 25 guests: 0.
- Facts repeat: 10 coming three times, "3 maybe" twice, the reply-by date three times, "10 of 26 seats" against "of 25".
- The page is one plate with a dead 60px band and a hairline across its top.
- Filter on: one name visible. Select on: the bar sits outside the plate and the plate is cut short.
- Guest page: the last panel ends about 10px above the viewport bottom (read from the PNG, not scripted).
- Empty state: the Add a guest field is 30px tall.

## Recommended 820 layout
The 1024 pair without the sidebar: list plate left, detail plate right, equal columns. Changes from the 1024 pair: the lit key is in the top bar; the ring is the Coming key with three 52px filter keys beside it (each count said once); Your invite and Your answers sit in the right pane; the keyboard line is at the foot of the right pane; selecting turns the right pane into the selection panel and Done takes the bar's place; the guest page has room at its foot.

## 1024 landscape
Needs a change: the left plate is 313px, the ring head takes about 250px, and select mode leaves 2 names. Use the same selection panel and hide the ring while selecting.
