// L9 (owner Q2A, 12/14/2026): the per-person deposit and pay-by date are TYPED ONLY. The share is stayTotals.each
// (perHead.js, the one rule). Nothing is collected, charged or sent for payment by the app.
const { stayTotals } = require('../lodgingIntel');
const { draftLodgingNote } = require('../doItForMe');

const EV = (lodging = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09',
  guestCount: 8, guestCountSource: 'host', venueCity: 'Nashville', venueState: 'TN',
  foodChoices: { dest_lodging: 'We are renting a house' },
  lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation', totalCost: 3200, ...lodging } });

describe('stayTotals carries the typed deposit and pay-by date, and the share is not recomputed', () => {
  test('$3,200 / 8 = $400 each, $100 deposit, pay by 2027-02-01', () => {
    const t = stayTotals(EV({ depositEach: 100, payBy: '2027-02-01' }));
    expect(t.each).toBe(400);
    expect(t.deposit).toBe(100);
    expect(t.payBy).toBe('2027-02-01');
  });
  test('nothing typed -> nothing invented', () => {
    const t = stayTotals(EV());
    expect(t.deposit).toBeNull();
    expect(t.payBy).toBeNull();
  });
  test('a malformed date or a zero deposit is not carried', () => {
    const t = stayTotals(EV({ depositEach: 0, payBy: 'soon' }));
    expect(t.deposit).toBeNull();
    expect(t.payBy).toBeNull();
  });
});

describe('the guest note says the deposit and the date when typed, and only then', () => {
  test('filled', () => {
    const b = draftLodgingNote(EV({ depositEach: 100, payBy: '2027-02-01' })).body;
    expect(b).toMatch(/\$400/);
    expect(b).toMatch(/\$100 deposit/);
    expect(b).toMatch(/February 1/);
  });
  test('blank (red-proof twin): no deposit sentence', () => {
    const b = draftLodgingNote(EV()).body;
    expect(b).toMatch(/\$400/);
    expect(b).not.toMatch(/deposit/i);
  });
});
