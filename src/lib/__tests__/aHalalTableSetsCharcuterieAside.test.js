// CHARCUTERIE AT A HALAL OR KOSHER TABLE (owner "Yes", 1/2/2027, PLAN-finish.md: "set charcuterie aside for halal and kosher tables (the host can
// add it back)"). The line is skipped, not removed: Bring back writes foodSkip[id] = false, and her yes holds.
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { menuOnCard } from '../menuCard';
import { shoppingSpent } from '../shoppingSpent';
import { isPorkLine } from '../dietAlternatives';

const CHARCUTERIE = /charcuterie|cured meats/i;
const ev = (type, over = {}) => ({ id: 'ev', type, date: '2099-01-10', createdAt: '2098-10-01', guestMode: 'count', guestCount: 20, guestEstimate: 20, guestCountSource: 'host', guestCountLocked: true, guests: [], vendors: [], foodChoices: {}, ...over });
const lineOf = (e, id) => playbookFoodPlan(e).list.find((l) => l.id === id);
// Every charcuterie line a plain event of its playbook puts on the list.
const lines = ALL_PLAYBOOKS.flatMap((p) => (p.purchases || []).filter((l) => CHARCUTERIE.test(l.item) && lineOf(ev(p.type), l.id)).map((l) => [p.type, l.id]));

test('(premise) playbooks that offer charcuterie', () => {
  expect(lines.length).toBeGreaterThanOrEqual(8);
});

test.each(lines)('%s %s: set aside for halal and kosher, and her add-back holds', (type, id) => {
  expect([lineOf(ev(type), id).skipped, !!lineOf(ev(type), id).addBack]).toEqual([false, false]);
  ['Halal', 'Kosher'].forEach((diet) => {
    const at = (over) => lineOf(ev(type, { dietCounts: { [diet]: 1 }, ...over }), id);
    expect([at().skipped, at().addBack]).toEqual([true, true]);
    expect(at({ foodSkip: { [id]: false } }).skipped).toBe(false);
    expect(at({ foodSkip: { [id]: true } }).skipped).toBe(true);
  });
});

test('a charcuterie pack is not offered, and reads as pork in her own words too', () => {
  expect(lineOf(ev('Game Night', { dietCounts: { Halal: 1 } }), 'p_board').alternatives.join()).not.toMatch(CHARCUTERIE);
  expect(isPorkLine('charcuterie board')).toBe(true);
});

test('a swap that is not charcuterie stays on the list', () => {
  const l = lineOf(ev('Dinner Party', { foodSwap: { p_appetizer: 'Hummus + pita + olives' }, dietCounts: { Halal: 1 } }), 'p_appetizer');
  expect([l.item, l.skipped]).toEqual(['Hummus + pita + olives', false]);
});

test('the menu card: pork is off while the board is set aside, and not said once she adds it back', () => {
  const e = ev('Dinner Party', { foodSwap: { p_protein: 'Pork tenderloin' }, dietCounts: { Kosher: 1 } });
  const card = (over) => { const x = { ...e, ...over }; return menuOnCard(x, playbookFoodPlan(x)); };
  expect(card({}).porkOff).toBe('Pork is off the menu for your kosher guests.');
  expect(card({ foodSkip: { p_appetizer: false } }).porkOff).toBe('');
});

// A row she has paid for is hers (push2 review, 12/31/2026): money already spent stays counted.
test('a board she already bought stays on the list', () => {
  const e = ev('Dinner Party', { dietCounts: { Halal: 1 }, foodGot: { p_appetizer: true } });
  expect([lineOf(e, 'p_appetizer').skipped, !!lineOf(e, 'p_appetizer').addBack]).toEqual([false, false]);
});

// Review 2 (1/2/2027): the rule sets the dish aside, not what comes with it. Its pork-free parts stay on the list, and money paid stays counted.
const parts = ALL_PLAYBOOKS.flatMap((p) => (p.purchases || []).filter((l) => lines.some(([t, id]) => t === p.type && id === l.partOf) && lineOf(ev(p.type), l.id)).map((l) => [p.type, l.partOf, l.id]));

test('(premise) charcuterie dishes with parts', () => {
  expect(parts.length).toBeGreaterThanOrEqual(5);
});

test.each(parts)('%s: %s set aside, %s stays, with no price of a dish that is not there', (type, dish, id) => {
  const halal = { dietCounts: { Halal: 1 } };
  const l = lineOf(ev(type, halal), id);
  expect([l.skipped, l.pricedWith || null, l.priceNote || null]).toEqual([false, null, null]);
  // Her own "Not serving it" still takes the parts with it, and a dish brought back prices them again.
  expect(lineOf(ev(type, { ...halal, foodSkip: { [dish]: true } }), id).skipped).toBe(true);
  expect(lineOf(ev(type, { ...halal, foodSkip: { [dish]: false } }), id).pricedWith).toBe(dish);
});

test.each(parts)('%s: %s, and %s already paid for stays spent', (type, dish, id) => {
  const paid = ev(type, { foodGot: { [id]: true }, foodReal: { [id]: true }, foodLocked: { [id]: 45 } });
  const spent = (e) => shoppingSpent(e, playbookFoodPlan(e)).total;
  expect(spent(paid)).toBe(45);
  expect(spent({ ...paid, dietCounts: { Halal: 1 } })).toBe(45);
});
