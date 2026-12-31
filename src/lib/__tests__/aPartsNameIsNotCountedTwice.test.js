// ─── A PART'S NAME IS NOT COUNTED TWICE (money fault, 12/31/2026) ───────────
// "Drinks" is the app's own word for the bar estimate (budgetOverPanel
// moneyPartLabel), and Log a payment saves it as the budget entry's name. The
// category matcher did not know the word, so the entry sat beside the estimate:
// two "Drinks" rows, and a total that held the drinks twice. Every name the app
// shows for a part must merge back into that part, on every playbook.
import * as pb from '../playbooks/index';
import { hostSpending } from '../hostSpending';
import { moneyPartLabel } from '../budgetOverPanel';
import { budgetPaymentPatch } from '../vendorMoney';

const NOW = new Date('2026-12-30T12:00:00');
jest.setTimeout(300000);
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const base = { id: 'e', recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count',
  date: '2027-06-12', startTime: '15:00', foodChoices: {}, guests: [], vendors: [], tasks: [], budget: [],
  venueCity: 'Denver', venueState: 'CO', venueConfirmed: true };
const PLACES = {
  home: { venue: 'Home', venueKind: 'home' },
  hall: { venue: 'Elks Banquet Hall', venueKind: 'venue' },
  trip: { venue: 'Rental house', venueKind: 'venue', isDestination: true, guestsStayOvernight: true, endDate: '2027-06-14', guestCount: 8 },
};

// Every plan of hers to check: each playbook at three kinds of place, and the
// parts no playbook prices on its own (her crab order, her stay). This release has
// no "Meals out" part, so none is expected among the names seen.
const plans = () => [
  ...pb.ALL_PLAYBOOKS.flatMap(({ type }) => Object.values(PLACES).map((place) => ({ ...base, ...place, type, name: type }))),
  { ...base, ...PLACES.home, type: 'Crab Feast', name: 'Crab order', crabPlan: { lines: [{ id: 'a', size: 'large', unit: 'bushel', quantity: 2, pricePerUnit: 345 }] } },
  { ...base, ...PLACES.trip, type: 'Birthday', name: 'Stay and meals', date: '2027-06-14', endDate: '2027-06-17', travelMode: 'fly', stayType: 'hotel', guestEstimate: 8,
    tripMeals: { plan: 'dinners', payer: 'host' }, lodgingOptions: [{ id: 'o1', label: 'Casa', totalPrice: 2000, fees: 200, status: 'chosen' }] },
];

test('every name shown for a part merges back into that part, on every playbook', () => {
  const misses = new Set();
  const seen = new Set();
  plans().forEach((event) => {
    const before = hostSpending(event);
    before.categories.forEach((part) => {
      const shown = moneyPartLabel(part);
      seen.add(shown);
      // The name as shown, as stored by the app, and as a host might type it back.
      [shown, part.label, shown.toLowerCase()].forEach((name) => {
        // The two ways the app writes the entry: a payment, and a budget line at the part's own figure.
        const paid = budgetPaymentPatch(event, 'budget-1', 1, name);
        const planned = { budget: [{ id: 'budget-1', category: name, budgeted: part.expected, actual: 0 }] };
        [['payment', paid], ['budget line', planned]].forEach(([how, edit]) => {
          const after = hostSpending({ ...event, ...edit });
          if (after.categories.length !== before.categories.length || after.expected !== before.expected) {
            misses.add(`"${name}" (${how}) sits beside ${part.label}: ${event.type}`);
          }
        });
      });
    });
  });
  expect([...seen]).toEqual(expect.arrayContaining(['Food', 'Drinks', 'Supplies', 'Rentals', 'Crab order', 'Lodging']));
  expect([...misses]).toEqual([]);
});

test('a "Drinks" entry and the bar estimate are one row', () => {
  const event = { ...base, ...PLACES.home, type: 'Brunch', name: 'Brunch' };
  const drinks = hostSpending(event).categories.find((c) => c.label === 'Bar / Beverage');
  const after = hostSpending({ ...event, ...budgetPaymentPatch(event, 'budget-1', 114, 'Drinks') });
  expect(after.categories.filter((c) => /drinks|bar \/ beverage/i.test(c.label))).toHaveLength(1);
  expect(after.expected).toBe(hostSpending(event).expected + Math.max(0, 114 - drinks.expected));
});
