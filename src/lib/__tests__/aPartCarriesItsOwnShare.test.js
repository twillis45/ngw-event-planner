import { shareBundles } from '../shoppingPriceRule';

// Owner 12/10/2026, "stop bundling": hot dogs and links read "with the burger patties".
describe('a bundled part carries its own share of the dish estimate', () => {
  const list = [
    { id: 'b', item: 'Burger patties', qty: 2, unit: 'lb', low: 30, high: 60, priceCovers: ['h', 's'], priceNote: 'covers hot dogs and links' },
    { id: 'h', item: 'Hot dogs', qty: 1, unit: 'lb', low: 0, high: 0, pricedWith: 'b', priceNote: 'with the burger patties' },
    { id: 's', item: 'Sausage links', qty: 1, unit: 'lb', low: 0, high: 0, pricedWith: 'b', priceNote: 'with the burger patties' },
  ];
  it('shares by quantity in one unit; the total does not move', () => {
    const out = shareBundles(list);
    expect(out.map((x) => x.low)).toEqual([14, 8, 8]);
    expect(out.map((x) => x.high)).toEqual([30, 15, 15]);
    expect(out.reduce((a, x) => a + x.low, 0)).toBe(30);
    expect(out.reduce((a, x) => a + x.high, 0)).toBe(60);
    expect(out[1].pricedWith).toBeUndefined();
    expect(out[1].priceNote).toBeNull();
    expect(out[0].priceCovers).toBeUndefined();
  });
  it('shares evenly across mixed units', () => {
    const mixed = list.map((x) => (x.id === 's' ? { ...x, unit: 'links' } : x));
    expect(shareBundles(mixed).map((x) => x.high)).toEqual([20, 20, 20]);
  });
  it('leaves a list with no bundles as it was', () => {
    const plain = [{ id: 'a', low: 1, high: 2 }];
    expect(shareBundles(plain)).toBe(plain);
  });
});
