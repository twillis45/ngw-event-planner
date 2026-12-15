# The seat ask has a door (2026-12-15)

Builder record, branch `neu-seat-dead-end`. Not scored.

## The report

Owner, live preview, depth look, desktop 1440: the Next step hero read "Seat your guests." over "1 confirmed guest still needs a seat" and "0 of 1 confirmed guests are seated", with a headcount stepper (- 25 +, "guests") and chips. No control took the host to Seats. Standing rule: no dead ends, and the hero must be honest with the rest of the screen.

## Cause

The seating raise (`surfaceRegistry`, id `seating`) is domain `guests` and authors its own ask, "Seat your guests." The hero's in-place editor is chosen by `editorKindFor` (`src/lib/heroEditor.js`), and `DOMAIN_EDITORS.guests` answered `'guests'` for every guests ask, so this one drew the headcount editor. In a roster event that editor has no key (its "Lock N in" is count mode only). The ask said seat; the control said how many.

## Fix

`editorKindFor` returns no editor for the seating raise (`isSeatingAsk`: `surface === 'seating'`, or route tab Seating in the guests domain). An ask with no editor wears the routed lit key, so the hero shows "Open seating", which opens the existing Who sits where sheet on the unseated guest. No new surface, no new key style.

## Proof

`hostv2/e2e/theSeatAskHasADoor.spec.mjs`
- Seat cells, 1440x900, 1180x820, 820x1180, 390x844, dark and light (8): the hero says someone needs a seat; one `.cta` names Seat; at least 44px; exactly one lit key; pressed, the sheet "Who sits where" opens with the guest listed; Done returns to Next step.
- Red first: before the fix the 1440 dark cell failed with the hero's controls being only Fewer guests, More guests and the chips 20 / 40 / 80. Green after (28 of 28 in the file).
- Sweep (20 cells, 10 ask shapes at 1440 and 390): budget, headcount (count mode), venue, a food decision, seating, and the five typed plans. Each hero must carry at least one control that is not a stepper or chip, and one at least 44px tall.

## One source (coordinator, 12/15/2026)

- The door adds no third way to open seating. The hero key presses `onCta` with the raise's route `{ tab: 'Seating', guestId }`; `resolveRoute` returns `{ kind: 'seating', focus }` and the shell calls `setSheet({ kind: 'seating' })`, the same sheet the rail's Seats tile, the Plan page's Seats tile and the "Who sits where" row open.
- The key's words come from the existing shared map in `src/lib/stepTarget.js` ("Open seating"); the rail's one-word "Seats" comes from `neuMode.js`. Nothing new was authored.
- The count text ("N confirmed guests still need seats", "x of N confirmed guests are seated") is the seating raise's `title` and `why`, built from `buildSeatingPlan(event)`, the plan the Seats part reads. The spec asserts the hero's N equals the number of unseated guests the Seats sheet lists (3 confirmed, 5 Maybes not counted).
- Ask-to-part mapping this relies on, for the Plan page's next-up tile: the ask's `surface` is `seating` (route tab `Seating`, domain `guests`); `isSeatingAsk(a)` in `src/lib/heroEditor.js` names it. Part: Who sits where (key label Seats). The Plan page tiles were not touched.

## Other dead-end asks found

None in the shapes seeded. Not seeded, so not proven: the other ask kinds that route by `route.tab` (vendor, lodging, travel, rain, diet, lock count), and asks over a late checklist step.

## Noticed, not changed

- On a narrow screen (820 and 390) the Who sits where sheet has a Back that reads "Back to all sections" and lands on the All sections list, not Next step, when the sheet was opened from the hero. Done does return to Next step. A host who presses Back lands somewhere they did not come from.
- The quiet "Rather track who's coming by name?" link in the headcount editor is 17px tall; it is a secondary text link, so the sweep does not count it as the door.

## Not verified

Real devices, WebKit, VoiceOver, signed-in, and the live preview (only the local e2e build).
