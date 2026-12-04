// ─── AN UNCONFIGURED BUILD PROMISES NO STORE (moved from the e2e
// threeLayersOfPrice "UNCONFIGURED BUILD PROMISES NOTHING", 12/4/2026) ───────
// e2e:build always bakes REACT_APP_API_BASE_URL (and the build guard refuses
// any other bundle), so the browser suite can never reach the unconfigured
// path; its test could only skip. The promise is decided here, in
// lib/storePrices: with no API base, the store layer says it is not
// configured, and neither lookup touches the network, so the shell (which
// gates every store offer on isStorePricesConfigured) shows none.
const load = (base) => {
  let mod;
  const prev = process.env.REACT_APP_API_BASE_URL;
  if (base == null) delete process.env.REACT_APP_API_BASE_URL; else process.env.REACT_APP_API_BASE_URL = base;
  jest.isolateModules(() => { mod = require('../storePrices'); });
  if (prev == null) delete process.env.REACT_APP_API_BASE_URL; else process.env.REACT_APP_API_BASE_URL = prev;
  return mod;
};

describe('with no API base', () => {
  let fetchSpy;
  beforeEach(() => { fetchSpy = jest.fn(() => Promise.reject(new Error('no network in this test'))); global.fetch = fetchSpy; });
  afterEach(() => { delete global.fetch; });

  test('the store layer says it is not configured', () => {
    expect(load(null).isStorePricesConfigured()).toBe(false);
  });
  test('finding stores promises nothing and calls nothing', async () => {
    const r = await load(null).nearbyStores('21014');
    expect(r).toEqual({ configured: false, stores: [], reason: 'no-backend' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  test('pricing a list promises nothing and calls nothing', async () => {
    const r = await load(null).storePrices([{ name: 'Ice', term: 'ice' }], '01400943');
    expect(r).toMatchObject({ configured: false, results: [], reason: 'no-backend' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('with an API base (what e2e:build bakes)', () => {
  test('the store layer is configured', () => {
    expect(load('https://e2e-mock.invalid').isStorePricesConfigured()).toBe(true);
  });
});

// The shell gates every store offer on this one function, so the unit above
// is the whole promise. Pinned here so the gate cannot quietly move.
describe('the shell asks before it offers', () => {
  const fs = require('fs');
  const path = require('path');
  const shell = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'hostv2', 'src', 'HostShellV2.jsx'), 'utf8');
  test('the store-price offer renders only behind isStorePricesConfigured()', () => {
    expect(shell).toMatch(/isStorePricesConfigured\(\)\s*&&/);
  });
});
