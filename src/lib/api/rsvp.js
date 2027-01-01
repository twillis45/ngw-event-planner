// ─── Guest RSVP API client (FastAPI backend) ──────────────────────────────────
// Talks to the FastAPI service at REACT_APP_API_BASE_URL.
//
// GRACEFUL DEGRADATION: when REACT_APP_API_BASE_URL is unset (dev / demo / offline),
// isRsvpApiConfigured() is false and the app keeps using the localStorage outbox
// (`ngw-rsvp-queue-${id}`) exactly as before. Nothing here throws into the UI; the
// callers decide what to do with a failure.
//
// Public endpoints (no auth — the rsvp_code is the only credential):
//   GET  /api/public/invite/{code}  → resolve an event to PUBLIC display fields
//   POST /api/public/rsvp/{code}    → submit a guest RSVP (idempotent)
// Planner endpoint (Supabase session / dev token):
//   GET  /api/events/{id}/rsvps     → host read-back
import { offReplyLine } from '../offState';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { authedFetch } from '../apiAuth';
import { randomId } from '../eventIds';

const BASE  = process.env.REACT_APP_API_BASE_URL;
const TOKEN = process.env.REACT_APP_PLANNER_TOKEN; // transition fallback only

export const isRsvpApiConfigured = () => Boolean(BASE);

// Planner auth headers — prefer the signed-in Supabase session, fall back to the
// shared dev token during the auth rollout. (Mirrors commApi.authHeaders.)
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

// ── Public: resolve an invite by code ─────────────────────────────────────────
// Returns the PUBLIC event object on success, or null if not configured / not
// found / errored. NEVER throws — the caller falls back to local events.find.
// Sentinel: the lookup FAILED (network/offline or a 5xx), as opposed to the
// server answering "no such invite" (404 / ok-but-empty → null). The guest UI
// must tell these apart — a transient blip is retryable and must not be shown
// as "this link is dead." Compared by reference against the same import.
export const INVITE_FETCH_FAILED = { fetchFailed: true };

// guestToken: her own link's ?g= (migration 036); the event then carries
// `guest: { name }`, the name the host has for her. Absent, the shared link.
export async function fetchPublicInvite(code, options, guestToken) {
  if (!BASE || !code) return null;
  try {
    const url = `${BASE}/api/public/invite/${encodeURIComponent(code)}`;
    const res = await fetch(guestToken ? url + '?g=' + encodeURIComponent(guestToken) : url, options);
    if (res.status === 404) return null;          // genuinely not found
    if (!res.ok) return INVITE_FETCH_FAILED;      // 5xx / transient — retryable
    const data = await res.json();
    return data && data.ok && data.event ? data.event : null;
  } catch {
    return INVITE_FETCH_FAILED;                   // network / offline — retryable
  }
}

// A configured proxy is not a published event. Check the same public lookup
// a guest's empty browser uses, including identity, before offering its link.
export async function checkRsvpCapability(event) {
  if (!isRsvpApiConfigured()) return { ready: false, reason: 'not-configured' };
  const code = String((event && event.rsvpCode) || '').trim();
  if (!event || !event.id || code.length < 16) return { ready: false, reason: 'unpublished' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  let remote;
  try { remote = await fetchPublicInvite(code, { signal: controller.signal }); }
  finally { clearTimeout(timeout); }
  if (remote === INVITE_FETCH_FAILED) return { ready: false, reason: 'unavailable' };
  if (!remote || String(remote.id) !== String(event.id) || remote.rsvpCode !== code) {
    return { ready: false, reason: 'unpublished' };
  }
  return { ready: true, code };
}

// A REFUSED REPLY IS SAID, NOT HELD (invite audit I2, 12/15/2026). A server that answered with a refusal a second try cannot fix
// (a rule it enforces, an invite that is gone) is not a dropped line: the guest is told, and nothing is held for later. 429 (slow
// down), 5xx and a network error stay "saved here, sent when the connection returns".
const REFUSED = [400, 404, 409, 410, 413, 422];
export const isRefusedReply = (e) => !!e && REFUSED.includes(Number(e.status));
// 409 is the plan called off while this page was open.
export const refusedReplyLine = (e, event) => (e && Number(e.status) === 409 ? offReplyLine(event) : (e && Number(e.status) === 404) || (e && Number(e.status) === 410)
  ? 'This invite isn’t live anymore, so your reply was not sent. Ask your host for a fresh link.'
  : 'Your reply wasn’t accepted, so it was not sent. Check it and try again, or contact your host.');

// ── Public: submit a guest RSVP (idempotent) ──────────────────────────────────
// Throws on failure / non-2xx so the caller can keep the localStorage outbox and
// show an honest "saved — we'll send when you're back online" state. The
// idempotency_key makes a later replay safe (no duplicate row).
export async function submitRsvp(code, payload) {
  if (!BASE) throw new Error('RSVP API not configured');
  const res = await fetch(`${BASE}/api/public/rsvp/${encodeURIComponent(code)}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err.detail || `submitRsvp ${res.status}`);
    e.status = res.status;
    throw e;
  }
  const result = await res.json();
  if (!result || result.ok !== true) throw new Error('RSVP was not accepted');
  return result; // { ok, submitted_at }
}

// ── Public: a guest's OWN reply — read it back, or delete it (11/11/2026) ───────
// The credential is the invite code plus the key this browser minted when the
// guest first replied (rsvpIdempotencyKey). No key on this device = no reply to
// read or delete here; callers check existingRsvpKey first.
//   fetchMyRsvp   → the reply row, or null (none, deleted, or unreachable)
//   withdrawRsvp  → resolves when the server confirmed; throws otherwise
export function existingRsvpKey(eventKey) {
  try { return localStorage.getItem(`ngw-rsvp-idemp-${eventKey}`) || null; } catch { return null; }
}

export async function fetchMyRsvp(code, idempotencyKey) {
  if (!BASE || !code || !idempotencyKey) return null;
  try {
    const res = await fetch(`${BASE}/api/public/rsvp/${encodeURIComponent(code)}/mine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idempotency_key: idempotencyKey }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data && data.ok && data.reply) || null;
  } catch {
    return null;
  }
}

export async function withdrawRsvp(code, idempotencyKey) {
  if (!BASE) throw new Error('RSVP API not configured');
  const res = await fetch(`${BASE}/api/public/rsvp/${encodeURIComponent(code)}/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idempotency_key: idempotencyKey }),
  });
  if (!res.ok) {
    const e = new Error(`withdrawRsvp ${res.status}`);
    e.status = res.status;
    throw e;
  }
  const result = await res.json();
  if (!result || result.ok !== true) throw new Error('Delete was not accepted');
  return result; // { ok, withdrawn }
}

// ── Planner: host read-back ───────────────────────────────────────────────────
// Returns the array of submissions, or [] when not configured / errored. NEVER
// throws — the host UI keeps the existing local-queue merge for same-browser dev.
// THE SAME READ, WITH ITS REASON (issue #100, D-8). fetchEventRsvps maps every
// failure to [] — so a host whose session had died saw "No reply" for every
// guest, presented as the truth. This keeps that contract for its callers and
// says, for the host screen, whether the list is empty or the read was refused.
//   { ok: true, rows }                       — the server answered
//   { ok: false, reason: 'signed-out' }      — no session, or the server said 401
//   { ok: false, reason: 'forbidden' }       — 403: signed in, not this event's
//   { ok: false, reason: 'unavailable' }     — offline, 5xx, unconfigured
export async function readEventRsvps(eventId) {
  if (!BASE || !eventId) return { ok: false, reason: 'unavailable' };
  if (!(await hasPlannerAuth())) return { ok: false, reason: 'signed-out' };
  try {
    const res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/rsvps`, { headers: await authHeaders() });
    if (res.status === 401) return { ok: false, reason: 'signed-out' };
    if (res.status === 403) return { ok: false, reason: 'forbidden' };
    if (!res.ok) return { ok: false, reason: 'unavailable' };
    const data = await res.json();
    return { ok: true, rows: Array.isArray(data) ? data : [] };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export async function fetchEventRsvps(eventId) {
  if (!BASE || !eventId) return [];
  if (!(await hasPlannerAuth())) return [];
  try {
    const res = await authedFetch(`${BASE}/api/events/${encodeURIComponent(eventId)}/rsvps`, {
      headers: await authHeaders(),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// ── Idempotency key: stable per (event, code) form instance ───────────────────
// Generated ONCE and persisted in localStorage so a retry / reload / double-tap
// re-uses the SAME key → the backend upserts the same row instead of duplicating.
export function rsvpIdempotencyKey(eventKey) {
  const storeKey = `ngw-rsvp-idemp-${eventKey}`;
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

// ── Offline outbox flush ──────────────────────────────────────────────────────
// Re-POST queued RSVPs (saved while offline / when the backend was unreachable) the
// next time we're online. Idempotency makes replay safe. Bounded backoff: each
// queued item carries an attempt count; we stop retrying an item after MAX_ATTEMPTS
// so a permanently-bad item can't loop forever. Items that still fail stay queued.
const OUTBOX_PREFIX = 'ngw-rsvp-queue-';
const MAX_ATTEMPTS = 5;
// Outbox PII TTL. Outbox entries hold free-text health/allergy notes; never retain
// that on the device indefinitely. On every flush we drop any entry older than this,
// delivered or not, so stale PII can't linger on a guest's phone. 7 days is well past
// any reasonable offline window for a one-time RSVP.
const OUTBOX_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Drop entries older than the TTL from a queue array. Entries carry `submittedAt`
// (ms epoch, set by the RSVP submit handler). An entry with no/invalid timestamp is
// kept (it can't be aged out safely), but every well-formed write has one.
export function purgeStaleOutbox(queue, now = Date.now()) {
  if (!Array.isArray(queue)) return [];
  return queue.filter((e) => {
    const ts = Number(e && e.submittedAt);
    if (!ts || Number.isNaN(ts)) return true; // can't age it out — keep
    return (now - ts) < OUTBOX_TTL_MS;
  });
}

// One flush per event at a time (11/19/2026): the flush on page load and the
// one on `online` could overlap and send the same held reply twice. A second
// caller shares the first one's result.
const flushing = new Map();
export function flushRsvpOutbox(eventId, code) {
  const k = String(eventId || '') + '|' + String(code || '');
  if (flushing.has(k)) return flushing.get(k);
  const p = flushOnce(eventId, code).finally(() => flushing.delete(k));
  flushing.set(k, p);
  return p;
}

async function flushOnce(eventId, code) {
  if (!BASE || !eventId || !code) return { flushed: 0, remaining: 0 };
  const key = `${OUTBOX_PREFIX}${eventId}`;
  let queue;
  try { queue = JSON.parse(localStorage.getItem(key) || '[]'); } catch { return { flushed: 0, remaining: 0 }; }
  if (!Array.isArray(queue) || !queue.length) return { flushed: 0, remaining: 0 };
  // Purge stale PII first — anything past the TTL is dropped before we even try to send.
  queue = purgeStaleOutbox(queue);
  if (!queue.length) { try { localStorage.removeItem(key); } catch {} return { flushed: 0, remaining: 0 }; }

  let flushed = 0;
  const remaining = [];
  for (const item of queue) {
    const attempts = Number(item._attempts || 0);
    if (attempts >= MAX_ATTEMPTS) { remaining.push(item); continue; } // give up; keep for inspection
    const idk = item.idempotencyKey || rsvpIdempotencyKey(`${eventId}:${code}:queued`);
    try {
      await submitRsvp(code, {
        idempotency_key: idk,
        name:           item.name,
        rsvp:           item.rsvp,
        meal:           item.meal,
        needs:          item.needs,
        plus_one:       item.plusOne,
        plus_one_meal:  item.plusOneMeal,
        plus_one_needs: item.plusOneNeeds,
        kids:           item.kids,
        note:           item.note,
        // Structured details + contact — the server stores these as of the
        // 2026-07-27 data-loss fix (migration 015). JSON.stringify drops
        // undefined, so an entry without a field sends none.
        allergens:       Array.isArray(item.allergens) && item.allergens.length ? item.allergens : undefined,
        diets:           Array.isArray(item.diets) && item.diets.length ? item.diets : undefined,
        access:          Array.isArray(item.access) && item.access.length ? item.access : undefined,
        picks_crabs:     typeof item.picksCrabs === 'boolean' ? item.picksCrabs : undefined,
        mailing_address: item.mailingAddress || undefined,
        lodging_pick:    item.lodgingPick || undefined,   // dropped until 11/19/2026: an offline pick was lost
        date_picks:      Array.isArray(item.datePicks) && item.datePicks.length ? item.datePicks : undefined,   // the date poll (migration 034)
        phone:          item.phone,
        email:          item.email,
        guest_token:    item.guestToken || undefined,   // her own link (migration 036): a held reply keeps her row
      });
      flushed++;
    } catch (e) {
      if (isRefusedReply(e)) continue;   // refused: retrying cannot change the answer, so it is not kept
      remaining.push({ ...item, idempotencyKey: idk, _attempts: attempts + 1 });
    }
  }
  try {
    if (remaining.length) localStorage.setItem(key, JSON.stringify(remaining));
    else localStorage.removeItem(key);
  } catch {}
  return { flushed, remaining: remaining.length };
}
