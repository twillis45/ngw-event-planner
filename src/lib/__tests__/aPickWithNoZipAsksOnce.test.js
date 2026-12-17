// ─── A PICK WITH NO POSTCODE ASKS ONCE (owner, 12/17/2026) ───────────────────
// A search result the lookup returned with no postcode makes ONE Nominatim
// /reverse call (its own lat/lon) and keeps the postcode that returns, through
// the same reader every other ZIP uses (placeZip). A pick with a postcode makes
// no call; a failed, slow or empty answer leaves the pick exactly as it was.
// Every network call here is a stub; addresses are made up.
import { nominatimToSuggestion } from '../addressSuggest';
import { pickWithZip, REVERSE_GAP_MS } from '../addressLookup';
import { setVenue, addressPickFields } from '../venueFor';
import { typedPlaceEdit } from '../typedPlaceEdit';

const row = (over = {}) => ({
  name: '', display_name: '100, Example Ln, Annapolis, Anne Arundel County, Maryland, United States',
  lat: '38.97', lon: '-76.49',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', country_code: 'us', ...over },
});
const reply = (body, ok = true, status = 200) => ({ ok, status, json: async () => body });
const US_ZIP = { address: { postcode: '21401', country_code: 'us' } };
// A clock the test owns: sleep() advances it, so the gap is measured, never waited.
const clock = () => { const c = { t: 1e6, sleeps: [] }; c.now = () => c.t; c.sleep = async (ms) => { c.sleeps.push(ms); c.t += ms; }; return c; };
const opts = (fetchImpl, c = clock()) => ({ fetchImpl, now: c.now, sleep: c.sleep, state: { lastAt: 0 } });

describe('a pick with no postcode', () => {
  test('makes ONE /reverse call from its own lat/lon and keeps the postcode', async () => {
    const pick = nominatimToSuggestion(row());
    expect(pick.zip).toBe('');
    const f = jest.fn(async () => reply(US_ZIP));
    const out = await pickWithZip(pick, opts(f));
    expect(f).toHaveBeenCalledTimes(1);
    const url = String(f.mock.calls[0][0]);
    expect(url).toMatch(/^https:\/\/nominatim\.openstreetmap\.org\/reverse\?/);
    expect(url).toMatch(/lat=38\.97(&|$)/);
    expect(url).toMatch(/lon=-76\.49(&|$)/);
    expect(url).toMatch(/addressdetails=1/);
    expect(out.zip).toBe('21401');
    expect(out.line).toBe('100 Example Ln, Annapolis, MD 21401');
    expect(out.street).toBe('100 Example Ln');
  });

  test('the postcode is saved through the same writers as a looked-up one', async () => {
    const pick = await pickWithZip(nominatimToSuggestion(row()), opts(async () => reply(US_ZIP)));
    expect(setVenue({}, { resolved: pick }).venueZip).toBe('21401');
    expect(addressPickFields({}, pick, pick.label).venueZip).toBe('21401');
    const hall = await pickWithZip(nominatimToSuggestion({ ...row(), name: 'Example Hall', address: { city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', country_code: 'us' } }), opts(async () => reply(US_ZIP)));
    expect(typedPlaceEdit({}, 'Example Hall', { pick: hall }).patch.venueZip).toBe('21401');
  });

  test.each([
    ['a failed answer (429)', () => reply('<html>', false, 429)],
    ['a thrown request', () => { throw new Error('offline'); }],
    ['an answer that is not JSON', () => ({ ok: true, json: async () => { throw new Error('bad json'); } })],
    ['an answer with no postcode', () => reply({ address: { country_code: 'us' } })],
    ['a postcode from outside the US', () => reply({ address: { postcode: '10115', country_code: 'de' } })],
    ['an error body', () => reply({ error: 'Unable to geocode' })],
  ])('%s leaves the pick exactly as it was, with no throw', async (_n, answer) => {
    const pick = nominatimToSuggestion(row());
    const out = await pickWithZip(pick, opts(async () => answer()));
    expect(out).toBe(pick);
    expect(out.zip).toBe('');
    expect(setVenue({}, { resolved: out }).venueZip).toBe('');
  });

  test('a request that never answers is cut off and leaves the pick as it was', async () => {
    const pick = nominatimToSuggestion(row());
    const hang = jest.fn((_u, { signal }) => new Promise((_r, rej) => signal.addEventListener('abort', () => rej(new Error('aborted')))));
    const out = await pickWithZip(pick, { ...opts(hang), timeoutMs: 20 });
    expect(hang).toHaveBeenCalledTimes(1);
    expect(out).toBe(pick);
  });

  test('without coordinates there is nothing to ask: no call', async () => {
    const f = jest.fn(async () => reply(US_ZIP));
    const pick = { ...nominatimToSuggestion(row()), lat: null, lon: null };
    expect(await pickWithZip(pick, opts(f))).toBe(pick);
    expect(f).not.toHaveBeenCalled();
  });
});

describe('a pick that already has its postcode', () => {
  test('makes no call at all and comes back as the same object', async () => {
    const f = jest.fn(async () => reply(US_ZIP));
    const pick = nominatimToSuggestion(row({ postcode: '21403' }));
    expect(pick.zip).toBe('21403');
    expect(await pickWithZip(pick, opts(f))).toBe(pick);
    expect(f).not.toHaveBeenCalled();
  });
  test('nothing picked: no call', async () => {
    const f = jest.fn();
    expect(await pickWithZip(null, opts(f))).toBe(null);
    expect(f).not.toHaveBeenCalled();
  });
});

describe('the one-request-a-second policy', () => {
  test('a /reverse straight after another Nominatim request waits out the second', async () => {
    const c = clock();
    const o = opts(async () => reply(US_ZIP), c);
    o.state.lastAt = c.now() - 200;           // the search call, 200 ms ago
    await pickWithZip(nominatimToSuggestion(row()), o);
    expect(c.sleeps).toEqual([REVERSE_GAP_MS - 200]);
  });
  test('after a quiet second it does not wait, and it records its own call', async () => {
    const c = clock();
    const o = opts(async () => reply(US_ZIP), c);
    o.state.lastAt = c.now() - 5000;
    await pickWithZip(nominatimToSuggestion(row()), o);
    expect(c.sleeps).toEqual([]);
    expect(o.state.lastAt).toBe(c.now());
  });
});
