// ─── RECORDED RESTRICTIONS ARE DIETARY NEEDS NOTED (flip triage, 12/2/2026) ──
//
// On the food part page a host recorded "Vegetarian" and "Nut allergy" on the
// crab feast's dietary chips, and the page's Dietary needs step still read
// "Not noted yet": dietaryNoted heard only "Nobody" (nobodyCountsAsNoted) and
// the headcount note. Owner-standing-rule decision, relayed 12/2/2026: the step
// asks whether dietary needs are noted, and named restrictions she recorded
// are noted. Leaving it open nags her and contradicts the page.
//
// Kept apart from nobodyCountsAsNoted's ruling: a single "how many" answer
// ("One or two needs — adjust dishes and label them") still is not noted, the
// host still owes who. Only a recorded list of named restrictions counts.
import { dietaryNoted, playbookFoodPlan } from '../playbooks';
import { foodPathState } from '../partPaths';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const crab = (picks) => ({
  id: 'restrictions-crab', name: 'Crab feast', type: 'Crab Feast', date: daysFromNow(21),
  guestMode: 'count', guestCount: 18, guestCountLocked: true, totalBudget: 1200,
  guests: [], vendors: [], budget: [], timeline: [], createdAt: new Date().toISOString(),
  foodChoices: picks,
});

test('PREMISE: with nothing recorded, dietary needs are not noted', () => {
  expect(dietaryNoted(crab({}))).toBe(false);
});

test('a recorded list of named restrictions is dietary needs noted', () => {
  expect(dietaryNoted(crab({ dietary: ['Vegetarian', 'Nut allergy'] }))).toBe(true);
});

test('one restriction recorded is noted too', () => {
  expect(dietaryNoted(crab({ dietary: ['Shellfish'] }))).toBe(true);
});

test('an emptied list claims nothing', () => {
  expect(dietaryNoted(crab({ dietary: [] }))).toBe(false);
});

test('the shopping list unlocks on it: the dietary gate reads resolved', () => {
  expect(playbookFoodPlan(crab({})).dietaryResolved).toBe(false);
  expect(playbookFoodPlan(crab({ dietary: ['Vegetarian', 'Nut allergy'] })).dietaryResolved).toBe(true);
});

test('the food page step is done and says what was recorded, word for word', () => {
  const s = foodPathState(crab({ dietary: ['Vegetarian', 'Nut allergy'] }), null);
  expect(s.dietNoted).toBe(true);
  expect(s.dietPicked).toBe('Vegetarian, Nut allergy');
});
