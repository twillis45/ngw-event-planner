// THE DINNER PARTY MENU STEP (1/2/2027, Opus's recommendation, approved by the owner's standing rule): the diets call keeps asking until a meal
// type has its count; the menu waits on the allergies; the menu card is the shopping list said as a menu, never a second record.
import { playbookDecisionBoard, playbookFoodPlan, dietaryCountsToAsk } from '../playbooks';
import { menuCallOf } from '../heroEditor';
import { menuOnCard } from '../menuCard';

const ev = (over = {}) => ({ id: 'ev', type: 'Dinner Party', date: '2099-01-10', createdAt: '2098-10-01', guestMode: 'count', guestCount: 8, guestEstimate: 8, guestCountSource: 'host', guestCountLocked: true, guests: [], vendors: [], foodChoices: { help: 'Fully DIY', format: 'Family-style' }, ...over });
const ids = (rows) => (rows || []).map((r) => r.id);
const locked = (e) => ids(playbookDecisionBoard(e).locked);
const card = (e) => menuOnCard(e, playbookFoodPlan(e));

test('a vegetarian tick with no count leaves the diets call open, and adds no dish', () => {
  const e = ev({ foodChoices: { dietary: ['Vegetarian'] } });
  expect(dietaryCountsToAsk(e)).toEqual(['Vegetarian']);
  expect(locked(e)).not.toContain('dietary');
  expect(playbookFoodPlan(e).list.some((l) => l.id === 'diet-veg')).toBe(false);
  expect(locked({ ...e, dietCounts: { Vegetarian: 2 } })).toContain('dietary');
});

test('a call held open while the host is still counting stays open', () => {
  const e = ev({ foodChoices: { dietary: ['Vegetarian'] }, dietCounts: { Vegetarian: 1 } });
  expect(ids(playbookDecisionBoard(e, undefined, undefined, { holdOpen: ['dietary'] }).locked)).not.toContain('dietary');
});

test('the menu call depends on the allergies', () => {
  const call = menuCallOf(ev());
  expect(call.dependsOn).toContain('allergies');
});

test('no menu step when a private chef or a caterer carries all the food; one catered course keeps it', () => {
  expect(menuCallOf(ev({ foodChoices: { help: 'Private chef' } }))).toBeNull();
  expect(ids(playbookDecisionBoard(ev({ foodChoices: { help: 'Private chef' } })).open)).not.toContain('menu');
  expect(menuCallOf(ev({ foodChoices: { help: 'Drop-off catering for 1 course' } }))).not.toBeNull();
});

test('the card says the list: main, sides, the vegetarian line', () => {
  const m = card(ev({ dietCounts: { Vegetarian: 2 } }));
  expect(m.mains).toEqual(['Beef short rib']);
  expect(m.forLines).toEqual([{ who: '2 vegetarians', dishes: ['Mushroom & lentil wellington'] }]);
  expect(m.sides).toEqual(['Roast potatoes', 'Roasted vegetables', 'Salad greens']);
  expect(m.vegan).toBe('');
});

test('a vegan guest: the vegan sentence and the label check, as the list says them', () => {
  const m = card(ev({ dietCounts: { Vegan: 1 } }));
  expect(m.forLines[0].who).toBe('1 vegan');
  const note = playbookFoodPlan(ev({ dietCounts: { Vegan: 1 } })).list.find((l) => l.id === 'diet-veg').note;
  expect(note).toContain(m.vegan);
  expect(m.vegan).toMatch(/^This one is vegan: .* Check labels: /);
});

test('every guest vegetarian: no meat main on the list or the card', () => {
  const e = ev({ dietCounts: { Vegetarian: 8 } });
  expect(playbookFoodPlan(e).list.some((l) => l.id === 'p_protein')).toBe(false);
  expect(card(e).mains).toEqual([]);
  expect(card(e).canChange).toBe(false);
});

test.each(['Halal', 'Kosher'])('%s: no pork is offered', (diet) => {
  const ticked = ev({ foodChoices: { dietary: [diet] } });
  const counted = ev({ dietCounts: { [diet]: 1 } });
  expect(card(ev()).alternatives).toContain('Pork tenderloin');
  for (const e of [ticked, counted]) {
    expect(card(e).alternatives).toEqual(['Roast chicken thighs', 'Pasta main with good sauce']);
    expect(playbookFoodPlan(e).list.find((l) => l.id === 'p_protein').alternatives.join()).not.toMatch(/pork/i);
  }
});

test('a swap, and "something else", are read back from the list’s own fields', () => {
  const swapped = card(ev({ foodSwap: { p_protein: 'Pork tenderloin' } }));
  expect(swapped.mains).toEqual(['Pork tenderloin']);
  expect(swapped.swappedFrom).toBe('Beef short rib');
  const own = card(ev({ foodSkip: { p_protein: true }, foodAdd: [{ id: 'add-1', name: 'Lasagna', cost: 0, group: 'Food', main: true }, { id: 'add-2', name: 'Olives', cost: 0, group: 'Food' }] }));
  expect(own.mains).toEqual(['Lasagna']);
  expect(own.also).toEqual(['Olives']);
  expect(own.canChange).toBe(true);
});
