// 4.14 (owner approved the words 1/1/2027): with no prices for her area every estimate says it is national; with them, none does.
import { NATIONAL_NOTE, NATIONAL_SHORT, NATIONAL_AREA_ROW, usesAreaPrices } from '../nationalNote';
import { buildVendorPlan } from '../vendorPlan';
import { hostSpending } from '../hostSpending';
import { ALL_PLAYBOOKS } from '../playbooks';

const ev = (type) => ({ id: 'n', type, date: '2027-06-12', guestCount: 25, guestEstimate: 25, vendors: [] });

test('the words, exact', () => {
  expect(NATIONAL_NOTE).toBe('A national estimate, not adjusted for your area.');
  expect(NATIONAL_SHORT).toBe('National estimate');
  expect(NATIONAL_AREA_ROW).toBe('National prices · Pick your area');
});

test('her area is any factor that is not 1', () => {
  expect(usesAreaPrices({ priceFactor: 1, itemFactors: {}, metroFactor: 1 })).toBe(false);
  expect(usesAreaPrices()).toBe(false);
  expect(usesAreaPrices({ priceFactor: 1.08 })).toBe(true);
  expect(usesAreaPrices({ itemFactors: { eggs: 0.9 } })).toBe(true);
  expect(usesAreaPrices({ metroFactor: 1.2 })).toBe(true);
});

test('the money sheet knows which it is', () => {
  expect(hostSpending(ev('Birthday')).areaPrices).toBe(false);
  expect(hostSpending(ev('Birthday'), 1.1).areaPrices).toBe(true);
});

describe.each(ALL_PLAYBOOKS.map((p) => p.type))('%s vendor price lines', (type) => {
  const national = buildVendorPlan(ev(type));
  const local = buildVendorPlan(ev(type), { metroFactor: 1.2, metroLabel: 'Boston' });
  const lines = (p) => (p.relevant ? p.categories : []).map((c) => c.estimateCopy).filter(Boolean);
  test('national says "a national estimate" beside a per-guest price; a chosen area never does', () => {
    lines(national).forEach((l) => {
      expect(l).not.toMatch(/national baseline/);
      if (/a guest/.test(l)) expect(l).toMatch(/before your quotes come in: \$[\d,]+(–\$[\d,]+)?( a (night|day))? a guest, a national estimate\.$/);
    });
    lines(local).forEach((l) => expect(l).not.toMatch(/national/i));
    if (national.relevant) expect(national.national).toBe(true);
    if (local.relevant) expect(local.national).toBe(false);
  });
});

