## December 15, 2026 (evening): next-through, one shared recipe for "swipe or click to the next item" (branch `neu-next-through`)

**Owner ask 7:20 PM:** guest lists should be swipe or click through to next; find where else.

- **Audit:** `docs/audits/2026-12-15_NEXT_THROUGH.md` (inventory by open model, payoff in taps, ranked list tagged (a) code, (b) owner, (c) real device, edge-case rules, "Adopt in Guests").
- **Built:** `hostv2/src/nextThrough.js` (pure rules, unit tests in `hostv2/test/nextThroughRules.test.mjs`), `useSiblingNav.js` (hook), `SiblingNav.jsx` + `neu-sibnav.css`. No new dependency. The swipe distance is the kit's `STEP_PX`; the slide runs from `--ms-enter`.
- **Applied to:** the shopping line sheet (its private touch code removed) and the calendar step sheet (Today list rows). Specs: `hostv2/e2e/nextThroughShopping.spec.mjs`, `nextThroughCalendarStep.spec.mjs` (shared checks in `e2e/_nextThrough.mjs`, touch in `e2e/_swipe.mjs`).
- **Trap:** `siblingNav.js` and `SiblingNav.jsx` collide when imported without an extension on a case-insensitive disk (the build resolved the .js). The rules module is `nextThrough.js` for that reason.
- **Guests builder:** take the four files from `origin/neu-next-through`; the exact props and the head placement are in the doc under "Adopt in Guests".
- **Not verified:** a real touch device, VoiceOver, the iOS edge back-swipe.
