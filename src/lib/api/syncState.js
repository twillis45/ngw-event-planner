// ─── V2 sync-state engine (SYNC-HONESTY-1) ───────────────────────────────────
//
// The offline-write retry/flush rail + honest sync-state readers for the V2
// host shell (demo/hostv2). Legacy App.js has its own SaveCtx rail; this module
// is the V2 equivalent, built as a thin honesty layer OVER the one existing
// pending-writes queue in lib/api/events.js — it does NOT create a second
// queue. (V2's cloudSaveEvent IS events.saveEvent, which already enqueues a
// failed cloud write into ngw-cache-pending; what V2 lacked was any way to
// SEE a failure, FLUSH the queue, or STAMP a real success. That is this file.)
//
// localStorage keys — owned by THIS module (new, V2-namespaced):
//   ngw-hostv2-sync-stamps   — JSON object { [eventId]: ISO timestamp } of the
//                              last CONFIRMED cloud success per event. Written
//                              ONLY on a real success (direct save ok, flush ok,
//                              or a cloud load that returned the event). Never
//                              guessed, never backfilled.
//   ngw-hostv2-sync-attempts — JSON object { [eventId]: { at: ISO, error: string|null } }
//                              describing the last UNSUCCESSFUL sync attempt for
//                              an event that still has a queued write. error set
//                              = the attempt genuinely failed ("Couldn't sync");
//                              error null = the write is queued but no cloud
//                              attempt has failed (e.g. no studio yet — "Waiting
//                              to sync"). Cleared on success.
//
// localStorage keys — read via lib/api/events.js (legacy-owned, NOT duplicated):
//   ngw-cache-pending        — THE pending-writes queue (one source of truth).
//   ngw-cache-last-sync      — global timestamp of the last successful cloud
//                              pull (loadEvents writes it; V2 hydration calls
//                              loadEvents, so it is real in V2 too).
//
// Honesty contract (UX_08):
//   - 'synced' is NEVER returned without a success stamp for that event.
//   - A queued write beats an old stamp: the latest edit is not in the cloud,
//     so the event is 'pending' / 'sync-failed', not 'synced'.
//   - Unknown is unknown: no stamp + no queue entry = 'local-only' ("not synced
//     yet"), which is not the same claim as "failed".
//   - No fake timestamps: getLastSyncTime returns null until a real success.
import {
  flushPendingEvents as eventsFlushPendingEvents,
  getPendingEventIds,
  clearPendingEventWrite,
  getPendingCount as eventsGetPendingCount,
  getLastSyncTime as eventsGetGlobalLastSync,
  isEventWriteInFlight,
  onPlansLoaded,
} from './events';

const STAMPS_KEY   = 'ngw-hostv2-sync-stamps';
const ATTEMPTS_KEY = 'ngw-hostv2-sync-attempts';
// Stamps/attempts maps are pruned to this many most-recent entries so the two
// keys can never grow unbounded across years of events.
const MAX_TRACKED = 300;

// ─── Status vocabulary ───────────────────────────────────────────────────────
export const SYNC_STATUS = {
  LOCAL_ONLY:  'local-only',  // no confirmed cloud copy, nothing queued
  PENDING:     'pending',     // a write is queued; no failed cloud attempt recorded
  SYNCED:      'synced',      // real success stamp, and no newer write queued
  SYNC_FAILED: 'sync-failed', // a write is queued and the last attempt failed
  NOT_IN_ACCOUNT: 'not-in-account', // saved to an account other than the one signed in now (owner's iPad, 12/3/2026)
  CONFLICT:    'conflict',    // the cloud row moved on since this device loaded it; the
                              // edit was REFUSED (not written, not queued) and lives here only
};

// Plain host language (UX_06 / no jargon). "not synced yet" is deliberately not
// "failed" — a local-only event was never attempted, and honesty keeps those apart.
export const SYNC_STATUS_LABEL = {
  'local-only':  'On this phone — not synced yet',
  'pending':     'Waiting to sync',
  'synced':      'Synced',
  'sync-failed': 'Couldn’t sync — will retry',
  'conflict':    'This plan was changed on another device',
  'not-in-account': 'This plan is saved to another account',
};

// ─── Storage helpers (corrupt-safe) ──────────────────────────────────────────
function readMap(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
function writeMap(key, map) {
  try { localStorage.setItem(key, JSON.stringify(map)); } catch { /* private mode — readers degrade honestly */ }
}
// Keep only the most recent MAX_TRACKED entries (by the given time getter).
function prune(map, timeOf) {
  const ids = Object.keys(map);
  if (ids.length <= MAX_TRACKED) return map;
  const keep = ids
    .sort((a, b) => new Date(timeOf(map[b]) || 0) - new Date(timeOf(map[a]) || 0))
    .slice(0, MAX_TRACKED);
  const next = {};
  for (const id of keep) next[id] = map[id];
  return next;
}
const validIso = (at) => {
  const t = new Date(at).getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

// ─── Success stamps ──────────────────────────────────────────────────────────

/**
 * Record a REAL cloud success for one event id (or an array of ids). Call this
 * only when the cloud confirmed the write (saveEvent → { ok: true }, a flushed
 * queue op, or a cloud load that returned the event). Also clears the event's
 * failed-attempt record and drops any stale queued upsert for it — the latest
 * full snapshot just reached the cloud, so an older queued snapshot must never
 * flush over it later.
 *
 * `at` defaults to now; an unparseable `at` is rejected (no fake timestamps).
 */
export function markEventSynced(eventIdOrIds, at) {
  const ids = (Array.isArray(eventIdOrIds) ? eventIdOrIds : [eventIdOrIds]).filter((id) => id != null && id !== '');
  if (!ids.length) return;
  const iso = at === undefined ? new Date().toISOString() : validIso(at);
  if (!iso) return; // an invalid timestamp is not evidence — record nothing
  const stamps = readMap(STAMPS_KEY);
  for (const id of ids) stamps[id] = iso;
  writeMap(STAMPS_KEY, prune(stamps, (v) => v));
  const attempts = readMap(ATTEMPTS_KEY);
  let touched = false;
  for (const id of ids) { if (attempts[id]) { delete attempts[id]; touched = true; } }
  if (touched) writeMap(ATTEMPTS_KEY, attempts);
  for (const id of ids) { try { clearPendingEventWrite(id); } catch { /* queue unreadable — flush dedup is upsert-idempotent */ } }
}

/** Record an UNSUCCESSFUL sync attempt. error string = failed; null = just waiting. */
export function markEventSyncAttemptFailed(eventId, error = null) {
  if (eventId == null || eventId === '') return;
  const attempts = readMap(ATTEMPTS_KEY);
  attempts[eventId] = { at: new Date().toISOString(), error: error == null ? null : String(error) };
  writeMap(ATTEMPTS_KEY, prune(attempts, (v) => v && v.at));
}

/**
 * Record a REFUSED write: the cloud row changed since this device loaded it, so
 * the save was not applied and not queued. Lives in the attempts map under a
 * fixed marker so one successful save (markEventSynced clears attempts) ends it.
 */
export const CONFLICT_MARKER = 'conflict';
// A plan saved to another account than the one signed in now: its edits wait
// here for that account (lib/api/events, accountOfPlan). Not a failure, not a conflict.
export const NOT_IN_ACCOUNT_MARKER = 'not-in-account';
// A plan the account signed in now just returned is in that account: a mark
// saying it was another account's no longer holds (owner's iPad, 12/4/2026).
onPlansLoaded((ids) => {
  const all = readMap(ATTEMPTS_KEY);
  let changed = false;
  for (const id of ids) if (all[id] && all[id].error === NOT_IN_ACCOUNT_MARKER) { delete all[id]; changed = true; }
  if (changed) writeMap(ATTEMPTS_KEY, all);
});
export function markEventConflict(eventId) {
  markEventSyncAttemptFailed(eventId, CONFLICT_MARKER);
}

/** The error recorded for this event's last failed save, or null (the send gate names its cause from it). */
export function lastSyncError(eventId) {
  const a = eventId == null ? null : readMap(ATTEMPTS_KEY)[eventId];
  return (a && a.error) || null;
}

/**
 * Last confirmed cloud success.
 *   getLastSyncTime(eventId) — ISO string for that event, or null (never confirmed).
 *   getLastSyncTime()        — most recent success across all events, falling back
 *                              to the global last-cloud-pull stamp (also real:
 *                              loadEvents writes it only after a successful pull).
 */
export function getLastSyncTime(eventId) {
  const stamps = readMap(STAMPS_KEY);
  if (eventId !== undefined) return stamps[eventId] || null;
  let latest = null;
  for (const id of Object.keys(stamps)) {
    if (!latest || new Date(stamps[id]) > new Date(latest)) latest = stamps[id];
  }
  let globalPull = null;
  try { globalPull = eventsGetGlobalLastSync(); } catch { globalPull = null; }
  if (globalPull && (!latest || new Date(globalPull) > new Date(latest))) latest = globalPull;
  return latest || null;
}

// ─── Status reader ───────────────────────────────────────────────────────────

/**
 * Honest sync status for one event. Pure read over the queue + stamps.
 * Returns one of SYNC_STATUS, or null for a missing/id-less event (a status
 * about nothing would itself be a fabrication).
 *
 * Precedence: a queued write ALWAYS beats a stamp — the newest edit is not in
 * the cloud yet, so the event cannot claim 'synced'.
 */
export function getEventSyncStatus(event) {
  const id = event && event.id;
  if (id == null || id === '') return null;
  let queued = false;
  try { queued = getPendingEventIds().includes(id); } catch { queued = false; }
  // A write on its way is not in the cloud yet either (issue #100, D-7).
  let sending = false;
  try { sending = isEventWriteInFlight(id); } catch { sending = false; }
  if (sending && !queued) return SYNC_STATUS.PENDING;
  const marked = readMap(ATTEMPTS_KEY)[id];
  if (marked && marked.error === NOT_IN_ACCOUNT_MARKER) return SYNC_STATUS.NOT_IN_ACCOUNT;
  if (queued) {
    const a = readMap(ATTEMPTS_KEY)[id];
    return a && a.error ? SYNC_STATUS.SYNC_FAILED : SYNC_STATUS.PENDING;
  }
  // A refused write is not queued (retrying would refuse again) and it
  // outranks an older success stamp: the stamp says a PREVIOUS snapshot
  // reached the cloud, which is true and not the point.
  const a = readMap(ATTEMPTS_KEY)[id];
  if (a && a.error === CONFLICT_MARKER) return SYNC_STATUS.CONFLICT;
  if (readMap(STAMPS_KEY)[id]) return SYNC_STATUS.SYNCED;
  return SYNC_STATUS.LOCAL_ONLY;
}

// ─── Which account an event belongs to (live smoke test, 11/7/2026) ─────────
// A success stamp means this device once confirmed the event in an account.
// If the account signed in now doesn't have it, it belongs to another account
// or to one that was deleted, so it must never be uploaded into this one.
// Only events that never reached any account (built signed out) move in.

/** The local events sign-in should upload: real, not in this account, never synced. */
export function eventsToUploadOnSignIn(localEvents, cloudIds, isReal) {
  const inCloud = cloudIds instanceof Set ? cloudIds : new Set();
  const stamps = readMap(STAMPS_KEY);
  return (Array.isArray(localEvents) ? localEvents : [])
    .filter(e => e && e.id && isReal(e) && !inCloud.has(e.id) && !stamps[e.id]);
}

/** Split local events into copies of account events and plans saved only on this device. */
export function splitAccountCopies(localEvents) {
  const stamps = readMap(STAMPS_KEY);
  const list = (Array.isArray(localEvents) ? localEvents : []).filter(e => e && e.id);
  return { accountCopies: list.filter(e => stamps[e.id]), deviceOnly: list.filter(e => !stamps[e.id]) };
}

/** Drop every sync record for these ids (stamps, attempts, queued writes). */
export function forgetSyncState(ids) {
  const list = (Array.isArray(ids) ? ids : []).filter(id => id != null && id !== '');
  if (!list.length) return;
  const stamps = readMap(STAMPS_KEY);
  const attempts = readMap(ATTEMPTS_KEY);
  for (const id of list) {
    delete stamps[id];
    delete attempts[id];
    try { clearPendingEventWrite(id); } catch { /* queue unreadable — nothing to flush to a deleted account */ }
  }
  writeMap(STAMPS_KEY, stamps);
  writeMap(ATTEMPTS_KEY, attempts);
}

/**
 * RETRY IS PER PLAN (owner's iPad, 12/3/2026: "Retry now" under "Synced · just
 * now"). Retry shows for a plan only when that plan has its own unsent write
 * that can still be tried: never while it is synced, waits on a choice
 * (conflict), or belongs to another account.
 */
export function retryShownFor(event) {
  const id = event && event.id;
  if (id == null || id === '') return false;
  const st = getEventSyncStatus(event);
  if (st === SYNC_STATUS.SYNCED || st === SYNC_STATUS.CONFLICT || st === SYNC_STATUS.NOT_IN_ACCOUNT) return false;
  let own = false;
  try { own = getPendingEventIds().includes(id); } catch { own = false; }
  return own;
}

/** Count of queued (unflushed) writes — pass-through to the one real queue. */
export function getPendingCount() {
  try { return eventsGetPendingCount(); } catch { return 0; }
}

// ─── Save-result glue ────────────────────────────────────────────────────────

/**
 * Digest the result object of events.saveEvent for one event — THE call the V2
 * shell makes after every cloudSaveEvent, replacing the old swallow-everything
 * catch. Stamps real successes, records real failures, ignores local-only
 * worlds (not-configured / dev studio — nothing cloudy happened, nothing to claim).
 * Returns the SYNC_STATUS the event is in after digestion (convenience for toasts).
 */
export function recordSaveResult(event, result) {
  const id = event && event.id;
  if (id == null || id === '') return null;
  if (result && result.ok) {
    markEventSynced(id);
    return SYNC_STATUS.SYNCED;
  }
  if (result && result.reason === CONFLICT_MARKER) {
    markEventConflict(id);
    return SYNC_STATUS.CONFLICT;
  }
  if (result && result.reason === NOT_IN_ACCOUNT_MARKER) {
    markEventSyncAttemptFailed(id, NOT_IN_ACCOUNT_MARKER);
    return SYNC_STATUS.NOT_IN_ACCOUNT;
  }
  if (result && result.reason === 'local-write-failed') {
    // The device copy did not land (storage full) and nothing reached the account.
    markEventSyncAttemptFailed(id, 'Save didn’t fit on this device');
    return SYNC_STATUS.SYNC_FAILED;
  }
  if (result && result.queued) {
    // reason 'error' = the cloud attempt genuinely failed; 'no-studio' = queued
    // while waiting on account setup — that is waiting, not failure.
    markEventSyncAttemptFailed(id, result.reason === 'error' ? (result.error || 'Save didn’t reach the cloud') : null);
    return result.reason === 'error' ? SYNC_STATUS.SYNC_FAILED : SYNC_STATUS.PENDING;
  }
  return getEventSyncStatus(event);
}

// ─── Flush rail ──────────────────────────────────────────────────────────────

/**
 * Retry queued writes (on demand, or from the online listener). Delegates to
 * the ONE real flush (events.flushPendingEvents), then stamps each event whose
 * queued upsert reached the cloud and records per-event errors for the ops
 * that stayed queued. `flushFn` is injectable for tests.
 * Resolves { flushed, failed, flushedIds, failedOps } (events.js shape).
 */
export async function flushPendingEvents(flushFn = eventsFlushPendingEvents, opts = {}) {
  let res = null;
  try { res = await flushFn(opts); } catch { res = null; }
  if (!res || typeof res !== 'object') return { flushed: 0, failed: getPendingCount(), flushedIds: [], failedOps: [], heldIds: [] };
  const flushedIds = Array.isArray(res.flushedIds) ? res.flushedIds : [];
  if (flushedIds.length) markEventSynced(flushedIds);
  for (const op of (Array.isArray(res.failedOps) ? res.failedOps : [])) {
    if (!op || op.type !== 'upsert') continue;
    if (op.error === CONFLICT_MARKER) markEventConflict(op.id);
    else markEventSyncAttemptFailed(op.id, op.error || 'Retry didn’t reach the cloud');
  }
  // A write held for another account was not tried, so it did not fail: it
  // waits for its own account (owner's iPad, 12/3/2026).
  const heldIds = Array.isArray(res.heldIds) ? res.heldIds : [];
  for (const id of heldIds) markEventSyncAttemptFailed(id, NOT_IN_ACCOUNT_MARKER);
  return {
    flushed: res.flushed || 0,
    failed: res.failed || 0,
    flushedIds,
    failedOps: Array.isArray(res.failedOps) ? res.failedOps : [],
    heldIds,
  };
}

/**
 * Register the browser online listener that retries the queue when the
 * connection returns. Returns an uninstaller (for the shell's effect cleanup).
 * onResult (optional) receives the flush result — the shell uses it to toast
 * "N changes synced" honestly (only when flushed > 0).
 */
export function installOnlineFlush(onResult) {
  if (typeof window === 'undefined' || !window.addEventListener) return () => {};
  const handler = () => {
    if (!getPendingCount()) return;
    flushPendingEvents().then((res) => { if (typeof onResult === 'function') onResult(res); }).catch(() => {});
  };
  window.addEventListener('online', handler);
  return () => window.removeEventListener('online', handler);
}
