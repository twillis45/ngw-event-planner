import { expect, it, vi, beforeEach } from 'vitest';

// "Find fares" spends our Duffel quota, so the backend now needs a signed-in host (owner, 12/22/2026). The search goes
// through authedFetch (which carries the token and renews it once), and a 401 is said as "Sign in to find fares".
vi.stubEnv('VITE_FARES_URL', 'https://api.test/api/fares/search');
const authedFetch = vi.hoisted(() => vi.fn());
vi.mock('@app/lib/apiAuth', () => ({ authedFetch, authHeaders: vi.fn(), isSignedIn: vi.fn() }));
import { findFares } from '../src/fareService.js';

const SEARCH = { from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' };
beforeEach(() => { authedFetch.mockReset(); });

it('the search goes through authedFetch, once, to the search address', async () => {
  authedFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'none', offers: [] }) });
  await findFares(SEARCH);
  expect(authedFetch).toHaveBeenCalledTimes(1);
  const [url, init] = authedFetch.mock.calls[0];
  expect(url).toBe('https://api.test/api/fares/search');
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body)).toEqual({ origin: 'IAD', destination: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
});

it('OUR 401 (the sign-in gate) comes back as signed_out so the app can say "Sign in to find fares"', async () => {
  authedFetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
  expect(await findFares(SEARCH)).toMatchObject({ status: 'unreachable', reason: 'signed_out', offers: [] });
});

it('Duffel\'s own 401, relayed inside a 200 answer, keeps its code and is not "signed out"', async () => {
  authedFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'unreachable', reason: 'http_401:authentication_error:access_token_not_found', offers: [] }) });
  expect(await findFares(SEARCH)).toMatchObject({ reason: 'http_401:authentication_error:access_token_not_found' });
});

it('a dropped connection is still "network"', async () => {
  authedFetch.mockRejectedValue(new TypeError('Failed to fetch'));
  expect(await findFares(SEARCH)).toMatchObject({ status: 'unreachable', reason: 'network' });
});
