// ─── A SHORT NAME IS FOUND IN THE EVENT'S TOWN (owner report, 12/30/2026) ────
// Event town Washington, DC; "Hamilton" did not find "The Hamilton, 600 14th Street NW". Measured on public Nominatim:
// q=Hamilton answers with counties; bounded to DC it answers hotels and parks; bounded "The Hamilton" answers the
// restaurant. Every lookup here is mocked: no live call.
import { findPlaces, nominatimTurn, REVERSE_GAP_MS } from '../addressLookup';
import { knownTown } from '../addressSuggest';

const DC = { venueCity: 'Washington', venueState: 'DC' };
const BOX = [{ boundingbox: ['38.79', '38.99', '-77.11', '-76.90'], display_name: 'Washington, District of Columbia, United States' }];
const row = (name, n, city = 'Washington', iso = 'US-DC') => ({ name, lat: '38.9', lon: '-77.' + n, display_name: `${name}, ${n} Example St, ${city}, United States`,
  address: { house_number: String(n), road: 'Example St', city, 'ISO3166-2-lvl4': iso, country_code: 'us' } });
const HOTEL = row('Hamilton Hotel', 1001), PARK = row('Hamilton Park', 4), THE = row('The Hamilton', 600), COUNTY = row('Hamilton County', 7, 'Cincinnati', 'US-OH');

function world(over = {}) {
  const answers = { town: BOX, bare: [HOTEL, PARK], the: [THE], us: [COUNTY], any: [], ...over };
  const asked = [];
  let t = 0;
  const pace = { now: () => t, sleep: async (ms) => { t += ms; }, state: { lastAt: -REVERSE_GAP_MS } };
  const fetchImpl = async (url) => {
    const u = new URL(url), q = u.searchParams.get('q'), bounded = u.searchParams.get('bounded') === '1';
    const key = bounded ? (/^the /i.test(q) ? 'the' : 'bare') : q === 'Washington, DC' ? 'town' : u.searchParams.get('countrycodes') ? 'us' : 'any';
    asked.push({ key, q, at: t, viewbox: u.searchParams.get('viewbox') });
    if (answers[key] === 'down') return { ok: false, status: 429 };
    return { ok: true, json: async () => answers[key] };
  };
  const ask = (q, ev = DC, extra = {}) => findPlaces(q, { town: knownTown(ev), state: 'DC', fetchImpl, boxes, pace, ...extra });
  const boxes = new Map();
  return { ask, asked, pace };
}
const names = (sugs) => sugs.map((s) => s.name);

test('the town is read from the event, and only when it says which town it is', () => {
  expect(knownTown(DC)).toEqual({ q: 'Washington, DC', abroad: false });
  expect(knownTown({ venueCity: 'Charleston' })).toBeNull();   // no state: which Charleston is not said
  expect(knownTown({ venueState: 'MD' })).toBeNull();
  expect(knownTown(null)).toBeNull();
});

test('"Hamilton" puts The Hamilton in the event town first, then the town matches, then the wider search', async () => {
  const { ask, asked, pace } = world();
  expect(names(await ask('Hamilton'))).toEqual(['The Hamilton', 'Hamilton Hotel', 'Hamilton Park', 'Hamilton County']);
  expect(asked.map((a) => a.key)).toEqual(['town', 'bare', 'the', 'us']);
  expect(asked[1].viewbox).toBe('-77.11,38.99,-76.90,38.79');
  asked.slice(1).forEach((a, i) => expect(a.at - asked[i].at).toBeGreaterThanOrEqual(REVERSE_GAP_MS));
  expect(pace.state.lastAt).toBe(asked[asked.length - 1].at);   // a /reverse after a pick waits from the last search
});

test('the town box is looked up once', async () => {
  const { ask, asked } = world();
  await ask('Hamilton');
  await ask('Hamilton');
  expect(asked.filter((a) => a.key === 'town')).toHaveLength(1);
});

test('"The " is not tried when the town has that name, for a street, or for a name that has it', async () => {
  for (const [q, over] of [['Hamilton', { bare: [row('Hamilton', 5)] }], ['600 14th Street', {}], ['The Hamilton', {}]]) {
    const { ask, asked } = world(over);
    await ask(q);
    expect(asked.filter((a) => a.key === (q === 'The Hamilton' ? 'the' : 'bare'))).toHaveLength(1);
    expect(asked).toHaveLength(3);
  }
});

test('a place both searches return is offered once', async () => {
  const { ask } = world({ us: [THE, COUNTY] });
  expect(names(await ask('Hamilton')).filter((n) => n === 'The Hamilton')).toHaveLength(1);
});

test('two addresses the map names and pins alike are both offered', async () => {
  const twin = { ...COUNTY, address: { ...COUNTY.address, house_number: '9' } };
  const { ask } = world({ us: [COUNTY, twin] });
  expect(await ask('Hamilton', {})).toHaveLength(2);
});

test('with no town, the two wider asks are the whole search, as before', async () => {
  const { ask, asked } = world({ us: [] });
  await ask('Hamilton', {});
  expect(asked.map((a) => a.key)).toEqual(['us', 'any']);
});

test('a town search that fails costs nothing: the wider search still answers, and the box is asked again next time', async () => {
  const { ask, asked } = world({ town: 'down' });
  expect(names(await ask('Hamilton'))).toEqual(['Hamilton County']);
  await ask('Hamilton');
  expect(asked.filter((a) => a.key === 'town')).toHaveLength(2);
});

test('a wider search that fails keeps the town matches; with none, the lookup failed', async () => {
  expect(names(await world({ us: 'down' }).ask('Hamilton'))).toContain('The Hamilton');
  await expect(world({ us: 'down', bare: [], the: [] }).ask('Hamilton')).rejects.toThrow();
});

test('nothing anywhere is an empty list, never a made-up row', async () => {
  expect(await world({ bare: [], the: [], us: [] }).ask('Hamilton')).toEqual([]);
});

