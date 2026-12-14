# Reference scan: desktop fare comparison (Getting here)

Date: 12/13/2026. Source: Mobbin, web, deep, two queries at limit 6 (12 screens examined, 7 distinct apps).
Question: how do the leaders lay out a desktop results list of 3-6 round-trip fares, where do sort and filter live, and how does a person choose one?
Prior scans checked first: none in `docs/audits/` covers desktop fare comparison.

## What our screen does today (measured at 1440x900, live preview)
- Fares are 225px-wide cards in a 3-up grid; the sort chips fill the fourth column as a 2x2 block of raised buttons.
- The primary action ("Use this one · Flights becomes $1,366") wraps to three lines and is the largest element on each card.
- "0 of 2" and "Compare" are the largest type on the screen; the fares' prices are smaller.
- The right third of the content area is empty; "What choosing changes" sits below the grid, off screen.

## The four structural properties the leaders share
Boards score against these columns, not against our last round.

1. **A fare is a row, not a card.** One full-width row per fare: itinerary on the left (times, a duration line with the stop marked on it, airline), price on the right, one action at the row's end. [Kiwi.com](https://mobbin.com/screens/2bf6f027-4e61-46cf-9dac-52c78e8aee5f) · [KAYAK](https://mobbin.com/screens/3b74537b-28a1-4f4e-9ab5-de943fecd95c) · [Expedia](https://mobbin.com/screens/aecae414-3aa5-4785-9faa-5431f809b66c) · [Navan](https://mobbin.com/screens/b003b9b5-81ab-4e62-9fa2-79f0cb51e8a3). No leader uses a multi-column card grid for itineraries.
2. **Sort is a tab strip that carries the answer.** Each tab shows its own best result under its name ("Cheapest $63 - 3h 07m"), so the strip is both control and summary. [Kiwi.com](https://mobbin.com/screens/2019656b-52d9-4591-9436-40961ceb585f) · [Navan](https://mobbin.com/screens/b003b9b5-81ab-4e62-9fa2-79f0cb51e8a3) · [KAYAK](https://mobbin.com/screens/3b74537b-28a1-4f4e-9ab5-de943fecd95c). The tabs are flat text with one underline, never raised buttons.
3. **Filters are quiet and never above the first fare as big controls.** Either a left sidebar (Kiwi, KAYAK, Expedia) or one row of small dropdown pills with a "Reset filters" link at the end (Navan, Perk). Active filters are summarized and clearable: Kiwi shows "2 filters active" with removable chips and "Clear Filters". [Perk](https://mobbin.com/screens/afa096e1-26c6-4d35-90f7-a0e98dbe9197) · [Navan](https://mobbin.com/screens/6593cb58-5d4f-43eb-9b25-573b6ee3e01c).
4. **One primary action per row, short, with the price beside it; detail opens in place or in a side sheet.** "Select" or "View Deal", never a sentence. Expedia opens the chosen fare in a right-hand panel with the full itinerary while the list stays visible. [Expedia detail panel](https://mobbin.com/screens/3becbbb8-ae01-4c24-8d85-4f09bc85db94).

Also seen, not adopted: fare-class columns (Navan, Perk, KAYAK Business) solve one itinerary sold at several prices; our fares are different itineraries, so rows win. Ads, banners and promo rails (Kiwi, KAYAK, Klook) are not wanted.

## Our decision
- **Follow** 1, 2, 3 and 4.
- **Diverge, on purpose:** the leaders sell the ticket; we plan the money. A persistent panel on the right shows "Flights in Your money" for the fare in focus, and the one "Use this one" action lives there once, not on every row. Rows get a short "Select" that focuses the row; the panel commits it.
- Filters for 3-6 fares: one slim row (sort tabs on the left, a single "Filters" pill and a "Reset" with a summary line on the right). A sidebar is too heavy for this few results.

## Why
Every leader keeps the fare list wide and dense and keeps controls visually quieter than the results. Our screen inverts both: loud controls, narrow cards. The one thing we do that they don't, showing what a fare does to the budget, needs a stable place, and the leaders' right rail is that place.

## Not verified
Mobbin shows stills, not behavior; nothing here says how any leader handles a paste-in fare or a fare that expired. Real-person testing is still owed.
