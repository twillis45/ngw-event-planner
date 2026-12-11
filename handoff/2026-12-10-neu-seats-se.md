## 2026-12-10 — neu-seats-se: Who sits where as round tables and tokens (canvas SE1, SE2, SE6)

Branch `neu-seats-se`. Behind `?neu=1` only; the page off the flag is unchanged.

- New `hostv2/src/NeuSeats.jsx` + `neu-seats.css` (imported from `neu.css`): each table is a carved circle with its seat tokens around it (initials, "+1" for a party's extra people), an empty pressed ring per open seat where the app has a seat count (`seatsForTable`: declared type, host number or room seats), the unseated as a token tray ("Still need a seat · N", four shown and "+N more" to the sheet), the table count as − / + keys. Tap a name, then a table, to seat or move; a seated name offers "Put X back in the tray".
- Tokens reuse the Guests room's (`Token`, `initials`, `tokLabel`, `firstOf` now exported from `NeuGuests.jsx`).
- `SeatingPartPage.jsx` renders NeuSeats in place of the stepper and list rows when `neuIsOn()`. `HostShellV2.jsx` adds `a.seatGuest(id, tableNumber)` and `a.unseatGuest(id)` (the sheet's own `seatGuestAt` / `unseatGuest`, same toast + Undo).
- Test: `hostv2/test/seatsAreTablesAndTokens.test.mjs` (`node --test`).
- Not built (no data or another owner): drag a token, SE3 one-table detail with diets and easy-access picks, SE4 floor plan restyle (still the sheet), SE5 four-key sheet, SE6 "Keep households together" toggle (engine `autoAssignByGroup` does not keep households; the canvas itself says "Needs building"), SE2's Undo/Done card (the page's toast carries Undo).
- Trap: the sample has one table and five seated guests, so the page shows its done card; use − / + and "Put back in the tray" to see the tray.
