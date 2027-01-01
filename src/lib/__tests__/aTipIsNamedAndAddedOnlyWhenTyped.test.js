// W24 (owner approved the words 1/1/2027): each tipped hire and a restaurant meal name the tip; it is in the total only
// once she types an amount; a tip on the bill is not asked again. Percentages carry their publisher; hired help gets none.
import * as T from '../tips';
import { hostSpending } from '../hostSpending';
import { getVendorRequiredQuestions } from '../vendorQuestions';
import { vendorMessage } from '../vendorMessages';
import { getVendorCloseoutState } from '../vendorIntelligence';
import { vendorKind } from '../vendorKinds';
import { ALL_PLAYBOOKS } from '../playbooks';

const v = (category, more = {}) => ({ id: category, name: 'Sam ' + category, category, status: 'Confirmed', cost: 1000, ...more });
const ev = (vendors, more = {}) => ({ id: 't', type: 'Birthday', date: '2027-06-12', guestCount: 25, guestEstimate: 25, totalBudget: 9000, vendors, ...more });

test('who is tipped: caterer, bartender, driver, and a restaurant meal; never a friend or a rideshare', () => {
  expect(['Caterer', 'Bartender', 'Shuttle / limo', 'Restaurant private room', 'DJ', 'Photographer', 'Rides home (rideshare)'].map((c) => T.tipKind(v(c))))
    .toEqual(['hire', 'hire', 'hire', 'restaurant', null, null, null]);
  expect(T.tipKind(v('Bartender', { isInformal: true }))).toBeNull();
});

// Every playbook role, walked: a tipped role is one of the three hires or a restaurant, and nothing else.
test.each(ALL_PLAYBOOKS.map((p) => [p.type, p]))('%s: the rule reads every role', (_t, p) => {
  (p.vendors || []).forEach((r) => {
    const key = vendorKind(r.category).key;
    expect(T.tipKind(v(r.category)) !== null).toBe(['caterer', 'bar', 'hired', 'restaurant'].includes(key));
  });
});

test('named beside the total; added only when she types an amount', () => {
  const open = ev([v('Caterer')]);
  expect(hostSpending(ev([v('Caterer', { tip: 150 })])).expected - hostSpending(open).expected).toBe(150);
  expect(hostSpending(ev([v('Caterer', { tip: 150 })])).committed - hostSpending(open).committed).toBe(150);
  expect(hostSpending(ev([v('Caterer', { tipNone: true })])).expected).toBe(hostSpending(open).expected);
  expect(hostSpending(open).leftOut).toEqual(hostSpending(ev([v('Caterer', { tipNone: true })])).leftOut);
});

test('the words, exact', () => {
  const c = v('Caterer');
  expect(T.TIP_NOT_IN).toBe('Not in your total');
  expect(T.tipAskLine(c)).toBe('Ask Sam Caterer if a tip is expected or already included.');
  expect(T.tipHowMuch(c)).toBe('How much will you tip Sam Caterer?');
  expect([T.TIP_ADD, T.TIP_NONE, T.TIP_ON_BILL]).toEqual(['Add the tip', 'No tip', 'It’s already on the bill']);
  expect(T.tipAddedLine(150)).toBe('$150 tip added to your total.');
  expect(T.tipNoneLine(c)).toBe('No tip for Sam Caterer.');
  expect(T.tipRowWords(v('Caterer', { tip: 150 }))).toBe('$150, in your total');
  expect(T.tipRowWords(v('Restaurant private room', { tipOnBill: true }))).toBe('Already on the bill');
  expect(T.TIP_CHECK_BILL).toBe('Check the bill first. A service charge may already be on it.');
  expect(T.TIP_PLAN).toBe('Add what you plan to give');
});

test('a meal: table service, buffet, or ask', () => {
  const r = v('Restaurant private room');
  expect(T.restaurantTipLine(ev([r], { type: 'Dinner Party', foodChoices: { format: 'Plated' } }), r)).toBe('15% to 20% before tax is common (Emily Post).');
  expect(T.restaurantTipLine(ev([r], { type: 'Dinner Party', foodChoices: { format: 'Buffet' } }), r)).toBe('10% before tax is common (Emily Post).');
  expect(T.restaurantTipLine(ev([r]), r)).toBe('Ask Sam Restaurant private room if a tip is already included.');
});

test('not in this total: one open tip by name, several by count, none once answered', () => {
  expect(T.openTipsLine(ev([v('Caterer')]))).toBe('Tip for Sam Caterer');
  expect(T.openTipsLine(ev([v('Caterer'), v('Bartender'), v('Restaurant private room')]))).toBe('Tips for 3 vendors');
  expect(T.openTipsLine(ev([v('Caterer', { tip: 1 }), v('Bartender', { tipNone: true }), v('Restaurant private room', { tipOnBill: true })]))).toBeNull();
  expect(T.openTipsLine(ev([v('Caterer', { status: 'Quoted' })]))).toBeNull();
});

test('the vendor list question, her message and the closeout row ask it the approved way', () => {
  const driver = v('Shuttle / transportation');
  const q = getVendorRequiredQuestions(driver, ev([driver])).find((x) => x.key === 'gratuity');
  expect(q).toMatchObject({ question: 'Is the tip included, or extra?', value: 'Not answered yet' });
  const body = (c) => vendorMessage({ moment: 'ask', vendor: v(c), event: ev([v(c)]) }).body;
  expect(body('Shuttle / transportation')).toContain('• Is the tip included in your price, or extra?');
  expect(body('Photographer')).not.toMatch(/tip/i);
  const row = (x) => getVendorCloseoutState(x, ev([x])).find((r) => r.key === 'gratuity');
  expect(row(v('Caterer'))).toMatchObject({ label: 'Tip', value: 'Not added' });
  expect(row(v('Caterer', { tip: 150 }))).toMatchObject({ value: '$150' });
  expect(row(v('Caterer', { tipNone: true }))).toMatchObject({ value: 'No tip' });
});

// Approved WORDING-batch1b: the same question for a caterer and a bartender, on the list and in the message. Every playbook role is walked.
const roles = [...new Set(['Caterer', 'Bartender', ...ALL_PLAYBOOKS.flatMap((p) => (p.vendors || []).map((r) => r.category))])];
test.each(roles)('%s: asked about the tip exactly when the tip rule counts it as a hire', (category) => {
  const h = v(category);
  const hire = T.tipKind(h) === 'hire';
  const asked = getVendorRequiredQuestions(h, ev([h])).filter((x) => x.question === T.TIP_QUESTION);
  expect(asked).toHaveLength(hire ? 1 : 0);
  const m = vendorMessage({ moment: 'ask', vendor: h, event: ev([h]) });
  expect(((m && m.body) || '').split('• ' + T.TIP_MESSAGE_QUESTION).length - 1).toBe(hire ? 1 : 0);
});
test('a friend who cooks is not asked', () => {
  const f = v('Caterer', { isInformal: true });
  expect(getVendorRequiredQuestions(f, ev([f])).some((x) => x.key === 'gratuity')).toBe(false);
  expect(vendorMessage({ moment: 'ask', vendor: f, event: ev([f]) }).body).not.toContain(T.TIP_MESSAGE_QUESTION);
});
