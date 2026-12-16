## Guests header + and ⋯ do nothing: root cause (neu-guests-r1, 12/15/2026)

Code evidence (browser red run queued behind other agents' slots; results follow in the audit doc):
- Where: `src/guestsKit/GuestsPage.jsx`. The two keys (`.pageacts .ic`, "Add names" and "More") only call `setSheet('add')` / `setSheet('more')`.
- Why nothing shows: the sheets those states draw (Add names, More about guests, nudge, lock, import) were rendered INSIDE `listPane`. On a wide screen in the depth look (`?neu=1`, `pairShows`) the left Replies plate shows a summary and renders `listEl` only after "Open the room" is pressed (`NeuGuestsPair`). The keys (in `chrome`, above the plates, exactly the strip in the owner's crop) set state; no element existed to render it. Both keys, every theme, mouse/keyboard/touch alike.
- Fix: sheets are their own element (`sheetsEl`) that the pair always draws. Spec: `hostv2/e2e/theGuestsHeaderKeysOpen.spec.mjs`.
