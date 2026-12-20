// ─── THE VENUE READ NEEDS A SIGNED-IN HOST (owner 12/19/2026) ───────────────────────────────────────────────────
// The server refuses an anonymous POST /api/venue/read (backend/tests/test_venue_read_needs_sign_in.py). So the client
// asks the account first: signed out, no request is made and the host is told to sign in; signed in, the read goes
// through the ONE account fetch (token and one renewal on a 401), never a bare fetch.
import { readVenueSite } from '../venueRead';
import { authedFetch, isSignedIn } from '../apiAuth';

jest.mock('../apiAuth', () => ({ authedFetch: jest.fn(), isSignedIn: jest.fn() }));

const SIGN_IN = 'Sign in to read a venue’s website. Type the venue instead.';
const FACTS = { name: 'Hall', kind: '', street: '', city: '', region: '', postcode: '', country: '', addressText: '', phone: '', email: '', sourceHost: 'venue.test', found: ['name'] };

beforeEach(() => { authedFetch.mockReset(); isSignedIn.mockReset(); global.fetch = jest.fn(); });

test('signed out: no request is made, and the host is told to sign in', async () => {
  isSignedIn.mockResolvedValue(false);
  const r = await readVenueSite('https://venue.example.com', { base: 'https://api.test' });
  expect(r).toEqual({ ok: false, reason: SIGN_IN });
  expect(authedFetch).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('signed in: the read goes through the account fetch, not a bare fetch', async () => {
  isSignedIn.mockResolvedValue(true);
  authedFetch.mockResolvedValue({ ok: true, status: 200, json: async () => FACTS });
  const r = await readVenueSite('https://venue.example.com', { base: 'https://api.test' });
  expect(r.ok).toBe(true);
  expect(authedFetch).toHaveBeenCalledTimes(1);
  expect(authedFetch.mock.calls[0][0]).toBe('https://api.test/api/venue/read');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('a 401 from the server reads as sign in, not as a broken page', async () => {
  isSignedIn.mockResolvedValue(true);
  authedFetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({ detail: 'Not authenticated' }) });
  const r = await readVenueSite('https://venue.example.com', { base: 'https://api.test' });
  expect(r).toEqual({ ok: false, reason: SIGN_IN });
});
