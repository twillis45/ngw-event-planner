// ─── THE MEALS THE HOST PAYS FOR, PLANNED — ONE READER (owner 12/17/2026) ────
// "Make sure planned cost of meals is tied to budget." tripMealsPlanned is the
// one figure for the dinners a host covers (dinners out when she pays, and a
// restaurant celebration). The trip panel and the Budget both read it. It is
// priced from a CONFIRMED headcount only: an app-supplied typical count is never
// money (hostSpending's own gate, guestCountIsConfirmed).
import { tripMealsPlanned, tripFoodMoney, RESTAURANT_DINNER } from '../tripFood';

const HOTEL = (extra = {}) => ({
  id: 'ht', name: 'Mom’s 80th Birthday', honoree: 'Mom', type: 'Birthday',
  date: '2027-06-14', endDate: '2027-06-17', venueCity: 'Santa Fe', venueState: 'NM',
  guestMode: 'count', guestEstimate: 30, isDestination: true, guestsStayOvernight: true,
  travelMode: 'fly', timeOfDay: 'evening', stayType: 'hotel',
  celebration: { place: 'adobe courtyard' },
  ...extra,
});
const PLAN = (payer, extra = {}) => HOTEL({ tripMeals: { plan: 'dinners', payer }, ...extra });

describe('tripMealsPlanned', () => {
  test('host pays, confirmed count: the dinners out at the restaurant band', () => {
    const r = tripMealsPlanned(PLAN('host'));
    const dinners = tripFoodMoney(PLAN('host')).around.rows.find((x) => x.mode === 'out');
    expect(dinners.count).toBeGreaterThan(0);
    expect(r.basis).toBe('restaurant');
    expect(r.low).toBe(RESTAURANT_DINNER.low * 30 * dinners.count);
    expect(r.high).toBe(RESTAURANT_DINNER.high * 30 * dinners.count);
  });
  test('each pays: nothing for the host, and no "needs a count"', () => {
    expect(tripMealsPlanned(PLAN('each'))).toMatchObject({ low: 0, high: 0, basis: 'none' });
  });
  test('a restaurant celebration counts; a courtyard (the Spread) does not', () => {
    const r = tripMealsPlanned(HOTEL({ celebration: { place: 'a restaurant on the plaza' } }));
    expect(r).toMatchObject({ low: RESTAURANT_DINNER.low * 30, high: RESTAURANT_DINNER.high * 30, basis: 'restaurant' });
    expect(tripMealsPlanned(HOTEL(), { foodEstimate: { low: 900, high: 1400 } })).toMatchObject({ low: 0, high: 0 });
  });
  test('an app-supplied typical headcount is not money: no dollars, a clear basis (D2)', () => {
    const ev = PLAN('host', { guestCountSource: 'playbook-typical' });
    expect(tripMealsPlanned(ev)).toMatchObject({ low: null, high: null, basis: 'needsGuestCount' });
    const m = tripFoodMoney(ev);
    expect(m.around.rows.find((x) => x.mode === 'out').low).toBe(null);
    const rest = tripFoodMoney(HOTEL({ guestCountSource: 'playbook-typical', celebration: { place: 'a restaurant' } }));
    expect(rest.celebration.low).toBe(null);
  });
  test('not a trip: zero', () => {
    expect(tripMealsPlanned({ id: 'x', type: 'Birthday', date: '2027-06-14' })).toMatchObject({ low: 0, high: 0, basis: 'none' });
  });
  test('breakfasts and lunches out are counted, never priced', () => {
    const ev = PLAN('host', { tripMeals: { plan: 'dinners', payer: 'host', meals: { '2027-06-16:lunch': 'out' } } });
    expect(tripMealsPlanned(ev).unpricedMeals).toBeGreaterThanOrEqual(1);
  });
});

// D3 — the Spread is a shopping list. On a stay with no kitchen it is withheld
// (foodSpanNote.listApplies === false), and Budget withholds it. The trip panel
// may not print that grocery estimate as the celebration dinner.
describe('the Spread is not the celebration on a stay with no kitchen (D3)', () => {
  const est = { low: 304, high: 693 };
  test.each(['hotel', 'allInclusive', 'cruise'])('%s: no grocery figure, and it says why', (stayType) => {
    const c = tripFoodMoney(HOTEL({ stayType }), { foodEstimate: est }).celebration;
    expect(c).toMatchObject({ basis: 'spread', low: null, high: null, needs: 'priceSource' });
  });
  test('a rental with a kitchen keeps the Spread figure', () => {
    const c = tripFoodMoney(HOTEL({ stayType: 'rental' }), { foodEstimate: est }).celebration;
    expect(c).toMatchObject({ basis: 'spread', low: 304, high: 693 });
  });
  test('no confirmed count at a restaurant says "needs a guest count"', () => {
    const c = tripFoodMoney(HOTEL({ guestCountSource: 'playbook-typical', celebration: { place: 'a restaurant' } })).celebration;
    expect(c).toMatchObject({ low: null, needs: 'guestCount' });
  });
});
