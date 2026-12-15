// L1 (2026-12-14 lodging audit, G3/D1): a group trip with a TYPED stay ($3,200,
// the budget's trip-stay row) and a CHOSEN listing ($2,180) showed Money
// $5,380 and a false "$580 over your budget". The typed stay replaces the
// derived figure; it never adds to it.
const { hostSpending } = require('../hostSpending');
const { lodgingCommitted } = require('../lodgingIntel');
const { withTripRow } = require('../tripBudget');

const EV = (o) => ({ id: 'g', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, venueCity: 'Nashville', venueState: 'TN', totalBudget: 4800, ...o });
const CHOSEN = { id: 'o', label: 'House in Nashville', url: 'https://www.airbnb.com/rooms/1', sleeps: 10, totalPrice: 2180, fees: 0, status: 'chosen' };
const withStay = (e, n) => ({ ...e, ...withTripRow(e, 'stay', n) });

describe('the stay is counted once', () => {
  test('seed: typed $3,200 + chosen $2,180 -> the stay is $3,200, not $5,380', () => {
    const e = withStay(EV({ lodgingOptions: [CHOSEN] }), 3200);
    expect(lodgingCommitted(e)).toBe(0);
    const s = hostSpending(e);
    expect(s.lodgingCommitted).toBe(0);
    expect(s.expected).toBe(3200);
    expect(s.total - s.expected).toBe(1600);        // $1,600 left, never "$580 over"
  });
  test('no typed stay: the chosen listing still counts (unchanged)', () => {
    const e = EV({ lodgingOptions: [CHOSEN] });
    expect(lodgingCommitted(e)).toBe(2180);
    expect(hostSpending(e).expected).toBe(2180);
  });
  test('unrelated estimates still add to the typed stay', () => {
    const base = EV({ lodgingOptions: [CHOSEN], budget: [{ id: 'x1', category: 'Catering', budgeted: 500, actual: 0 }] });
    const e = withStay(base, 3200);
    expect(hostSpending(e).expected).toBe(3200 + hostSpending(EV({ budget: base.budget })).expected);
  });
});

// L2: one lodging total, from the typed number
const { stayTotals } = require('../lodgingIntel');
describe('one lodging total: the typed one, its share and per night', () => {
  test('seed: $3,200 typed, 8 guests, Mar 6-9 -> $400 each, 3 nights', () => {
    const e = withStay(EV({ lodgingOptions: [CHOSEN], guestCountSource: 'host' }), 3200);
    const t = stayTotals(e);
    expect(t.total).toBe(3200);
    expect(t.each).toBe(400);
    expect(t.nights).toBe(3);
    expect(t.perNight).toBe(1067);
  });
  test('the stay record total wins over the row; the picked listing price never appears', () => {
    const e = EV({ lodgingOptions: [CHOSEN], lodging: { totalCost: 3000 } });
    expect(stayTotals(e).total).toBe(3000);
    expect(stayTotals(EV({ lodgingOptions: [CHOSEN] })).total).toBeNull();
  });
  test('no headcount -> no share, never a guess', () => {
    expect(stayTotals(EV({ guestCount: undefined, lodging: { totalCost: 900 } })).each).toBeNull();
  });
});
