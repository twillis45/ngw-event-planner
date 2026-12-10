import { storeRunCount, lineIsAtStore, storeOfLine, runLines, runStores, shoppingRunText } from '../shoppingStoreRun';

const L = (id, where, extra) => ({ id, item: id, where, ...extra });

describe('the store header counts the run on screen', () => {
  const lines = [
    L('ribs', ['Costco', 'Butcher']),
    L('dogs', ['Costco']),
    L('buns', ['Grocery', 'Costco']),
    L('slaw', ['Grocery']),
    L('cake', ['Costco'], { friendBrings: true }),
    L('pie', ['Costco'], { broughtByCommunity: true }),
    L('chips', ['Costco'], { skipped: true }),
  ];

  test('N of M counts only lines the host buys, not skipped, at that store', () => {
    const ev = { foodGot: { ribs: true, dogs: true, slaw: true, cake: true } };
    // ribs, dogs, buns are at Costco; cake (a friend), pie (community), chips (skipped) are not hers.
    expect(storeRunCount(lines, ev, 'Costco')).toEqual({ bought: 2, total: 3 });
  });

  test('a line a friend brings is never counted, bought or not', () => {
    expect(storeRunCount([L('cake', ['Costco'], { friendBrings: true })], { foodGot: { cake: true } }, 'Costco'))
      .toEqual({ bought: 0, total: 0 });
  });

  test('a line listing two stores is in both runs, so the stores do not sum to the list', () => {
    const ev = { foodGot: {} };
    expect(lineIsAtStore(lines[2], 'Costco', {})).toBe(true);
    expect(lineIsAtStore(lines[2], 'Grocery', {})).toBe(true);
    const sum = storeRunCount(lines, ev, 'Costco').total + storeRunCount(lines, ev, 'Grocery').total;
    expect(sum).toBe(5); // 3 + 2: buns counted twice
  });

  test('the host\'s own pick (foodWhere) moves a line to that store, and the line stays listed where it also lists', () => {
    const l = L('ribs', ['Costco', 'Butcher']);
    expect(storeOfLine(l, { ribs: 'Butcher' })).toBe('Butcher');
    expect(lineIsAtStore(l, 'Butcher', { ribs: 'Butcher' })).toBe(true);
  });

  test('a community source is never a store', () => {
    expect(storeOfLine(L('x', ['Brought by the community']), {})).toBeNull(); // ...never assigned as a shop
  });

  test('the priced-store run passes its own membership test, and the same filters apply', () => {
    const ev = { foodGot: { dogs: true } };
    expect(storeRunCount(lines, ev, null, (it) => ['dogs', 'slaw', 'cake'].includes(it.id))).toEqual({ bought: 1, total: 2 });
  });

  test('no store, or no lines, is 0 of 0', () => {
    expect(storeRunCount(lines, {}, null)).toEqual({ bought: 0, total: 0 });
    expect(storeRunCount(null, {}, 'Costco')).toEqual({ bought: 0, total: 0 });
  });
});

describe('a run for a helper', () => {
  const ev = { name: 'Game night', foodGot: { dogs: true } };
  const lines = [
    { id: 'ribs', item: 'Ribs (racks)', short: 'Ribs', qty: 18, unit: 'lb', where: ['Costco', 'Butcher'] },
    { id: 'dogs', item: 'Hot dogs', qty: 14, unit: 'lb', where: ['Costco'] },
    { id: 'slaw', item: 'Slaw', qty: 2, unit: 'tubs', where: ['Grocery'] },
    { id: 'cake', item: 'Cake', where: ['Grocery'], friendBrings: true },
    { id: 'gone', item: 'Chips', where: ['Grocery'], skipped: true },
  ];

  test('only what is still to buy, hers, not skipped, at that store', () => {
    expect(runLines(lines, ev, 'Costco').map((l) => l.id)).toEqual(['ribs']);
    expect(runLines(lines, ev, null).map((l) => l.id)).toEqual(['ribs', 'slaw']);
  });

  test('stores with lines left, most first', () => {
    expect(runStores(lines, ev)).toEqual([{ store: 'Costco', left: 1 }, { store: 'Grocery', left: 1 }]);
  });

  test('one store reads as a plain list with its estimate when there is one', () => {
    expect(shoppingRunText({ event: ev, store: 'Costco', helperFirst: 'Maya', lines, range: [54, 72] })).toBe(
      // The kind the plan names rides with the item (owner 12/10, "systematic").
      'Hi Maya, here is the Costco list for Game night.\n\n[ ] Ribs (racks) \u2014 18 lb\n\nAbout $54\u2013$72 (an estimate, not live prices).');
  });

  test('no estimate line when the app has no figure; nothing at all when nothing is left', () => {
    expect(shoppingRunText({ event: ev, store: 'Grocery', lines, range: null })).toBe('The Grocery list for Game night.\n\n[ ] Slaw \u2014 2 tubs');
    expect(shoppingRunText({ event: { name: 'X', foodGot: { ribs: true, dogs: true } }, store: 'Costco', lines, range: [1, 2] })).toBe('');
  });

  test('the whole list is grouped by store', () => {
    expect(shoppingRunText({ event: ev, store: null, lines, range: null })).toBe(
      'The shopping list for Game night.\n\nCOSTCO\n[ ] Ribs (racks) \u2014 18 lb\n\nGROCERY\n[ ] Slaw \u2014 2 tubs');
  });
});
