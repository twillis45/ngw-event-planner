import { packsToCover } from '../knowledge/storeUnitMap';

describe('how many packages (owner 12/10)', () => {
  it('2.7 lbs of sausage in 14 oz packs is 4 packs', () => {
    const r = packsToCover({ qty: 2.7, unit: 'lbs', size: '14 oz', price: 6.99 });
    expect(r.packs).toBe(4);
    expect(r.total).toBeCloseTo(27.96, 2);
  });
  it('says nothing across measures', () => {
    expect(packsToCover({ qty: 25, unit: 'buns', size: '14 oz', price: 3 })).toBe(null);
  });
});
