// ─── Supabase client — NGW No Guesswork Events ────────────────────────────────────────
//
// IMPORTANT: This is a Create React App project (react-scripts, not Vite).
// Environment variables must use the REACT_APP_* prefix to be baked into
// the public bundle at build time. Vite-style VITE_* vars will NOT work here.
//
// Required env vars (set in .env.local for dev, .env.production.local for deploy):
//   REACT_APP_SUPABASE_URL      — your Supabase project URL
//   REACT_APP_SUPABASE_ANON_KEY — the publishable anon key (safe to bundle)
//
// SECURITY: The anon key is intentionally public. Row Level Security (RLS)
// is the real access boundary. NEVER put the service_role / secret key here.
//
// When env vars are absent the app runs in localStorage-only mode — supabase
// is null, isSupabaseConfigured() returns false, nothing else breaks.

import { createClient } from '@supabase/supabase-js';
import { publicAppUrl } from './publicAppUrl';
import { withDesignChoice } from './designChoice';
import { getPlatformAuthStorage } from './platformAuthStorage';
import { RenewalUnreachable } from './renewalUnreachable';

export { RenewalUnreachable };

const url     = process.env.REACT_APP_SUPABASE_URL;
const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

// Fail visibly in dev when misconfigured, silently degrade in production.
if (process.env.NODE_ENV === 'development' && (!url || !anonKey)) {
  console.error(
    '[NGW] Supabase env vars missing — running in localStorage-only mode.\n' +
    'Copy .env.example to .env.local and fill in REACT_APP_SUPABASE_URL + REACT_APP_SUPABASE_ANON_KEY.\n' +
    'Restart `npm start` after editing .env.local.'
  );
}

export const isSupabaseConfigured = () => Boolean(url && anonKey);

// Returns the single Supabase client instance, or null when unconfigured.
// Every caller must guard: if (!supabase) { /* localStorage fallback */ }
// ─── A RENEWAL THAT GOT NO ANSWER REACHES THE READER (live check of .6, 12/4/2026)
// With an expired session and the account's server failing (503), hostv2 sat
// on "Loading updates…" and "Checking your account…" for good and asked for a
// renewal 15-30 times in 45 s. supabase-js retries a renewal that got no
// answer for ~26 s on EVERY session read, remembers nothing, and each reader
// reads the session several times in a row, so no reader ever finished.
// The class: a failed renewal that never reaches the reader (no terminal
// state, unbounded retries). It is fixed here, at the one client, for every
// reader at once:
//   1. A renewal that got no answer (the network failed, or the server answered
//      5xx) is remembered for RENEWAL_COOLDOWN_MS. While it is, a renewal is not
//      asked of the network again: it answers 503 here, which supabase-js
//      treats as "no answer" and keeps the session (a 5xx is never a sign-out).
//   2. A session read waits at most RENEWAL_WAIT_MS, and ends as soon as a
//      renewal fails. While the renewal is remembered as unreachable, a read
//      answers at once with the session this device still holds and a
//      RenewalUnreachable error: the device is still signed in, the account
//      could not be reached. A renewal asked meanwhile answers that error too.
// Each reader then says what it says for a lost connection (lib/apiAuth: a
// 401 whose renewal is unreachable rejects as a TypeError → 'unavailable').
// A renewal the account answers (a session, or a 4xx refusal) clears it.
export const RENEWAL_WAIT_MS = 8000;
export const RENEWAL_COOLDOWN_MS = 60000;

const renewal = { failedAt: 0, cause: null, waiters: new Set(), inFlight: 0 };
const isRenewal = (input) => {
  const u = typeof input === 'string' ? input : String((input && input.url) || input || '');
  return /\/auth\/v1\/token\?(?:[^#]*&)?grant_type=refresh_token/.test(u);
};
/** True while a renewal that got no answer is remembered. */
export const renewalUnreachable = () => Boolean(renewal.failedAt) && Date.now() - renewal.failedAt < RENEWAL_COOLDOWN_MS;
function noteNoAnswer(cause) {
  renewal.failedAt = Date.now();
  renewal.cause = cause || null;
  const ws = [...renewal.waiters];
  renewal.waiters.clear();
  ws.forEach((w) => w());
}
function noteAnswer() { renewal.failedAt = 0; renewal.cause = null; }

const NO_ANSWER = { message: 'The account didn’t answer the renewal.' };
// A Response where there is one; the same shape where there isn't (jsdom).
const noAnswer = () => (typeof Response === 'function'
  ? new Response(JSON.stringify(NO_ANSWER), { status: 503, headers: { 'Content-Type': 'application/json' } })
  : { status: 503, ok: false, headers: { get: (k) => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => NO_ANSWER, text: async () => JSON.stringify(NO_ANSWER) });

/** The auth client's fetch: remembers a renewal that got no answer and doesn't ask again while it is. */
export function renewalFetch(base) {
  return async (input, init) => {
    if (!isRenewal(input)) return base(input, init);
    if (renewalUnreachable()) return noAnswer();
    let res;
    renewal.inFlight += 1;
    try { res = await base(input, init); } catch (e) { noteNoAnswer(e); throw e; } finally { renewal.inFlight -= 1; }
    if (res && res.status >= 500) { noteNoAnswer({ status: res.status }); return noAnswer(); }
    noteAnswer();
    return res;
  };
}

/** Binds a GoTrue client's session reads and renewals (see above). Returns it. */
export function boundSessionReads(auth, { waitMs = RENEWAL_WAIT_MS } = {}) {
  const rawGet = auth.getSession.bind(auth);
  const rawRefresh = auth.refreshSession.bind(auth);
  const held = async () => {
    try {
      const raw = await auth.storage.getItem(auth.storageKey);
      const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const sess = v && (v.access_token ? v : v.currentSession);
      return sess && sess.access_token ? sess : null;
    } catch { return null; }
  };
  const unreached = async (withHeld) => {
    const session = withHeld ? await held() : null;
    return { data: { session, user: (session && session.user) || null }, error: new RenewalUnreachable(renewal.cause) };
  };
  const settle = (start, withHeld) => new Promise((resolve, reject) => {
    let done = false;
    const end = (fn) => (v) => { if (done) return; done = true; clearTimeout(timer); renewal.waiters.delete(onNoAnswer); fn(v); };
    const onNoAnswer = () => { unreached(withHeld).then(end(resolve), end(reject)); };
    renewal.waiters.add(onNoAnswer);
    // Out of time: a renewal still waiting on the network got no answer, and is
    // remembered; otherwise only this read ends, with what the device holds.
    const timer = setTimeout(() => (renewal.inFlight > 0
      ? noteNoAnswer({ name: 'TimeoutError', message: 'The account timed out' })
      : onNoAnswer()), waitMs);
    start().then(end(resolve), end(reject));
  });
  auth.getSession = () => (renewalUnreachable() ? unreached(true) : settle(rawGet, true));
  auth.refreshSession = (s) => (renewalUnreachable() ? unreached(false) : settle(() => rawRefresh(s), false));
  return auth;
}

const bound = (client) => { boundSessionReads(client.auth); return client; };

export const supabase = isSupabaseConfigured()
  ? bound(createClient(url, anonKey, {
      global: { fetch: renewalFetch((...a) => fetch(...a)) },
      auth: {
        persistSession:     true,
        autoRefreshToken:   true,
        detectSessionInUrl: true,
        storage:            getPlatformAuthStorage(),
        // Use implicit flow so magic links work when opened in any browser/tab.
        // PKCE (the default) requires the code verifier to be in the same
        // browser session that initiated the sign-in — this breaks on GitHub
        // Pages where the email client may open the link in a fresh context.
        flowType: 'implicit',
        // Sprint 52B — non-deadlocking lock. Supabase's default uses
        // navigator.locks, which can get STUCK after a closed/crashed tab so
        // getSession() never resolves → permanent "Loading…" / login bounce
        // (it bit a real device until site-data was cleared). A no-op lock just
        // runs the callback — at worst two tabs refresh the token concurrently,
        // which is harmless. This guarantees auth can never deadlock.
        lock: (_name, _acquireTimeout, fn) => fn(),
      },
    }))
  : null;

// ─── Sprint 51: shared auth-redirect resolver ────────────────────────────────
// Single source of truth for the URL Supabase should redirect to after a
// successful magic-link / OAuth sign-in. Used by:
//   - components/AuthGate.jsx (planner sign-in)
//   - lib/api/studio.js inviteStudioMember (invitee magic link)
// Resolution order:
//   1. REACT_APP_AUTH_REDIRECT env var (explicit override — stable when set)
//   2. the configured public web URL or current web location (auto-correct in
//      the absence of an override; whatever URL the browser opened)
// Every consumer of this helper produces the SAME URL — eliminates the
// previous inconsistency where AuthGate honored the env var but invites
// silently fell back to the runtime origin, breaking LAN/tunnel setups.
export function authRedirectUrl() {
  // The link's ?neu= choice comes back with the sign-in (lib/designChoice).
  return withDesignChoice(process.env.REACT_APP_AUTH_REDIRECT || publicAppUrl());
}
