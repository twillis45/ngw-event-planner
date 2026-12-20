// ─── THE MEALS UNANSWERED ARE COUNTED ONCE (owner, 11/24/2026) ────────────────
// The food page's "Dietary needs" row lost its "N meals unanswered" when the
// estimate card's chip was dropped (0a5dc641, "one food page"); the row could
// read "none yet" while guests still had no meal pick. The count comes back,
// from the tally the estimate card already kept (guest.meal, the field RSVPs,
// CSV imports and the per-guest meal edit write), now one function both read.
// The row's words are measured in hostv2/e2e/theBoardPackageFollowUps.spec.mjs.
const { mealTally } = require('../dietRows');

const g = (meal) => ({ name: 'Guest', rsvp: 'Yes', ...(meal === undefined ? null : { meal }) });

// SUPERSEDED 12/15/2026 (owner: "default guests to standard meal"): a guest with no pick eats Standard, so
// nobody is unanswered and the meals add up to the guests. Old expectation: Standard 2, unanswered 3.
test('counts each meal; a guest with no pick is Standard, so nobody is unanswered', () => {
  const t = mealTally({ guests: [g('Standard'), g('Vegetarian'), g('Standard'), g(), g(''), g('—')] });
  expect(t.counts).toEqual({ Standard: 5, Vegetarian: 1 });
  expect(t.answered).toBe(6);
  expect(t.unanswered).toBe(0);
});

test('with no answers at all every guest is Standard (no invented gap)', () => {
  expect(mealTally({ guests: [g(), g(), g()] })).toEqual({ counts: { Standard: 3 }, answered: 3, unanswered: 0 });
  expect(mealTally({})).toEqual({ counts: {}, answered: 0, unanswered: 0 });
  expect(mealTally(null)).toEqual({ counts: {}, answered: 0, unanswered: 0 });
});
