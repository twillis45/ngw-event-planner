// ─── apiAuth — the ONE planner identity used on backend calls ────────────────
//
// 2026-07-30 (Security & Release Integrity sprint). Several backend routes that
// spend the server's provider keys or fetch documents on the server's behalf
// (/api/ai/extract-document, /api/docusign/send-envelope) were being called
// with no credentials at all. They now require a planner. A third,
// /api/ai/complete, was removed outright — it accepted a caller-supplied system
// prompt and had no reachable consumer.
//
// This module exists so securing them did NOT introduce a second auth system:
// every caller sends the same Supabase access token that lib/aiProxy.js has
// always sent to /api/ai/feature. There is one derivation, in one place.
//
// Unauthenticated callers simply get no Authorization header and the backend
// answers 401 — the client decides how to degrade (App.js falls back to BYOK).
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { RenewalUnreachable } from './renewalUnreachable';

async function accessToken() {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch { return null; /* unauthenticated — backend will 401 */ }
}

export async function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const token = await accessToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

// Signed out, a host-only read can only come back 401. Its caller asks this
// first and answers "signed out" itself, so no request is made (live check of
// 2981924, 11/26/2026: a 401 per plan open, focus and page). A build with no
// account system (the e2e suite's mocked API) can't know, so it asks as it
// always did and the server decides.
export async function isSignedIn() {
  if (!isSupabaseConfigured() || !supabase) return true;
  return Boolean(await accessToken());
}

// ─── A 401 ASKS THE ACCOUNT BEFORE IT SAYS "SIGNED OUT" (owner's iPad, 12/4/2026)
// Signed in, the owner read "Sign in to post updates" on Messages: the server
// refused the token this device still held (a sign-out on another device, or
// a token that ran out while the iPad slept), and every host read turned that
// 401 into "Sign in to…" while the shell still showed the owner signed in.
// Every host read that can say "signed out" comes through here: on a 401 with
// a session held, the session is renewed once and the request asked again. If
// the account refuses the renewal, supabase-js signs this device out
// (SIGNED_OUT), so the shell and every page then agree on it.
//
// A RENEWAL THAT NEVER REACHED THE ACCOUNT IS NOT A REFUSAL (PR #464). Offline,
// a fetch that threw, a timeout, the account's server failing (5xx): the
// account never answered, so the 401 is not
// evidence of a sign-out. That case rejects the way a dropped connection does
// (a TypeError), and each reader says what it says for a lost connection.
// The class is shared with the client that remembers it (lib/supabaseClient).
export { RenewalUnreachable };

const NETWORK_WORDS = /failed to fetch|network|load failed|timed? ?out/i;
const unreachable = (err) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (!err) return false;
  if (err instanceof RenewalUnreachable || err.name === 'RenewalUnreachable') return true;
  if (err.name === 'AbortError' || err.name === 'TimeoutError') return true;
  // The account's server failing (any 5xx) is not the account refusing.
  if (Number(err.status) >= 500) return true;
  // supabase-js reports a fetch that got no answer as AuthRetryableFetchError
  // with status 0; a 4xx is the account answering.
  if (err.name === 'AuthRetryableFetchError') return !(err.status >= 400);
  // A fetch that threw says so in its words (Chrome "Failed to fetch", Safari
  // "Load failed", Firefox "NetworkError…"); any other TypeError is a bug, not
  // the network, so it never reads as a lost connection.
  return NETWORK_WORDS.test(String(err.message || ''));
};

export async function authedFetch(url, init = {}) {
  const withToken = async () => ({ ...init, headers: { ...(init.headers || {}), ...(await authHeaders()) } });
  const res = await fetch(url, await withToken());
  if (!res || res.status !== 401 || !isSupabaseConfigured() || !supabase) return res;
  if (!(await accessToken())) return res;
  let renewed = null;
  let failure = null;
  try {
    const { data, error } = await supabase.auth.refreshSession();
    renewed = data && data.session;
    failure = error || null;
  } catch (e) {
    failure = e || new TypeError('Failed to fetch');
  }
  if (renewed) return fetch(url, await withToken());
  if (unreachable(failure)) throw new RenewalUnreachable(failure);
  return res; // the account answered and refused: the 401 stands
}
