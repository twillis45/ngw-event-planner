// ─── A SIGNED-IN HOST IS TOLD THE REAL CAUSE (owner's iPad, 12/4/2026) ───────
// Signed in on v2026.12.04.1, the owner read "Sign in to post updates", "Sign
// in to see guests' questions" and, on Send the invite, "Your latest changes
// didn't save, so nothing was sent. Check your connection". Two classes of
// bug, each swept here rather than fixed in one spot (owner rule, 12/4: "Fixes
// have to be systematic"):
//   A. AN ERROR NAMES A CAUSE IT NEVER CHECKED. The send gate said "check your
//      connection" for every save that was not in the account: a plan held for
//      another account, a refused sign-in, a plan never uploaded, a slow save.
//      Now each cause has its own words, and "connection" is said only for a
//      network failure.
//   B. A SERVER 401 IS READ AS "SIGNED OUT" WITHOUT ASKING THE ACCOUNT. Every
//      host read that turns a 401 into "Sign in to…" now goes through one
//      reader (apiAuth.authedFetch), which renews the session once and asks
//      again, so a refused token either recovers or really signs out, and the
//      shell and every page then agree.
//   C. SIGNING OUT ON ONE DEVICE SIGNED OUT EVERY DEVICE. supabase-js signs out
//      'global' by default; the other devices kept a token the server refuses.
//      Every sign-out in both apps is now this device's own.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { readyToSend, SEND_GATE, sendGateVerdict } from '../sendGate';
import { SYNC_STATUS } from '../api/syncState';

const ROOT = join(__dirname, '..', '..', '..');
const walk = (dir, out = []) => {
  for (const n of readdirSync(dir)) {
    if (n === 'node_modules' || n === '__tests__' || n.startsWith('dist')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(js|jsx|mjs)$/.test(n)) out.push(p);
  }
  return out;
};
const rel = (p) => p.slice(ROOT.length + 1);

const ev = { id: 'watch-1', name: 'Game night' };
const gate = (status, extra = {}) => readyToSend(ev, {
  status: () => (typeof status === 'function' ? status() : status), inFlight: () => false, flush: async () => {}, sleep: async () => {},
  signedIn: true, online: () => true, error: () => null, upload: async () => {}, ...extra,
});

describe('A. the send gate names the cause it checked', () => {
  test('signed in, and the plan never reached the account: the send uploads it, then goes', async () => {
    let s = SYNC_STATUS.LOCAL_ONLY;
    const uploaded = [];
    const g = await gate(() => s, { upload: async (e) => { uploaded.push(e.id); s = SYNC_STATUS.SYNCED; } });
    expect(uploaded).toEqual(['watch-1']);
    expect(g).toEqual({ ok: true });
  });

  test('signed out, never in an account: sign in (unchanged)', async () => {
    const g = await gate(SYNC_STATUS.LOCAL_ONLY, { signedIn: false });
    expect(g.kind).toBe('signin');
  });

  test('offline: only then does it say "check your connection"', async () => {
    const g = await gate(SYNC_STATUS.SYNC_FAILED, { online: () => false, error: () => 'Failed to fetch' });
    expect(g.kind).toBe('offline');
    expect(g.message).toMatch(/connection/);
  });

  test('a refused sign-in says to sign in again, never the connection', async () => {
    const g = await gate(SYNC_STATUS.SYNC_FAILED, { error: () => 'JWT expired' });
    expect(g.kind).toBe('signin-again');
    expect(g.message).not.toMatch(/connection/i);
  });

  test('a plan held for another account names that account', async () => {
    const g = await gate(SYNC_STATUS.NOT_IN_ACCOUNT, { account: () => ({ email: 'other@example.com' }) });
    expect(g.kind).toBe('elsewhere');
    expect(g.message).toMatch(/other@example\.com/);
    expect(g.message).not.toMatch(/connection/i);
  });

  test('a save still on its way says so', async () => {
    const g = await gate(SYNC_STATUS.PENDING);
    expect(g.kind).toBe('saving');
    expect(g.message).not.toMatch(/connection/i);
  });

  // THE SWEEP: every status the gate can read, with every kind of recorded
  // error, online and off. "connection" only ever appears for a network cause.
  test('SWEEP: no verdict blames the connection unless the connection failed', () => {
    const errors = [null, 'JWT expired', 'new row violates row-level security policy (42501)', 'Service Unavailable', 'Failed to fetch', 'Save didn’t reach the cloud'];
    const bad = [];
    for (const status of Object.values(SYNC_STATUS)) for (const err of errors) for (const online of [true, false]) for (const signedIn of [true, false]) {
      const v = sendGateVerdict({ status, signedIn, error: err, online, account: null });
      const network = !online || /failed to fetch|network|load failed|timed? ?out/i.test(String(err || ''));
      if (!v.ok && /connection/i.test(v.message) && !network) bad.push(`${status} · ${err} · online=${online} · signedIn=${signedIn}`);
      if (!v.ok && signedIn && /^Sign in to/.test(v.message)) bad.push(`signed in, told to sign in: ${status} · ${err}`);
    }
    expect(bad).toEqual([]);
  });

  test('every gate message is a whole sentence and says nothing was sent', () => {
    for (const [k, m] of Object.entries(SEND_GATE)) {
      expect([k, /nothing was sent|nothing was sent yet/i.test(m)]).toEqual([k, true]);
    }
  });
});

describe('B. a 401 is never read as "signed out" without asking the account', () => {
  // Every client module that turns a 401 into 'signed-out' must read it through
  // the one reader that renews the session and asks again first.
  test('SWEEP: every module mapping 401 to signed-out uses apiAuth.authedFetch', () => {
    const files = walk(join(ROOT, 'src', 'lib'));
    const bad = files.filter((f) => {
      const src = readFileSync(f, 'utf8');
      const maps401 = /401[^\n]{0,60}signed-out|signed-out[^\n]{0,60}401/.test(src);
      return maps401 && !/authedFetch/.test(src);
    }).map(rel);
    expect(bad).toEqual([]);
  });

  test('authedFetch renews the session once on a 401 and asks again', async () => {
    jest.resetModules();
    const refresh = jest.fn(async () => ({ data: { session: { access_token: 'new' } }, error: null }));
    let token = 'old';
    jest.doMock('../supabaseClient', () => ({
      isSupabaseConfigured: () => true,
      supabase: { auth: { getSession: async () => ({ data: { session: { access_token: token } } }), refreshSession: async () => { token = 'new'; return refresh(); } } },
    }));
    const { authedFetch } = require('../apiAuth');
    const seen = [];
    global.fetch = jest.fn(async (_u, init) => { seen.push(init.headers.Authorization); return { status: init.headers.Authorization === 'Bearer new' ? 200 : 401, ok: init.headers.Authorization === 'Bearer new' }; });
    const res = await authedFetch('https://api.example.invalid/x', { method: 'GET' });
    expect(res.status).toBe(200);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(['Bearer old', 'Bearer new']);
    jest.dontMock('../supabaseClient');
  });
});

// A RENEWAL THAT COULDN'T REACH THE ACCOUNT IS NOT A SIGN-OUT (PR #464,
// 12/4/2026; class A: a cause it never checked). On a 401, authedFetch asks
// the account to renew. When that ask fails on the network (offline, a fetch
// that threw, a timeout), the account never answered, so "signed out" was a
// guess. It now rejects the way a dropped connection does, and each reader
// says what it says for a lost connection. Only the account refusing the
// renewal still reads as signed out.
describe('B2. a renewal that could not reach the account is never "signed out"', () => {
  const run = async (refresh, { online = true } = {}) => {
    jest.resetModules();
    process.env.REACT_APP_GUEST_MESSAGES_API_URL = 'https://api.example.invalid';
    process.env.REACT_APP_API_BASE_URL = 'https://api.example.invalid';
    jest.doMock('../supabaseClient', () => ({
      isSupabaseConfigured: () => true,
      supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'held' } } }), refreshSession: refresh } },
    }));
    const was = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
    global.fetch = jest.fn(async () => ({ status: 401, ok: false, json: async () => ({}) }));
    try {
      const { authedFetch } = require('../apiAuth');
      let thrown = null; let res = null;
      try { res = await authedFetch('https://api.example.invalid/x', { method: 'GET' }); } catch (e) { thrown = e; }
      const gm = require('../api/guestMessages');
      const read = await gm.fetchGuestThreads('ev1');
      return { thrown, res, read };
    } finally {
      if (was) Object.defineProperty(window.navigator, 'onLine', was); else delete window.navigator.onLine;
      delete global.fetch;
      jest.dontMock('../supabaseClient');
    }
  };
  const UNREACHED = [
    ['the renewal request threw (offline mid-request)', async () => { throw new TypeError('Failed to fetch'); }, {}],
    ['the renewal timed out', async () => { const e = new Error('The operation timed out.'); e.name = 'TimeoutError'; throw e; }, {}],
    ['the renewal was aborted', async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }, {}],
    ['supabase-js reported a fetch that never reached it', async () => ({ data: { session: null }, error: Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError', status: 0 }) }), {}],
    ['the device is offline', async () => ({ data: { session: null }, error: null }), { online: false }],
    // The account's server failing (5xx) is not the account refusing: that is
    // the same wrong cause, so it reads as unavailable too.
    ['the renewal got a 500 (supabase-js retryable)', async () => ({ data: { session: null }, error: Object.assign(new Error('Internal Server Error'), { name: 'AuthRetryableFetchError', status: 500 }) }), {}],
    ['the renewal got a 503 (supabase-js retryable)', async () => ({ data: { session: null }, error: Object.assign(new Error('Service Unavailable'), { name: 'AuthRetryableFetchError', status: 503 }) }), {}],
    ['the renewal got a 500 as an API error', async () => ({ data: { session: null }, error: Object.assign(new Error('Internal Server Error'), { name: 'AuthApiError', status: 500 }) }), {}],
  ];
  test.each(UNREACHED)('SWEEP: %s: rejects as a lost connection, and a host read says unavailable, never signed-out', async (_n, refresh, opts) => {
    const { thrown, res, read } = await run(jest.fn(refresh), opts);
    expect(res).toBeNull();
    expect(thrown).toBeInstanceOf(TypeError);
    expect(read).toEqual({ ok: false, reason: 'unavailable' });
  });
  const REFUSED = [
    ['the account refused the renewal', async () => ({ data: { session: null }, error: Object.assign(new Error('Invalid Refresh Token: Refresh Token Not Found'), { name: 'AuthApiError', status: 400 }) })],
    ['the account answered with no session', async () => ({ data: { session: null }, error: null })],
    ['renewal broke for a reason that is not the network', async () => { throw new TypeError('refreshSession is not a function'); }],
  ];
  test.each(REFUSED)('%s: that one is signed out', async (_n, refresh) => {
    const { thrown, res, read } = await run(jest.fn(refresh));
    expect(thrown).toBeNull();
    expect(res.status).toBe(401);
    expect(read).toEqual({ ok: false, reason: 'signed-out' });
  });
});

describe('C. signing out is this device’s own', () => {
  test('SWEEP: every supabase sign-out in both apps passes scope: local', () => {
    const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'hostv2', 'src')), ...walk(join(ROOT, 'hostv4', 'src'))].filter((f) => !/supabaseClient/.test(f));
    const bad = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/supabase\??\.auth\??\.signOut\(([^)]*)\)/g)) if (!/scope:\s*'local'/.test(m[1])) bad.push(rel(f) + ': ' + m[0]);
    }
    expect(bad).toEqual([]);
  });
});

describe('D. every send goes through the one gate, at the API layer', () => {
  // The send paths (orchestrator, 12/4/2026): the invite, the nudge, send to one
  // guest, a vendor's details, the old sheet's per-guest nudge, announcements,
  // a helper's job, in both shells. Each reaches the server through one of
  // three API calls; each of those runs sendGate.gateSend before it posts.
  const SENDING = [
    ['src/lib/commApi.js', /createMessage:\s*async[^]*?gateSend\(eventId\)/],
    ['src/lib/api/announcements.js', /postAnnouncement = async[^]*?gateSend\(eventId\)/],
    ['src/lib/api/helperLink.js', /emailHelperJob\([^]*?gateSend\(eventId\)/],
  ];
  test.each(SENDING)('%s gates before it posts', (f, re) => {
    expect(re.test(readFileSync(join(ROOT, f), 'utf8'))).toBe(true);
  });

  // SWEEP: nothing posts to a sending route except through those three calls.
  test('SWEEP: no other code posts to the message, announcement or helper-email routes', () => {
    const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'hostv2', 'src')), ...walk(join(ROOT, 'hostv4', 'src'))];
    const allowed = new Set(SENDING.map(([f]) => f));
    const bad = files.filter((f) => {
      if (allowed.has(rel(f))) return false;
      const src = readFileSync(f, 'utf8');
      return /fetch\([^)]*(\/channels\/[^)]*\/messages|\/announcements|helper-links\/email)/.test(src);
    }).map(rel);
    expect(bad).toEqual([]);
  });

  // SWEEP: the gate is loaded only when something sends (PR #464, CI
  // guestPayloadGate, 12/4/2026). announcements.js serves the guest's invite
  // (fetchInviteAnnouncements) and the host's post; importing the gate up
  // front pulled sendGate -> api/events -> planCalendar -> the playbook corpus
  // into every guest's download. A sender loads the gate when it sends; a
  // module a guest page uses never reaches it, or the plan store, statically.
  const HEAVY = ['src/lib/sendGate.js', 'src/lib/api/events.js', 'src/lib/api/syncState.js', 'src/lib/playbooks/index.js'];
  const staticClosure = (start) => {
    const seen = new Set();
    const stack = [join(ROOT, start)];
    while (stack.length) {
      const f = stack.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/^\s*(?:import|export)\s[^;]*?from\s*['"](\.[^'"]+)['"]/gm)) {
        const base = join(f, '..', m[1]);
        const hit = ['', '.js', '.jsx', '.mjs', '/index.js'].map((e) => base + e).find((c) => { try { return statSync(c).isFile(); } catch { return false; } });
        if (hit) stack.push(hit);
      }
    }
    return [...seen].map(rel);
  };
  const LOADS_LIGHT = [
    ...SENDING.map(([f]) => f),
    // What the guest's invite page uses (hostv2 InviteV2, GuestAskV2, GuestPhotosV2, GuestUpdatesV2).
    'src/lib/api/rsvp.js', 'src/lib/api/guestMessages.js', 'src/lib/api/guestPhotos.js', 'src/lib/api/hostPhoto.js',
  ];
  test.each(LOADS_LIGHT)('SWEEP: %s never loads the send gate or the plan store up front', (f) => {
    expect(staticClosure(f).filter((m) => HEAVY.includes(m))).toEqual([]);
  });

  test('a gated email is never posted, and the run stops with the gate’s one sentence', async () => {
    jest.resetModules();
    localStorage.clear();
    process.env.REACT_APP_API_BASE_URL = 'https://api.example.invalid';
    // Accounts are on (the gate has an account to wait for); the plan never reached it.
    jest.doMock('../supabaseClient', () => ({ isSupabaseConfigured: () => true, supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 't', user: {} } } }) } } }));
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }));
    const { emailInviteTo } = require('../inviteSend');
    const { sendInviteEmails, sendFailedLine } = require('../inviteBatch');
    const ev = { id: 'never-saved', name: 'Game night' };
    const guests = [{ id: 'g1', name: 'Avery', email: 'avery@example.com' }, { id: 'g2', name: 'Bo', email: 'bo@example.com' }];
    const out = await sendInviteEmails(guests, (g) => emailInviteTo(ev, g, { subject: 's', body: 'b' }));
    const posted = global.fetch.mock.calls.filter(([u]) => /\/messages$/.test(String(u)));
    expect(posted).toEqual([]);
    expect(out.sent).toEqual([]);
    expect(out.failed.map((f) => f.id)).toEqual(['g1', 'g2']);
    const line = sendFailedLine(out.failed);
    expect(line).toMatch(/nothing was sent/);
    expect(line).not.toMatch(/didn’t get it/);
    delete global.fetch;
    jest.dontMock('../supabaseClient');
  });
});
