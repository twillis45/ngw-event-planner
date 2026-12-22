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

// THE OPEN MEALS STAY ON THE STEP (flip triage, 12/2/2026; the old sheet's
// Dietary needs row, owner 11/24/2026): while guests have not named a meal the
// step says how many, and it is not done, whatever else was recorded.
const withMeals = (picks, named, total) => ({
  ...crab(picks), guestMode: 'list',
  guests: Array.from({ length: total }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes', ...(i < named ? { meal: 'Standard' } : null) })),
});

// SUPERSEDED 12/15/2026 (owner: "default guests to standard meal"): a guest with no pick eats Standard, so no
// meal is open and nothing is said about guests who haven't picked. Recorded restrictions mark it done.
test('guests with no meal pick are Standard: nothing is said about them, and the step is not held open', () => {
  const ev = withMeals({ dietary: ['Vegetarian'] }, 4, 12); ev.allergiesNoted = true;   // diets recorded AND the allergies answered (12/22/2026)
  expect(foodStep(ev).val).not.toMatch(/haven.t picked a meal/);
  expect(foodStep(ev).state).toBe('done');
});

test('every meal named: nothing unanswered is said, and recorded restrictions mark it done', () => {
  const ev = withMeals({ dietary: ['Vegetarian'] }, 12, 12); ev.allergiesNoted = true;
  expect(foodStep(ev).val).not.toMatch(/unanswered/);
  expect(foodStep(ev).state).toBe('done');
});

test('diets recorded with the Allergies call open: the step is not done, and says so (12/22/2026)', () => {
  const ev = crab({ dietary: ['Vegetarian'] });
  expect(foodStep(ev).state).not.toBe('done');
  expect(foodStep(ev).val).toMatch(/Allergies still open/);
});
