// ─── Vendor Brief link API client (Vendor Brief v2 Phase 1) ───────────────────
// Talks to the FastAPI service at REACT_APP_API_BASE_URL. Mirrors api/rsvp.js.
//
// GRACEFUL DEGRADATION: when the API is UNSET, callers use the legacy frozen
// base64 snapshot URL (it is the only path in that build). When the API is set
// and a mint FAILS, hostv2 says so instead (mintVendorBriefLinkResult, below).
// Nothing here throws into the UI.
//
// Planner endpoint (Supabase session / dev token):
//   POST /api/events/{id}/vendor-brief-links  → mint-or-reuse the active code
// Public endpoint (the unguessable code is the only credential):
//   GET  /api/public/vendor-brief/{code}      → resolve the CURRENT brief payload
//
// Phase 1 only: no confirmation submit, no revoke, no confirmation read-back.
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { authedFetch } from '../apiAuth';
import { randomId } from '../eventIds';

const BASE  = process.env.REACT_APP_API_BASE_URL;
const TOKEN = process.env.REACT_APP_PLANNER_TOKEN; // transition fallback only

export const isVendorBriefApiConfigured = () => Boolean(BASE);

// Planner auth headers — prefer the signed-in Supabase session, fall back to the
// shared dev token during the auth rollout. (Mirrors api/rsvp.js authHeaders.)
async function authHeaders() {
  const headers = {};
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (token) headers['Authorization'] = `Bearer ${token}`;
    } catch { /* fall through to token */ }
  }
  if (TOKEN) headers['X-Planner-Token'] = TOKEN;
  return headers;
}

// A PLANNER READ-BACK WITH NO CREDENTIAL CAN ONLY 401 (2026-09-29).
// authHeaders() returns {} when there is neither a Supabase session nor a dev
// token, and the request went out anyway: the fetch handled the 401 politely
// (returns []), but the BROWSER logs "Failed to load resource: 401" for it, on
// every load of every event. That console error is what made
// decisionIdentity flaky — the test snapshots console errors when it reads the
// hero, so whether it failed depended on whether the 401 came back first.
// Reproduced 6/6 once the URLs were logged; it had looked intermittent only
// because the race was being observed, not because the call was.
//
// Same rule the unfurl already follows (isUnfurlConfigured): do not make a
// request you know cannot succeed. Nothing is lost — an unauthenticated
// read-back returned [] anyway.
async function hasPlannerAuth() {
  const h = await authHeaders();
  return Boolean(h.Authorization || h['X-Planner-Token']);
}

// ── Planner: mint-or-reuse the active brief code for a vendor ─────────────────
// NO SILENT LEGACY FALLBACK (stage 9 work order #13, S9-5 option B, 11/11/2026).
// A failed mint used to return null and the shell quietly built the legacy
// frozen snapshot instead: the host believed they had sent a live brief that
// updates and takes confirmations, it did neither, and the server's 402 pass
// gate was walked around. So the result now says WHICH failure it was:
//
//   { ok: true,  code }
//   { ok: false, kind: 'not-configured' }            — no API in this build: the
//                                                      legacy URL is the only path
//   { ok: false, kind: 'pass-required', status: 402 }
//   { ok: false, kind: 'signed-out',    status: 401 }
//   { ok: false, kind: 'failed',        status }      — any other HTTP failure
//   { ok: false, kind: 'network',       status: null } — no response, after ONE retry
//
// A network error (fetch rejected — no response at all) is retried once; an
// HTTP answer is the server's answer and is not. NEVER throws.
const MINT_RETRIES = 1;
export async function mintVendorBriefLinkResult(eventId, vendorId) {
  if (!BASE || !eventId || !vendorId) return { ok: false, kind: 'not-configured', status: null };
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/vendor-brief-links`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
        body:    JSON.stringify({ vendor_id: vendorId }),
      });
    } catch {
      if (attempt < MINT_RETRIES) continue;
      return { ok: false, kind: 'network', status: null };
    }
    if (!res.ok) {
      const status = res.status;
      if (status === 402) return { ok: false, kind: 'pass-required', status };
      if (status === 401) return { ok: false, kind: 'signed-out', status };
      return { ok: false, kind: 'failed', status };
    }
    try {
      const data = await res.json();
      if (data && data.ok && data.code) return { ok: true, code: data.code };
    } catch { /* a 2xx with an unreadable body is still not a code */ }
    return { ok: false, kind: 'failed', status: res.status };
  }
}

/** The host turns a vendor's link off. True when the server said so; NEVER throws. */
export async function revokeVendorBriefLink(eventId, vendorId) {
  if (!BASE || !eventId || !vendorId) return false;
  try {
    const res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/vendor-brief-links/${encodeURIComponent(vendorId)}`,
      { method: 'DELETE', headers: await authHeaders() });
    return !!res.ok;
  } catch { return false; }
}

// The status CLASS for telemetry — never the raw body, never an identifier.
export function mintStatusClass(result) {
  if (!result || result.ok) return null;
  if (result.status == null) return 'network';
  return String(result.status).charAt(0) + 'xx';
}

// The original contract, kept for the frozen CRA shell (App.js VendorBriefModal):
// the short code string, or null on any failure. NEVER throws.
export async function mintVendorBriefLink(eventId, vendorId) {
  const r = await mintVendorBriefLinkResult(eventId, vendorId);
  return r.ok ? r.code : null;
}

// ── Public: resolve a brief code to the CURRENT brief payload ─────────────────
// Returns the brief object on success, or null if not configured / not found /
// errored. NEVER throws — the route falls back to legacy base64 decode.
export async function fetchPublicVendorBrief(code) {
  if (!BASE || !code) return null;
  try {
    const res = await fetch(`${BASE}/api/public/vendor-brief/${encodeURIComponent(code)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.ok && data.brief ? data.brief : null;
  } catch {
    return null;
  }
}

// ── Public: submit a vendor confirmation (Phase 2A) ───────────────────────────
// THROWS on failure / non-2xx (mirrors submitRsvp) so the confirm block can show
// an honest retry state instead of a fake success. Idempotent on the key.
export async function submitVendorBriefConfirmation(code, payload) {
  if (!BASE) throw new Error('Vendor brief API not configured');
  const res = await fetch(`${BASE}/api/public/vendor-brief/${encodeURIComponent(code)}/confirm`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err.detail || `submitVendorBriefConfirmation ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return res.json(); // { ok, submitted_at }
}

// ── Planner: confirmation read-back (display only) ────────────────────────────
// Returns the array of confirmation rows (newest first), or [] when not
// configured / unauthorized / errored. NEVER throws — the cockpit simply shows
// nothing, exactly like an event with no confirmations.
export async function fetchVendorConfirmations(eventId) {
  if (!BASE || !eventId) return [];
  if (!(await hasPlannerAuth())) return [];
  try {
    const res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/vendor-confirmations`, {
      headers: await authHeaders(),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// ── Idempotency key: stable per brief code ────────────────────────────────────
// Mirrors rsvpIdempotencyKey: minted once per code, persisted, so a retry /
// reload / double-tap UPDATES the same server row instead of duplicating. A
// vendor changing their answer reuses the key and flips the row in place.
export function vendorBriefIdempotencyKey(code) {
  const storeKey = `ngw-vbrief-idemp-${code}`;
  try {
    const existing = localStorage.getItem(storeKey);
    if (existing) return existing;
  } catch {}
  let key;
  try { key = (crypto && crypto.randomUUID) ? crypto.randomUUID() : null; } catch { key = null; }
  if (!key) key = `idk-${Date.now()}-${randomId(8)}`;
  try { localStorage.setItem(storeKey, key); } catch {}
  return key;
}

// ── Token shape discrimination ────────────────────────────────────────────────
// A legacy link carries the whole base64-encoded JSON payload (hundreds to
// thousands of chars). A tokenized link carries a ~22-char urlsafe random code.
// A short token can never be a valid legacy payload (a minimal brief JSON is far
// longer than 64 base64 chars), so length is a safe discriminator.
export function looksLikeBriefCode(token) {
  return Boolean(token) && token.length <= 64;
}
