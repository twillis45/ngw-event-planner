## 2026-12-15 · neu-seat-dead-end · The seat ask has a door (?neu=1)

- Owner report: Next step hero "Seat your guests." had a headcount stepper and chips and no way to Seats.
- Cause: `editorKindFor` (src/lib/heroEditor.js) gave every domain-`guests` ask the headcount editor. Fix: `isSeatingAsk` returns no editor, so the hero wears the routed lit key "Open seating".
- Test: `hostv2/e2e/theSeatAskHasADoor.spec.mjs` (8 seat cells plus a 20-cell no-dead-end sweep); red before, 28 of 28 after. Registered in the SELF_PINNED list of playwright.config.mjs.
- Open: narrow-screen Back on the Seats sheet says "Back to all sections"; see docs/audits/2026-12-15_SEAT_DEAD_END.md.
