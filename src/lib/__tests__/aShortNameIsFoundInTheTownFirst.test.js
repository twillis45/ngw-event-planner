// ─── A SHORT NAME IS FOUND IN THE EVENT'S TOWN (owner report, 12/30/2026) ────
// Event town Washington, DC; "Hamilton" did not find "The Hamilton, 600 14th Street NW". Measured on public Nominatim:
// q=Hamilton answers with counties; bounded to DC it answers hotels and parks; bounded "The Hamilton" answers the
// restaurant. Every lookup here is mocked: no live call.
import { findPlaces, REVERSE_GAP_MS } from '../addressLookup';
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
    if (answers[key] === 'down') return { ok: false, status: 500 };
    if (answers[key] === 'stop') return { ok: false, status: 429 };
    return { ok: true, json: async () => answers[key] };
  };
  const ask = (q, ev = DC, extra = {}) => findPlaces(q, { town: knownTown(ev), state: 'DC', fetchImpl, cache, pace, ...extra });
  const cache = new Map();
  return { ask, asked, pace };
}
const names = (sugs) => sugs.map((s) => s.name);

test('the town is read from the event, and only when it says which town it is', () => {
  expect(knownTown(DC)).toEqual({ q: 'Washington, DC', abroad: false });
  expect(knownTown({ venueCity: 'Charleston' })).toBeNull();   // no state: which Charleston is not said
  expect(knownTown({ venueState: 'MD' })).toBeNull();
  expect(knownTown(null)).toBeNull();
});

test('"Hamilton" puts The Hamilton in the event town first; a town with that name asks no wider', async () => {
  const { ask, asked, pace } = world();
  expect(names(await ask('Hamilton'))).toEqual(['The Hamilton', 'Hamilton Hotel', 'Hamilton Park']);
  expect(asked.map((a) => a.key)).toEqual(['town', 'bare', 'the']);
  expect(asked[1].viewbox).toBe('-77.11,38.99,-76.90,38.79');
  asked.slice(1).forEach((a, i) => expect(a.at - asked[i].at).toBeGreaterThanOrEqual(REVERSE_GAP_MS));
  expect(pace.state.lastAt).toBe(asked[asked.length - 1].at);   // a /reverse after a pick waits from the last search
});

test('with no same-named place in town, the wider search follows the town matches', async () => {
  const { ask, asked } = world({ the: [] });
  expect(names(await ask('Hamilton'))).toEqual(['Hamilton Hotel', 'Hamilton Park', 'Hamilton County']);
  expect(asked.map((a) => a.key)).toEqual(['town', 'bare', 'the', 'us']);
});

test('answers are kept for the session: the same words ask nothing again, and another name asks no town box', async () => {
  const { ask, asked } = world();
  const first = await ask('Hamilton');
  expect(await ask('HAMILTON ')).toEqual(first);
  expect(asked).toHaveLength(3);
  await ask('Lincoln');
  expect(asked.filter((a) => a.key === 'town')).toHaveLength(1);
});

test('a 429 ends the search: nothing more is sent, and what was found stands', async () => {
  const box = world({ town: 'stop' });
  await expect(box.ask('Hamilton')).rejects.toThrow();
  expect(box.asked).toHaveLength(1);
  const the = world({ the: 'stop' });
  expect(names(await the.ask('Hamilton'))).toEqual(['Hamilton Hotel', 'Hamilton Park']);
  expect(the.asked.map((a) => a.key)).toEqual(['town', 'bare', 'the']);
});

test('a search that is no longer wanted sends nothing more', async () => {
  const { ask, asked } = world();
  let wanted = true;
  const p = ask('Hamilton', DC, { alive: () => { const w = wanted; if (asked.length) wanted = false; return w && !asked.length; } });
  await expect(p).rejects.toThrow();
  expect(asked).toHaveLength(1);
});

test('a request that never answers is given up on', async () => {
  const signals = [];
  const fetchImpl = (url, o) => { signals.push(o && o.signal); return new Promise(() => {}); };
  await expect(findPlaces('Hamilton', { fetchImpl, cache: new Map(), pace: { state: { lastAt: 0 } }, timeoutMs: 20 })).rejects.toThrow(/timed out/);
  expect(signals[0].aborted).toBe(true);
});

test('two searches half a second apart still send one request a second', async () => {
  jest.useFakeTimers();
  try {
    const at = [];
    const fetchImpl = async () => { at.push(Date.now()); return { ok: true, json: async () => BOX }; };   // four asks each
    const town = knownTown(DC);
    const pace = { state: { lastAt: 0 } };
    const run = async (ms) => { for (let t = 0; t < ms; t += 100) { for (let i = 0; i < 20; i += 1) await null; jest.advanceTimersByTime(100); } };
    const a = findPlaces('One name', { town, fetchImpl, cache: new Map(), pace });
    await run(500);
    const b = findPlaces('Another name', { town, fetchImpl, cache: new Map(), pace });
    await run(12000);
    await Promise.all([a, b]);
    expect(at).toHaveLength(8);
    at.slice(1).forEach((t, i) => expect(t - at[i]).toBeGreaterThanOrEqual(REVERSE_GAP_MS));
  } finally { jest.useRealTimers(); }
});

test('"The " is not tried when the town has that name, for a street, or for a name that has it', async () => {
  for (const [q, over, total] of [['Hamilton', { bare: [row('Hamilton', 5)] }, 2], ['600 14th Street', {}, 3], ['The Hamilton', {}, 2]]) {
    const { ask, asked } = world(over);
    await ask(q);
    expect(asked.filter((a) => a.key === (q === 'The Hamilton' ? 'the' : 'bare'))).toHaveLength(1);
    expect(asked).toHaveLength(total);
  }
});

test('a place both searches return is offered once', async () => {
  const { ask } = world({ the: [], us: [HOTEL, COUNTY] });
  expect(names(await ask('Hamilton')).filter((n) => n === 'Hamilton Hotel')).toHaveLength(1);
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
  expect(asked.filter((a) => a.key === 'us')).toHaveLength(1);   // the answer that came is kept
});

test('a wider search that fails keeps the town matches; with none, the lookup failed', async () => {
  expect(names(await world({ the: [], us: 'down' }).ask('Hamilton'))).toContain('Hamilton Hotel');
  await expect(world({ us: 'down', bare: [], the: [] }).ask('Hamilton')).rejects.toThrow();
});

test('nothing anywhere is an empty list, never a made-up row', async () => {
  expect(await world({ bare: [], the: [], us: [] }).ask('Hamilton')).toEqual([]);
});

