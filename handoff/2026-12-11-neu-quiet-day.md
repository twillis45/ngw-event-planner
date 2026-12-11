## 2026-12-11 · neu-quiet-day

Owner, 12/11 3:44 AM: the Next step pane offered a day-of step ("Light the chimney…") as "Get ahead" the day before, with a bare rank "1".

- `src/CommandCenter.jsx`: nextUp items carry `daysBefore`; Tier 7 skips a day-of step (daysBefore 0) while the event is still days away.
- `hostv2/src/HostShellV2.jsx`: the quiet board names the day ("Nothing more until the day." / "Quiet until X."); the calm verdict reads "Everything before <Weekday> is handled."; `.idx` rank numerals hidden under `?neu=1`.
- Checked: selector run against the walked cookout at 12/11 03:44 — day-before steps (db 1) still offered, day-of steps (db 0) skipped. Build passes.
- Open: the walk can't reach the quiet board because "Get the food" loops on "Open the list" (shopping is owned by another session).
- `src/lib/doItForMe.js`: the day-before details note prints `placeLine` (the street rides along), never a bare "Our place". Pinned in `doItForMe.test.js`.
