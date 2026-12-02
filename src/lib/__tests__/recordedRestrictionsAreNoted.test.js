// ─── RECORDED RESTRICTIONS ARE DIETARY NEEDS NOTED (flip triage, 12/2/2026) ──
//
// On the food part page a host recorded "Vegetarian" and "Nut allergy" on the
// crab feast's dietary chips, and the page's Dietary needs step still read
// "Not noted yet". Decision relayed 12/2/2026: the step asks whether dietary
// needs are noted, and named restrictions she recorded are. Leaving it open
// nags her and contradicts the page.
//
// The STEP, not the shopping gate. theChipsReachTheSpread's negative control
// holds that chips do not resolve the gate (dietaryResolved means the host went
// guest by guest), so dietaryNoted is unchanged and the gate stays shut on
// chips alone; that conflict is escalated, not decided here. And apart from
// nobodyCountsAsNoted's ruling, a single "how many" answer ("One or two needs")
// is not a recorded restriction.
import { dietaryNoted, playbookFoodPlan } from '../playbooks';
import { foodPathState, FOOD_PART } from '../partPaths';
import { partPath } from '../partPath';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

const foodStep = (ev) => partPath(FOOD_PART, foodPathState(ev, null), {}).steps.find((x) => x.k === 'diet');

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

test('a recorded list of named restrictions marks the food page step done', () => {
  const s = foodPathState(crab({ dietary: ['Vegetarian', 'Nut allergy'] }), null);
  expect(s.dietPicked).toBe('Vegetarian, Nut allergy');
  expect(foodStep(crab({ dietary: ['Vegetarian', 'Nut allergy'] })).state).toBe('done');
});

test('one restriction recorded marks it done too', () => {
  expect(foodStep(crab({ dietary: ['Shellfish'] })).state).toBe('done');
});

test('an emptied list claims nothing', () => {
  expect(foodPathState(crab({ dietary: [] }), null).dietPicked).toBe('');
  expect(foodStep(crab({ dietary: [] })).state).not.toBe('done');
});

test('NEGATIVE CONTROL: the shopping gate is not this; chips alone leave it shut', () => {
  expect(dietaryNoted(crab({ dietary: ['Vegetarian', 'Nut allergy'] }))).toBe(false);
  expect(playbookFoodPlan(crab({ dietary: ['Vegetarian', 'Nut allergy'] })).dietaryResolved).toBe(false);
});
