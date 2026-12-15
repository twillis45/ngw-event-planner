## 2026-12-15 · neu-seat-drag (branch `neu-seat-drag`, preview only, not on main)

- Fix: dragging a name onto a table now seats them on the Seats page (tray tokens to drawn tables and floor pucks) and in the sheet's List view. One drop marker (`data-seat-drop`, `src/seatNameDrag.jsx`), one write (`seatGuestAt` in `HostShellV2`). Pointer events, so mouse and finger share a path.
- Behavior change to confirm: a table with a known seat count and no seat open now refuses a name, tap or drag, with a toast. Before, it allowed "Over by N".
- Copy: the Seats page hint names both roads, "Drag a name onto a table, or tap a name, then a table." `twoPaneFlowsB` expected string updated to match.
- Test: `e2e/draggingANameToATable.spec.mjs` (32 cases, mouse and CDP touch, four sizes, dark and light). Added to `SELF_PINNED`.
- Record: `docs/audits/2026-12-15_SEAT_DRAG.md`.
