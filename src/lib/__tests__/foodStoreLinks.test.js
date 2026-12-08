// The Instacart queue, the one search term, and the per-store Maps and site links.
// Written before the code: every import below is missing until the build.
import { instacartQueue, instacartTerm, instacartSearchUrl } from '../instacart';
import { storeMapsUrl, retailerSite, storeLinks } from '../storeLinks';

const line = (o) => ({ id: 'x', item: 'Blue crabs', group: 'Food', ...o });

describe('instacartQueue: one source for the step-through and its count', () => {
  const list = [
    line({ id: 'a', item: 'Blue crabs', group: 'Food' }),
    line({ id: 'b', item: 'Lemonade', group: 'Drinks' }),
    line({ id: 'c', item: 'Peach cobbler', group: 'Dessert' }),
    line({ id: 'd', item: 'Balloon arch', group: 'Supplies' }),
    line({ id: 'e', item: 'Tent rental', group: 'Supplies' }),
    line({ id: 'f', item: 'Old Bay', group: 'Food', skipped: true }),
    line({ id: 'g', item: 'Ribs', group: 'Food', broughtByCommunity: true }),
    line({ id: 'h', item: 'Corn', group: 'Food' }),
    line({ id: 'i', item: '', group: 'Food' }),
    null,
  ];
  test('Supplies lines are not in the queue', () => {
    expect(instacartQueue(list, {}).map((l) => l.id)).toEqual(['a', 'b', 'c', 'h']);
  });
  test('bought, skipped and brought-by-someone lines are not in it either', () => {
    expect(instacartQueue(list, { a: true }).map((l) => l.id)).toEqual(['b', 'c', 'h']);
  });
  test('a missing list or foodGot is an empty queue, not a throw', () => {
    expect(instacartQueue(undefined, undefined)).toEqual([]);
    expect(instacartQueue(list).length).toBe(4);
  });
});

describe('instacartTerm: one search term per line, shared by the queue and the item sheet', () => {
  test('falls back to the short name, then the item', () => {
    expect(instacartTerm({ id: 'zz-none', item: 'Blue crabs', short: 'Crabs' })).toBe('Crabs');
    expect(instacartTerm({ id: 'zz-none', item: 'Blue crabs' })).toBe('Blue crabs');
  });
  test('builds the same URL the stepper opens', () => {
    expect(instacartSearchUrl(instacartTerm({ id: 'zz-none', item: 'Blue crabs' })))
      .toBe('https://www.instacart.com/store/s?k=Blue%20crabs');
  });
});

describe('storeMapsUrl: only the area the host entered, never a guess', () => {
  test('no area, no link', () => {
    expect(storeMapsUrl('Costco', '')).toBeNull();
    expect(storeMapsUrl('Costco', null)).toBeNull();
    expect(storeMapsUrl('', '20745')).toBeNull();
  });
  test('a ZIP or a town builds a Maps search for that store near it', () => {
    expect(storeMapsUrl('Costco', '20745'))
      .toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Costco near 20745'));
    expect(storeMapsUrl('Grocery', 'Annapolis, MD, US'))
      .toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Grocery near Annapolis, MD, US'));
  });
});

describe('storeMapsUrl: a store that names its own town is searched by name', () => {
  test('no "near" appended, but still no link without an area', () => {
    expect(storeMapsUrl("Captain White's Seafood (Oxon Hill, MD)", 'Annapolis, MD, US'))
      .toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent("Captain White's Seafood (Oxon Hill, MD)"));
    expect(storeMapsUrl("Captain White's Seafood (Oxon Hill, MD)", '')).toBeNull();
  });
});

describe('retailerSite: only where the retailer is known', () => {
  test('known retailers open their own search for the item', () => {
    expect(retailerSite('Costco', 'Old Bay')).toEqual({ name: 'Costco', url: 'https://www.costco.com/CatalogSearch?keyword=Old%20Bay' });
    expect(retailerSite("Lowe's", 'tent').url).toBe('https://www.lowes.com/search?searchTerm=tent');
    expect(retailerSite('Walmart', 'ice').url).toBe('https://www.walmart.com/search?q=ice');
    expect(retailerSite('Target', 'ice').name).toBe('Target');
    expect(retailerSite('Amazon', 'ice').url).toBe('https://www.amazon.com/s?k=ice');
    expect(retailerSite('Home Depot', 'ice').url).toBe('https://www.homedepot.com/s/ice');
  });
  test('a local or generic store has no site, and Instacart is never offered as a store', () => {
    expect(retailerSite('Grocery', 'ice')).toBeNull();
    expect(retailerSite('Butcher', 'ice')).toBeNull();
    expect(retailerSite('Instacart', 'ice')).toBeNull();
    expect(retailerSite('', 'ice')).toBeNull();
  });
});

describe('storeLinks: what a store chip offers', () => {
  test('both, either, or nothing', () => {
    const both = storeLinks('Costco', { area: '20745', term: 'Old Bay' });
    expect(both.maps).toMatch(/google\.com\/maps/);
    expect(both.site.name).toBe('Costco');
    const mapsOnly = storeLinks('Grocery', { area: '20745', term: 'Old Bay' });
    expect(mapsOnly.maps).toBeTruthy();
    expect(mapsOnly.site).toBeNull();
    const siteOnly = storeLinks('Costco', { area: '', term: 'Old Bay' });
    expect(siteOnly.maps).toBeNull();
    expect(siteOnly.site).toBeTruthy();
    expect(storeLinks('Grocery', { area: '', term: 'x' })).toBeNull();
  });
});
