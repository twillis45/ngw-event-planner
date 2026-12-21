import { isOrderVendor, orderWay } from '../orderVendor';
import { vendorObligations } from '../vendorObligations';
import { getVendorNextAction, vendorCoiRequirement, getVendorChallengeSummary } from '../vendorIntelligence';
import { getVendorRequiredQuestions } from '../vendorQuestions';
import { silentVendors } from '../vendorContact';
import { useFrozenClock } from '../../testUtils/frozenClock';

// Frozen on the day it was written: the fixture event is dated 12/20, and on 12/21 it was in the past (CI red).
useFrozenClock('2026-12-11T12:00:00.000Z');

// Owner 12/11/2026 6:15: a Pizza Hut or Chipotle order needs no deposit, contract or chase.
const ev = { id: 'e', date: '2026-12-20', guests: [], vendors: [] };
const pizza = { id: 'p', name: 'Pizza Hut', category: 'Catering', status: 'Confirmed', cost: 120, depositPaid: false, contractSigned: false };
const bbq = { id: 'b', name: 'Smoke & Co', category: 'Catering', status: 'Confirmed', cost: 2400, depositPaid: false, contractSigned: false, notes: 'full-service, on-site smoker' };

describe('an order is not a booking', () => {
  test('chains and takeout read as orders; a full-service caterer does not', () => {
    expect(isOrderVendor(pizza)).toBe(true);
    expect(isOrderVendor({ name: 'Chipotle', category: 'Food' })).toBe(true);
    expect(isOrderVendor({ name: 'Mama Rosa', category: 'Restaurant', notes: 'pickup trays' })).toBe(true);
    expect(isOrderVendor(bbq)).toBe(false);
    expect(isOrderVendor({ name: 'Bloom', category: 'Florist' })).toBe(false);
    expect(isOrderVendor({ name: 'Pizza Hut', category: 'Catering', serviceMode: 'service' })).toBe(false);
    expect(orderWay({ name: 'Pizza Hut', serviceMode: 'delivery' })).toBe('delivery');
  });
  test('no deposit, contract or insurance for an order; the caterer keeps them', () => {
    const o = vendorObligations({ ...ev, vendors: [pizza, bbq] });
    const forPizza = o.filter((x) => x.vendorId === 'p').map((x) => x.label).join(' | ');
    const forBbq = o.filter((x) => x.vendorId === 'b').map((x) => x.label).join(' | ');
    expect(/deposit|contract|certificate/i.test(forPizza)).toBe(false);
    expect(/pickup or delivery time/i.test(forPizza)).toBe(true);
    expect(/deposit/i.test(forBbq) && /contract/i.test(forBbq)).toBe(true);
    expect(vendorCoiRequirement(pizza, ev).level).toBe('not_needed');
  });
  test('the next action is the order, not paperwork', () => {
    const a = getVendorNextAction(pizza, ev);
    expect(/contract|deposit/i.test(a.title)).toBe(false);
    expect(/time/i.test(a.title)).toBe(true);
    const ch = getVendorChallengeSummary(pizza, ev);
    expect(ch.documents.level).toBe('safe');
  });
  test('order questions ask about the order only; an order is never chased', () => {
    const qs = getVendorRequiredQuestions(pizza, ev).map((q) => q.key).join(',');
    expect(qs).toBe('orderPlaced,orderCount,orderTime,storeContact');
    const old = { ...pizza, lastContactedAt: '2026-11-01', contactLog: [{ at: '2026-11-01', source: 'host-logged' }] };
    expect(silentVendors({ ...ev, vendors: [old] }, new Date('2026-12-11')).length).toBe(0);
  });
});
