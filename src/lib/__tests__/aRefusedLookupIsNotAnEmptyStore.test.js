// REVIEW-eggs2 (12/29/2026): the store service refusing every item is a failed lookup, not a store with no prices.
const answer = (results) => jest.fn(async () => ({ ok: true, json: async () => ({ configured: true, results }) }));
const load = () => {
  let mod;
  jest.isolateModules(() => { process.env.REACT_APP_API_BASE_URL = 'https://api.test'; mod = require('../storePrices'); });
  return mod;
};
const ITEMS = [{ name: 'Eggs' }, { name: 'Ham' }];

afterEach(() => { delete global.fetch; });

test('every item refused: unavailable, so the store is not picked', async () => {
  global.fetch = answer(ITEMS.map((i) => ({ name: i.name, matched: false, failed: true })));
  expect((await load().storePrices(ITEMS, '097')).reason).toBe('unavailable');
});

test('some refused: the lookup stands', async () => {
  global.fetch = answer([{ name: 'Eggs', matched: false, failed: true }, { name: 'Ham', matched: false }]);
  expect((await load().storePrices(ITEMS, '097')).reason).toBe(null);
});
