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

// ─── ONLY THE ESTIMATE FINDS "Drinks" (review of the first patch, 12/31/2026) ──
// Teaching the shared matcher the word moved money: it also files vendors and
// longer names. A "Drinks" line takes the bar estimate only when no other bar
// line or bar vendor with money holds it. Every case below, on every playbook.
const bartender = (more) => ({ id: 'v1', name: 'Sam', category: 'Bartender', status: 'Booked', cost: 400, ...more });
const line = (id, category, budgeted = 0, actual = 0) => ({ id, category, budgeted, actual });
const onEveryPlaybook = (check) => {
  const bad = [];
  pb.ALL_PLAYBOOKS.forEach(({ type }) => {
    const event = { ...base, ...PLACES.home, type, name: type };
    const got = check(event, (edit) => hostSpending({ ...event, ...edit }));
    if (got) bad.push(`${type}: ${got}`);
  });
  expect(bad).toEqual([]);
};
const differs = (what, want) => Object.keys(want).filter((k) => JSON.stringify(what[k]) !== JSON.stringify(want[k]))
  .map((k) => `${k} ${JSON.stringify(what[k])} not ${JSON.stringify(want[k])}`).join('; ');
const barRows = (money) => money.categories.filter((c) => /^(drinks|bar \/ beverage)$/i.test(c.label) && c.expected > 0);

test('D1: a Drinks payment stays spent beside a booked bartender', () => {
  onEveryPlaybook((event, money) => {
    const paid = budgetPaymentPatch(event, 'budget-1', 150, 'Drinks');
    const before = money({}).spent;
    return [[{ balancePaid: true }, 550], [{ depositPaid: true, depositAmt: 100 }, 250], [{}, 150], [{ cost: 0 }, 150]]
      .map(([more, want]) => differs(money({ ...paid, vendors: [bartender(more)] }), { spent: before + want }))
      .filter(Boolean).join(' | ');
  });
});

test('D2: no payment mismatch, and another Drinks payment can be logged', () => {
  onEveryPlaybook((event, money) => {
    const paid = { ...budgetPaymentPatch(event, 'budget-1', 150, 'Drinks'), vendors: [bartender({ balancePaid: true })] };
    const flagged = money(paid).moneyDiscrepancies.length;
    if (flagged !== money({}).moneyDiscrepancies.length) return `${flagged} mismatch`;
    try { budgetPaymentPatch({ ...event, ...paid }, 'budget-1', 10, 'Drinks'); } catch (e) { return e.message; }
    return '';
  });
});

test('D3: beside a Bar line, the estimate stays with the Bar line, in either order', () => {
  onEveryPlaybook((event, money) => {
    const drinks = line('budget-1', 'Drinks', 0, 50);
    const bar = line('budget-2', 'Bar', 300);
    return [{}, { vendors: [bartender({ balancePaid: true })] }].map((more) => {
      const alone = money({ budget: [bar], ...more });
      return [[drinks, bar], [bar, drinks]]
        .map((budget) => differs(money({ budget, ...more }), { expected: alone.expected + 50, spent: alone.spent + 50 }))
        .filter(Boolean).join(' | ');
    }).filter(Boolean).join(' | ');
  });
});

test('D4: a longer name that says drinks is not the drinks estimate', () => {
  const names = ['table decor', 'glasses rental', 'DJ', 'photo', 'flowers', 'rentals', 'shuttle', 'hair', 'officiant', 'sound', 'security', 'servers'];
  onEveryPlaybook((event, money) => names.map((rest) => {
    // The same line under another first word is what the plan must add up to.
    const other = money({ budget: [line('budget-1', `Extra ${rest}`, 80)] });
    const mine = money({ budget: [line('budget-1', `Drinks ${rest}`, 80)] });
    return differs(mine, { expected: other.expected }) && `"Drinks ${rest}" ${differs(mine, { expected: other.expected })}`;
  }).filter(Boolean).join(' | '));
});

test('an unpriced bartender, or a vendor filed as "Drinks", leaves one drinks row', () => {
  onEveryPlaybook((event, money) => {
    const est = money({}).categories.find((c) => c.label === 'Bar / Beverage');
    if (!est || !est.expected) return '';
    const total = money({}).expected;
    const cases = [
      [{ budget: [line('budget-1', 'Drinks', 0, 10)], vendors: [bartender({ cost: 0 })] }, total],
      [{ vendors: [bartender({ category: 'Drinks', cost: 0 })] }, total],
      [{ vendors: [bartender({ category: 'Drinks' })] }, total - est.expected + 400],
    ];
    return cases.map(([edit, expected], i) => {
      const got = money(edit);
      const rows = barRows(got);
      const bad = [differs(got, { expected }), rows.length !== 1 && `${rows.length} drinks rows`,
        rows[0] && rows[0].source === 'estimate' && rows[0].label !== 'Bar / Beverage' && `estimate row named ${rows[0].label}`].filter(Boolean);
      return bad.length ? `case ${i}: ${bad.join(', ')}` : '';
    }).filter(Boolean).join(' | ');
  });
});
