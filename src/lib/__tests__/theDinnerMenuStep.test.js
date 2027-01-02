// THE DINNER PARTY MENU STEP (1/2/2027, Opus's recommendation, approved by the owner's standing rule): the diets call keeps asking until a meal
// type has its count; the menu waits on the allergies; the menu card is the shopping list said as a menu, never a second record.
import { playbookDecisionBoard, playbookFoodPlan, dietaryCountsToAsk, menuLockHolds, lockMenuPatch } from '../playbooks';
import { menuCallOf } from '../heroEditor';
import { menuOnCard } from '../menuCard';
import { settleChoicePatch } from '../choiceProvenance';
import { boardDecisionND } from '../decisionND';
import { litPickFor } from '../litPick';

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

// Owner 1/2/2027: the headline, and the faults seen in the first pictures.
const callRow = (e, id) => { const b = playbookDecisionBoard(e, undefined, undefined, { holdOpen: ['dietary'] }); return [...b.open, ...b.locked, ...(b.deferred || [])].find((r) => r.id === id); };

test('the menu call asks "Is this your menu?", with or without a vegetarian', () => {
  expect(menuCallOf(ev()).ask).toBe('Is this your menu?');
  expect(menuCallOf(ev({ dietCounts: { Vegetarian: 2 } })).ask).toBe('Is this your menu?');
});

test('a second tick from the board’s own row adds to the list; it does not replace the first', () => {
  for (const [id, first, second] of [['dietary', 'Vegetarian', 'Halal'], ['allergies', 'Nut allergy', 'Shellfish']]) {
    const e = ev({ foodChoices: { [id]: [first] } });
    expect(settleChoicePatch(e, id, second, 'host', callRow(e, id)).foodChoices[id]).toEqual([first, second]);
  }
});

test('the diets call says what is ticked, and offers no "Not sure yet" once something is', () => {
  const none = ev();
  expect(boardDecisionND(none, callRow(none, 'dietary')).picked).toEqual([]);
  expect(litPickFor(boardDecisionND(none, callRow(none, 'dietary')))).not.toBeNull();
  const e = ev({ foodChoices: { dietary: ['Vegetarian'] } });
  expect(boardDecisionND(e, callRow(e, 'dietary')).picked).toEqual(['Vegetarian']);
  expect(boardDecisionND(e, callRow(e, 'dietary')).multi).toBe(true);
  expect(litPickFor(boardDecisionND(e, callRow(e, 'dietary')))).toBeNull();
});

// Review of d376fa977 (1/2/2027).
test.each([
  ['4 vegans of 8', { Vegan: 4 }],
  ['2 vegans and 4 vegetarians of 8', { Vegan: 2, Vegetarian: 4 }],
])('%s: the meat eaters keep their main', (_name, dietCounts) => {
  const e = ev({ dietCounts });
  expect(playbookFoodPlan(e).list.some((l) => l.id === 'p_protein')).toBe(true);
  expect(card(e).mains).toEqual(['Beef short rib']);
});

test('4 vegans and 4 vegetarians of 8: nobody eats meat, so no meat main', () => {
  expect(card(ev({ dietCounts: { Vegan: 4, Vegetarian: 4 } })).mains).toEqual([]);
});

test.each([
  ['Halal', 'ticked', { foodChoices: { dietary: ['Halal'] } }],
  ['Kosher', 'ticked', { foodChoices: { dietary: ['Kosher'] } }],
  ['Halal', 'counted', { dietCounts: { Halal: 1 } }],
  ['Kosher', 'counted', { dietCounts: { Kosher: 1 } }],
])('pork chosen first, then %s %s: no pork main, and the old lock does not hold', (_diet, _how, over) => {
  const pork = ev({ foodSwap: { p_protein: 'Pork tenderloin' }, menuLocked: true });
  expect(card(pork).mains).toEqual(['Pork tenderloin']);
  expect(menuLockHolds(pork)).toBe(true);
  expect(locked(pork)).toContain('menu');
  const e = { ...pork, ...over };
  expect(card(e).mains).toEqual(['Beef short rib']);
  expect(playbookFoodPlan(e).list.some((l) => /pork/i.test(l.item))).toBe(false);
  expect(menuLockHolds(e)).toBe(false);
  expect(locked(e)).not.toContain('menu');
  // she locks the main she is now shown, and that lock holds
  const again = { ...e, ...lockMenuPatch(e) };
  expect(menuLockHolds(again)).toBe(true);
  expect(locked(again)).toContain('menu');
});

test.each([['Halal', 'halal'], ['Kosher', 'kosher']])('the card says "2 %s guests", in words', (diet, word) => {
  const plan = { list: [{ id: 'diet-veg', forN: 2, forGroups: [word], dishes: ['Wellington'] }] };
  expect(menuOnCard(ev(), plan).forLines[0].who).toBe(`2 ${word} guests`);
  expect(menuOnCard(ev(), { list: [{ ...plan.list[0], forN: 1 }] }).forLines[0].who).toBe(`1 ${word} guest`);
});

// Owner 1/2/2027: where the rule removes a pork dish the host picked, the card says so, naming the diets ticked.
const pork = (over) => card(ev({ foodSwap: { p_protein: 'Pork tenderloin' }, ...over })).porkOff;
test.each([
  ['halal ticked', { foodChoices: { dietary: ['Halal'] } }, 'Pork is off the menu for your halal guests.'],
  ['kosher counted', { dietCounts: { Kosher: 1 } }, 'Pork is off the menu for your kosher guests.'],
  ['both', { foodChoices: { dietary: ['Kosher', 'Halal'] } }, 'Pork is off the menu for your halal and kosher guests.'],
])('a picked pork dish removed, %s: the card says so', (_name, over, line) => {
  expect(pork(over)).toBe(line);
});

test('no pork line where no pork pick was removed', () => {
  expect(pork({})).toBe('');
  expect(card(ev({ dietCounts: { Halal: 1 } })).porkOff).toBe('');
  expect(card(ev({ foodSwap: { p_protein: 'Roast chicken thighs' }, dietCounts: { Halal: 1 } })).porkOff).toBe('');
  // Kosher removes a shellfish pick too, and that one is not pork
  const shrimp = card(ev({ foodSwap: { p_protein: 'Shrimp scampi' }, dietCounts: { Kosher: 1 } }));
  expect([shrimp.mains, shrimp.porkOff]).toEqual([['Beef short rib'], '']);
  const e = ev({ foodSwap: { p_protein: 'Pork tenderloin' }, dietCounts: { Halal: 1 } });
  expect(card({ ...e, ...lockMenuPatch(e) }).porkOff).toBe('');
});

// Review 1/2/2027: the card cannot say pork is off under a pork dish. A dish of her own is read like any other.
test.each([['main', true, 'mains'], ['side', false, 'also']])('no pork line beside her own Glazed ham as a %s', (_as, main, where) => {
  const foodAdd = [{ id: 'add-1', name: 'Glazed ham', cost: 0, group: 'Food', main }];
  ['Halal', 'Kosher'].forEach((diet) => {
    const m = card(ev({ foodSwap: { p_protein: 'Pork tenderloin' }, dietCounts: { [diet]: 1 }, foodAdd }));
    expect(m[where]).toContain('Glazed ham');
    expect(m.porkOff).toBe('');
  });
});
