// H3 (owner approved 12/31/2026): a trip lists its stay and travel as not priced, and says no "left",
// until each is priced or the host says it is not theirs to pay. A party at home is unchanged.
import { hostSpending } from '../hostSpending';
import { expectedHeadroom } from '../budgetCopy';
import { buildVendorPlan, STAY_ROLE, TRAVEL_ROLE } from '../vendorPlan';
import { ALL_PLAYBOOKS } from '../playbooks';

const PLAYBOOK_TYPES = ALL_PLAYBOOKS.map((p) => p.type);
import { withTripRow } from '../tripBudget';

const trip = (type, more = {}) => ({ id: 't', type, date: '2027-06-12', guestCount: 10, isDestination: true, city: 'Santa Fe', state: 'NM', totalBudget: 18000, vendors: [], ...more });
const money = (s) => ({ planned: s.total, expected: s.expected, committed: s.committed, spent: s.spent, leftOut: s.leftOut });
const legs = (ev) => buildVendorPlan(ev).categories.map((c) => c.category).filter((c) => STAY_ROLE.test(c) || TRAVEL_ROLE.test(c));

describe.each(PLAYBOOK_TYPES)('%s as a trip', (type) => {
  const s = hostSpending(trip(type));
  test('each stay and travel row on its Hiring list is named as not priced, and no "left"', () => {
    const want = legs(trip(type));
    expect(s.leftOut).toEqual(expect.arrayContaining(want));
    if (want.length) expect(expectedHeadroom(money(s))).toBeNull();
  });
});

test('a priced stay comes off; flights do not price the ride; "left" returns once nothing is listed', () => {
  let ev = trip('Group Trip');
  expect(hostSpending(ev).leftOut).toEqual(['Lodging / Concierge', 'Transport']);
  ev = { ...ev, ...withTripRow(ev, 'stay', 4000) };
  expect(hostSpending(ev).leftOut).toEqual(['Transport']);
  // The flight fare is not the ride once there: that row stays listed until the host says it is not theirs.
  ev = { ...ev, ...withTripRow(ev, 'flights', 3000) };
  expect(hostSpending(ev).leftOut).toEqual(['Transport']);
  expect(expectedHeadroom(money(hostSpending(ev)))).toBeNull();
  ev = { ...ev, vendorDiy: { Transport: true } };
  expect(hostSpending(ev).leftOut).toEqual([]);
  expect(expectedHeadroom(money(hostSpending(ev)))).toBeGreaterThan(0);
});

test('not theirs to pay: the answer about guests, or "doing it yourself"', () => {
  expect(hostSpending(trip('Group Trip', { foodChoices: { dest_lodging: 'Guests book on their own', dest_transport: 'No, guests self-manage' } })).leftOut).toEqual([]);
  expect(hostSpending(trip('Group Trip', { vendorDiy: { 'Lodging / Concierge': true, Transport: true } })).leftOut).toEqual([]);
});

test('flights do not price a party bus', () => {
  const ev = trip('Bachelorette Party');
  expect(hostSpending({ ...ev, ...withTripRow(ev, 'flights', 3000) }).leftOut.join()).toMatch(/party bus/);
});

test('a party at home keeps its "left"', () => {
  const s = hostSpending({ id: 'b', type: 'Birthday', date: '2027-06-12', guestCount: 25, venue: 'Home', totalBudget: 3000, vendors: [] });
  expect(s.leftOut).toEqual([]);
});
