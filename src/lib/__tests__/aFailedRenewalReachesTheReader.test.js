// ─── A FAILED RENEWAL REACHES THE READER (live check of .6, 12/4/2026) ──────
// With an expired session and every renewal answering 503, supabase-js asked
// again for ~26 s on EVERY session read and remembered nothing, so hostv2's
// readers (each reads the session several times in a row) never finished and
// the renewal was asked 15-30 times in 45 s. The class: a failed renewal that
// never reaches the reader (no terminal state, unbounded retries). Fixed at
// the one client (lib/supabaseClient): a renewal that got no answer is
// remembered and not asked of the network again for a minute, and a session
// read ends as soon as it fails, with the session the device still holds and
// a RenewalUnreachable error.
//
// These drive the REAL auth client (the supabase-js this bundle ships) with
// a mocked network, so the timings are the client's own. Made-up account.

const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://api.example.invalid';
const KEY = 'sb-rsvpsync-auth-token';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' };
const sess = (token, ttl) => ({ access_token: token, refresh_token: 'refresh-' + token, token_type: 'bearer', expires_in: ttl, expires_at: Math.floor(Date.now() / 1000) + ttl, user: USER });

const resp = (status, body) => ({
  status, ok: status >= 200 && status < 300,
  headers: { get: (k) => (/content-type/i.test(k) ? 'application/json' : null) },
  json: async () => body, text: async () => JSON.stringify(body),
});

const isRenewal = (u) => String(u).includes('/auth/v1/token') && String(u).includes('refresh_token');

/** renewal: 'unreachable' (503) | 'thrown' (network) | 'server' (500) | 'refused' (400) | 'ok'. */
function setup({ renewal = 'unreachable', held = sess('held.token', -600) } = {}) {
  const seen = { renewals: 0, api: 0 };
  window.localStorage.clear();
  if (held) window.localStorage.setItem(KEY, JSON.stringify(held));
  global.fetch = jest.fn(async (url, init = {}) => {
    const u = String(url);
    if (isRenewal(u)) {
      seen.renewals += 1;
      if (renewal === 'thrown') throw new TypeError('Failed to fetch');
      if (renewal === 'unreachable') return resp(503, { message: 'Service Unavailable' });
      if (renewal === 'server') return resp(500, { message: 'Internal Server Error' });
      if (renewal === 'refused') return resp(400, { error: 'invalid_grant', error_description: 'Refresh Token Not Found' });
      return resp(200, sess('renewed.token', 3600));
    }
    if (u.startsWith(PROJECT + '/auth/v1/user')) return resp(200, USER);
    if (u.startsWith(API)) {
      seen.api += 1;
      const auth = (init.headers && (init.headers.Authorization || init.headers.authorization)) || '';
      return auth === 'Bearer renewed.token' ? resp(200, []) : resp(401, { detail: 'Planner authentication required' });
    }
    return resp(200, {});
  });
  process.env.REACT_APP_SUPABASE_URL = PROJECT;
  process.env.REACT_APP_SUPABASE_ANON_KEY = 'anon-key-for-tests';
  process.env.REACT_APP_API_BASE_URL = API;
  let m;
  jest.isolateModules(() => {
    m = {
      client: require('../supabaseClient'),
      apiAuth: require('../apiAuth'),
      guestMessages: require('../api/guestMessages'),
      announcements: require('../api/announcements'),
      ...require('../renewalUnreachable'),
    };
  });
  return { ...m, seen };
}

const timed = async (p) => { const t = Date.now(); const v = await p; return [v, Date.now() - t]; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

afterEach(() => {
  delete process.env.REACT_APP_SUPABASE_URL;
  delete process.env.REACT_APP_SUPABASE_ANON_KEY;
  delete process.env.REACT_APP_API_BASE_URL;
});

describe('A. the account doesn’t answer the renewal: every session read ends at once, signed in', () => {
  for (const renewal of ['unreachable', 'thrown', 'server']) {
    test(`renewal ${renewal}: serial session reads all end within seconds, with the held session and RenewalUnreachable`, async () => {
      const { client, RenewalUnreachable, seen } = setup({ renewal });
      const { supabase } = client;
      const [reads, ms] = await timed((async () => {
        const out = [];
        for (let i = 0; i < 4; i += 1) out.push(await supabase.auth.getSession());
        return out;
      })());
      expect(ms).toBeLessThan(3000);
      for (const r of reads) {
        expect(r.data.session && r.data.session.access_token).toBe('held.token');
        expect(r.error).toBeInstanceOf(RenewalUnreachable);
        expect(r.error).toBeInstanceOf(TypeError);
      }
      // Still held: a renewal that got no answer is never a sign-out.
      expect(JSON.parse(window.localStorage.getItem(KEY)).access_token).toBe('held.token');
      expect(seen.renewals).toBe(1);
    }, 10000);
  }

  test('a renewal asked while it is remembered answers RenewalUnreachable at once, and asks the network nothing', async () => {
    const { client, RenewalUnreachable, seen } = setup();
    const { supabase } = client;
    await supabase.auth.getSession();
    const [r, ms] = await timed(supabase.auth.refreshSession());
    expect(ms).toBeLessThan(200);
    expect(r.data.session).toBe(null);
    expect(r.error).toBeInstanceOf(RenewalUnreachable);
    await wait(1500); // the client's own retries in the meantime stay on this device
    expect(seen.renewals).toBe(1);
    expect(client.renewalUnreachable()).toBe(true);
  }, 10000);

  test('after the cooldown, the renewal is asked of the network once more', async () => {
    const { client, seen } = setup();
    const { supabase } = client;
    await supabase.auth.getSession();
    expect(seen.renewals).toBe(1);
    const realNow = Date.now;
    Date.now = () => realNow() + client.RENEWAL_COOLDOWN_MS + 1000;
    try {
      expect(client.renewalUnreachable()).toBe(false);
      await supabase.auth.refreshSession();
      expect(seen.renewals).toBe(2);
      expect(client.renewalUnreachable()).toBe(true);
    } finally { Date.now = realNow; }
  }, 10000);
});

describe('B. the readers say they couldn’t reach the server, within seconds', () => {
  test('a host read through authedFetch: the held token is refused, the renewal is unreachable → RenewalUnreachable (a TypeError)', async () => {
    const { apiAuth, RenewalUnreachable } = setup();
    const [err, ms] = await timed(apiAuth.authedFetch(`${API}/api/events/e1/guest-threads`).then(() => null, (e) => e));
    expect(ms).toBeLessThan(3000);
    expect(err).toBeInstanceOf(RenewalUnreachable);
  }, 10000);

  test('questions and updates read "unavailable", never "signed-out"', async () => {
    const { guestMessages, announcements, seen } = setup();
    const [[q, u], ms] = await timed(Promise.all([
      guestMessages.fetchGuestThreads('e1'),
      announcements.listAnnouncements('e1'),
    ]));
    expect(ms).toBeLessThan(3000);
    expect(q).toEqual({ ok: false, reason: 'unavailable' });
    expect(u.ok).toBe(false);
    expect(u.reason).toBe('unavailable');
    expect(seen.renewals).toBe(1);
  }, 10000);

  test('isSignedIn stays true: the device holds the session; the account just couldn’t be reached', async () => {
    const { apiAuth } = setup();
    const [v, ms] = await timed(apiAuth.isSignedIn());
    expect(ms).toBeLessThan(3000);
    expect(v).toBe(true);
  }, 10000);
});

describe('C. the account answers: nothing is remembered', () => {
  test('a refused renewal (4xx) still signs this device out, and isn’t remembered as unreachable', async () => {
    const { client, apiAuth } = setup({ renewal: 'refused' });
    const r = await client.supabase.auth.getSession();
    expect(r.data.session).toBe(null);
    expect(r.error && r.error.name).not.toBe('RenewalUnreachable');
    expect(client.renewalUnreachable()).toBe(false);
    expect(await apiAuth.isSignedIn()).toBe(false);
  }, 10000);

  test('a renewal that succeeds clears it, and the read gets the renewed session', async () => {
    const { client } = setup({ renewal: 'ok' });
    const r = await client.supabase.auth.getSession();
    expect(r.error).toBe(null);
    expect(r.data.session.access_token).toBe('renewed.token');
    expect(client.renewalUnreachable()).toBe(false);
  }, 10000);

  test('a session that hasn’t run out is read as it always was, with no renewal', async () => {
    const { client, seen } = setup({ held: sess('fresh.token', 3600) });
    const r = await client.supabase.auth.getSession();
    expect(r.error).toBe(null);
    expect(r.data.session.access_token).toBe('fresh.token');
    expect(seen.renewals).toBe(0);
  }, 10000);
});
