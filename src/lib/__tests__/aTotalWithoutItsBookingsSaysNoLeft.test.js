// A wedding read "$6,384 left of your $30,000 budget" with its venue, photographer, band and ten more unpriced
// (owner ruling 12/29/2026): the total is named for what it holds, the bookings are listed as not priced, and
// nothing says what is "left" while a booking the plan needs has no price.
import { hostSpending } from '../hostSpending';
import { moneyFigures, moneyText, headroomLabel, moneyBar, expectedLabel } from '../moneyFigures';
import { budgetHeroCopy, expectedHeadroom, planHeadroomLine, afterSpendVerdict } from '../budgetCopy';
import { buildVendorPlan } from '../vendorPlan';
import { moneyPathState, MONEY_PART } from '../partPaths';

const wedding = (more = {}) => ({ id: 'w', type: 'Wedding', date: '2027-06-12', guestCount: 120, venue: 'Willow Barn', location: 'Richmond, VA', totalBudget: 30000, vendors: [], ...more });
const money = (s) => ({ planned: s.total, expected: s.expected, committed: s.committed, spent: s.spent, booked: s.booked, notBooked: s.notBooked, leftOut: s.leftOut, listOnly: s.listOnly });
const words = (ev) => {
  const s = hostSpending(ev); const mf = moneyFigures(money(s)); const hero = budgetHeroCopy(ev);
  const path = moneyPathState(ev, s);
  const step = MONEY_PART.steps.find((x) => x.k === 'cost');
  return [headroomLabel(mf), moneyText(mf, 'headroom'), moneyBar(mf).cap, moneyBar(mf).key, hero.title, hero.line, planHeadroomLine(money(s), false), step.sub(path)].join(' | ');
};

test('every booking the plan lists is counted as not priced', () => {
  const s = hostSpending(wedding());
  const roles = buildVendorPlan(wedding()).categories.map((c) => c.category);
  expect(s.leftOut).toEqual(roles);
  expect(roles).toHaveLength(13);   // the wedding's Hiring list, 12/30/2026
  expect(s.listOnly).toBe(true);
});

test('no surface says what is left, and the total says what it holds', () => {
  const s = hostSpending(wedding()); const mf = moneyFigures(money(s));
  expect(mf.headroom).toBeNull();
  expect(expectedHeadroom(money(s))).toBeNull();
  expect(expectedLabel(mf, 'What it should cost')).toBe('Food, drinks, rentals and supplies');
  expect(words(wedding())).not.toMatch(/\bleft\b/i);
  expect(words(wedding())).toContain('13 bookings not priced yet');
});

test('over budget is still over, with the bookings still out', () => {
  const s = hostSpending(wedding({ totalBudget: 1000 })); const mf = moneyFigures(money(s));
  expect(mf.headroom).toBeLessThan(0);
  expect(headroomLabel(mf)).toBe('Expected over by');
  expect(mf.notPriced).toBe(13);
});

test('priced bookings come off the list, and with all of them priced "left" is back', () => {
  const roles = buildVendorPlan(wedding()).categories;
  const one = hostSpending(wedding({ vendors: [{ id: 'v', name: 'Willow Barn', category: roles[0].category, cost: 5000, status: 'Booked' }] }));
  expect(one.leftOut).toHaveLength(12);
  expect(one.listOnly).toBe(false);
  expect(expectedLabel(moneyFigures(money(one)), 'x')).toBe('Priced so far');
  const all = wedding({ totalBudget: 90000, vendors: roles.map((r, i) => ({ id: 'v' + i, name: 'N' + i, category: r.category, cost: 100, status: 'Booked' })) });
  expect(hostSpending(all).leftOut).toEqual([]);
  expect(expectedHeadroom(money(hostSpending(all)))).toBeGreaterThan(0);
});

test('a role she does herself is not a booking; a party that needs none keeps its "left"', () => {
  expect(hostSpending(wedding({ vendorDiy: { [buildVendorPlan(wedding()).categories[1].category]: true } })).leftOut).toHaveLength(12);
  const birthday = { id: 'b', type: 'Birthday', date: '2027-06-12', guestCount: 25, venue: 'Home', totalBudget: 3000, vendors: [] };
  expect(hostSpending(birthday).leftOut).toEqual([]);
  expect(expectedHeadroom(money(hostSpending(birthday)))).toBeGreaterThan(0);
});

test('after the day, unpriced bookings are not "landed inside"', () => {
  const v = afterSpendVerdict({ planned: 30000, expected: 23616, spent: 100, leftOut: ['Venue'] });
  expect(v.state).toBe('unrecorded');
});

test('money is not marked done, so no "to spare" card is drawn', () => {
  const ev = wedding();
  const path = moneyPathState(ev, hostSpending(ev));
  expect(MONEY_PART.steps.find((x) => x.k === 'cost').done(path)).toBe(false);
});
