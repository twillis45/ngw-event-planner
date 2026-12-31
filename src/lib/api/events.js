// ─── Events data access layer ─────────────────────────────────────────────────
// Studio-scoped (multi-tenant): rows are owned by a STUDIO, not a user — any
// member of the studio can read/write. See docs/MULTITENANCY.md.
//
// All functions degrade gracefully: when Supabase is not configured or there's
// no studio (signed out), localStorage is used directly. This keeps the app
// working identically in demo / offline mode.
//
// localStorage keys:
//   ngw-events           — canonical local copy
//   ngw-cache-last-sync  — ISO timestamp of the last successful cloud pull
//   ngw-cache-pending    — JSON array of mutations not yet flushed to Supabase
import { withCalendarFeed } from '../planCalendar';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { currentStudioId, isCloudStudioId } from './studio';
import { captureError } from '../sentry';
import { samePlan } from '../planCompare';
import { mintEventId } from '../eventIds';
import { mergePlan } from '../mergePlan';
import { isSampleEventId, SAMPLE_REFUSED } from '../samplePlan';
import { refusedRoleFromError } from '../cohostRoles';
import { shedOldestBackup } from '../customEventStore';

const onLine = () => (typeof navigator !== 'undefined' ? navigator.onLine : null);

const LOCAL_KEY     = 'ngw-events';
const LAST_SYNC_KEY = 'ngw-cache-last-sync';
const PENDING_KEY   = 'ngw-cache-pending';

// ─── Helpers ─────────────────────────────────────────────────────────────────
function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; }
}
function writeLocal(events) {
  // Board (Majors): a swallowed write here = silent data loss (e.g. iOS Private Mode);
  // the planner still sees "autosaved". Capture it instead of dropping it silently.
  // A full device sheds its oldest backups first and retries (12/14/2026); true when
  // the plan is on the device, false when it is not — saveEvent says so.
  try {
    const raw = JSON.stringify(events);
    for (;;) {
      try { localStorage.setItem(LOCAL_KEY, raw); return true; } catch (e) { if (!shedOldestBackup()) throw e; }
    }
  } catch (e) { captureError(e, { where: 'events.writeLocal', count: events?.length }); return false; }
}
function getPending() {
  try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch { return []; }
}
function setPending(queue) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(queue)); } catch {}
}
function enqueueMutation(op) {
  // A sample plan is never queued for the account (lib/samplePlan). saveEvent
  // refuses first; this keeps any other caller from storing one.
  if (op.type === 'upsert' && isSampleEventId(op.id)) return;
  const q = getPending();
  if (op.type === 'upsert') {
    const idx = q.findIndex((m) => m.type === 'upsert' && m.id === op.id);
    // A newer snapshot replaces the queued one but keeps its `base`: every
    // unsent edit in it was built on the version the FIRST one was.
    if (idx !== -1) { q[idx] = { ...op, base: q[idx].base || op.base }; } else { q.push(op); }
  } else {
    q.push(op);
  }
  setPending(q);
}
// ─── A QUEUED EDIT IS WRITTEN AGAINST THE VERSION IT WAS MADE ON (G15, 11/12) ─
// `knownVersion` is the newest version this device has SEEN, and a pull notes
// every row it returns as seen — including the row of an event with an unsent
// edit, which the shell deliberately does not adopt (local wins while queued).
// So a queued edit flushed after that pull wrote against a version whose
// content it never had, and overwrote another device's newer edit without a
// word: an edit made signed out, then a sign-in, was enough. The queue entry
// now carries the version the edit was built on (`base`), and every write of
// that event checks against it until it lands.
function queuedBase(id) {
  const op = getPending().find((m) => m && m.type === 'upsert' && m.id === id);
  return (op && op.base) || undefined;
}
// This device's own write landed: whatever is still queued for the event is
// now built on the version that write produced.
function rebaseQueued(id, stamp) {
  const q = getPending();
  const idx = q.findIndex((m) => m && m.type === 'upsert' && m.id === id);
  if (idx !== -1 && stamp) { q[idx] = { ...q[idx], base: stamp }; setPending(q); }
}

// ─── Queue observability (SYNC-HONESTY-1) ────────────────────────────────────
// Read-only views + one targeted removal so sync-state readers (lib/api/syncState)
// can tell the truth about which events have unflushed writes. The queue itself
// stays the ONE pending-writes source of truth (key: ngw-cache-pending).

/**
 * After the account is deleted, drop its events from the cache of everything
 * loaded from it (read back at every boot). Removes the given ids and any entry
 * that carries a cloud version; plans saved only on this device stay.
 */
export function forgetAccountCache(ids) {
  const gone = new Set((Array.isArray(ids) ? ids : []).filter((id) => id != null && id !== ''));
  const local = readLocal();
  if (!Array.isArray(local)) return 0;
  const kept = local.filter((e) => e && !gone.has(e.id) && !e._cloudUpdatedAt);
  if (kept.length !== local.length) writeLocal(kept);
  // The account each plan was saved to (and its email) goes with the copies:
  // a deleted account leaves no address behind on this device (12/3/2026).
  const keptIds = new Set(kept.map((e) => e.id));
  for (const e of local) if (e && !keptIds.has(e.id)) { forgetOwner(e.id); forgetBase(e.id); forgetMerged(e.id); }
  for (const id of gone) { forgetOwner(id); forgetBase(id); forgetMerged(id); }
  return local.length - kept.length;
}

/** Ids of events with a queued (unflushed) upsert. */
export function getPendingEventIds() {
  return getPending().filter((m) => m && m.type === 'upsert' && m.id != null).map((m) => m.id);
}

/** True when the given event has a queued (unflushed) upsert. */
export function hasPendingEventWrite(eventId) {
  return getPendingEventIds().includes(eventId);
}

/**
 * Drop the queued upsert for an event whose LATEST full snapshot just reached
 * the cloud by a direct save. Without this, a stale queued snapshot (from an
 * earlier failed save) would later flush OVER the newer cloud row.
 */
export function clearPendingEventWrite(eventId) {
  const q = getPending();
  const next = q.filter((m) => !(m && m.type === 'upsert' && m.id === eventId));
  if (next.length !== q.length) setPending(next);
}

// ─── A SAVE NEVER SILENTLY OVERWRITES (2026-11-02) ───────────────────────────
// LIVE_MODE_CENSUS §5 recorded this: every cloud write was a blind
// `upsert(..., { onConflict: 'id' })` — last-write-wins on the whole blob —
// which "silently discards the losing side's concurrent edits and nothing
// surfaces that." UX_08: never silently overwrite. The cloud->local direction
// was already honest (hydrate adopts a newer cloud copy and SAYS so, and never
// over a dirty local one); this is the local->cloud half.
//
// Mechanism: when the event carries the version it was loaded at, the write
// is a conditional UPDATE that lands only if the row is still at that version
// (`updated_at <= loadedAt`; the trigger bumps updated_at on every UPDATE, so
// any newer write moves it past). Zero rows matched means the row moved on —
// a newer write, or a deletion — and the caller gets `reason: 'conflict'`
// instead of a lie. The host's edit is already in the local store (saveEvent
// writes it first, unconditionally), so nothing is lost on either side.
//
// Returned `updatedAt` is the row's NEW stamp, so the caller can refresh the
// local copy's `_cloudUpdatedAt`.
//
// THE DEVICE'S OWN WRITES ARE NOT A CONFLICT. Two things would otherwise make
// a device refuse ITSELF, and the first was measured on the first cut of this:
//   1. Back-to-back edits. hostv2 saves on every patch with no debounce, so a
//      second keystroke can start before the first write's new stamp is back;
//      both carry the loaded stamp, the first lands and moves the row, and the
//      second reads as "changed somewhere else". So writes to one id are
//      CHAINED — the second starts after the first settles.
//   2. A caller that never adopts the returned stamp (the frozen CRA shell
//      ignores save results), or a reload before it could. So the newest
//      version this device produced or saw is kept HERE, per id, persisted,
//      and the comparison uses the newer of the event's stamp and that record.
//      A write only has to beat what this device has NOT seen — which is the
//      whole point.
//
// No version carried (created here, never loaded from the cloud, nothing on
// record) → the plain upsert, because there is no version to compare and an
// insert cannot conflict with anything this device knows about.
const STAMPS_KEY = 'ngw-cache-stamps';   // { [eventId]: updated_at } newest this device produced or saw
function readStamps() {
  try { return JSON.parse(localStorage.getItem(STAMPS_KEY) || '{}') || {}; } catch { return {}; }
}
/** True when `a` is a later version stamp than `b` (ISO/Postgres timestamps). */
function newerStamp(a, b) {
  if (!a) return false;
  if (!b) return true;
  const ta = Date.parse(a), tb = Date.parse(b);
  return Number.isFinite(ta) && Number.isFinite(tb) ? ta > tb : a > b;
}
function noteStamp(id, stamp) {
  if (!id || !stamp) return;
  const all = readStamps();
  if (newerStamp(stamp, all[id])) { all[id] = stamp; try { localStorage.setItem(STAMPS_KEY, JSON.stringify(all)); } catch {} }
}
function forgetStamp(id) {
  const all = readStamps();
  if (id in all) { delete all[id]; try { localStorage.setItem(STAMPS_KEY, JSON.stringify(all)); } catch {} }
}
// A REFUSED SAVE HOLDS ITS VERSION until the host chooses (2026-11-02, N3).
// Without this, a reload let loadEvents record the server's newest stamp as
// "seen", the next edit's conditional write matched it, and the newer version
// was overwritten without the host ever choosing — after she had been told it
// was left alone. While held, every write is checked against the version she
// LOADED, so it keeps being refused until resolveConflict() releases it.
const HOLD_KEY = 'ngw-cache-conflict-hold';   // { [eventId]: the version she loaded }
function readHolds() {
  try { return JSON.parse(localStorage.getItem(HOLD_KEY) || '{}') || {}; } catch { return {}; }
}
function setHold(id, stamp) {
  if (!id || !stamp) return;
  const all = readHolds(); all[id] = stamp;
  try { localStorage.setItem(HOLD_KEY, JSON.stringify(all)); } catch {}
}
function clearHold(id) {
  const all = readHolds();
  if (id in all) { delete all[id]; try { localStorage.setItem(HOLD_KEY, JSON.stringify(all)); } catch {} }
}

// ─── THE BASE OF A MERGE (owner decision 7, 12/5/2026) ─────────────────────────
// A refused save is merged per item (lib/mergePlan) instead of asking "Keep
// mine" for the whole plan, and a three-way merge needs the account's version
// the edit was made ON. The stamp of that version is already kept (STAMPS_KEY,
// a queued edit's `base`, a hold); this keeps its content, per plan, by stamp:
// the BASE_KEEP newest, plus every version a save may still need: the newest
// seen (what a save made now is built on), a queued edit's, a hold's, one a
// write in flight is using, and the version each merge was made from (her copy
// from before the merge is merged again from it). Every copy the account
// returned or took is noted (a load, a landed write). Within BASE_BUDGET
// characters in all: past it, the plans noted longest ago go first, never one
// with a version still needed. A missing base only means the host is asked.
// docs/architecture/PER_ITEM_MERGE.md
const BASE_KEY = 'ngw-cache-base';   // { [eventId]: { at, v: { [updated_at]: data } } }
const BASE_KEEP = 2;
const BASE_BUDGET = 1000000;
function readBases() {
  try { return JSON.parse(localStorage.getItem(BASE_KEY) || '{}') || {}; } catch { return {}; }
}
const basesInUse = new Map();   // eventId → Map(stamp → writes using it), in memory
function holdBase(id, stamp, n) {
  const m = basesInUse.get(id) || new Map();
  const c = (m.get(stamp) || 0) + n;
  if (c > 0) m.set(stamp, c); else m.delete(stamp);
  if (m.size) basesInUse.set(id, m); else basesInUse.delete(id);
}
// THE VERSIONS A MERGE WAS MADE FROM: { [eventId]: { stamp, from: [stamps] } }.
// `stamp` is the newest merge's version; a copy carrying an older version was
// made before she had the merge, and is written against its own version.
const MERGED_KEY = 'ngw-cache-merged';
const MERGED_KEEP = 3;
function readMerged() {
  try { return JSON.parse(localStorage.getItem(MERGED_KEY) || '{}') || {}; } catch { return {}; }
}
function noteMerged(id, stamp, from) {
  const all = readMerged();
  const cur = all[id] || { from: [] };
  all[id] = { stamp, from: [...cur.from.filter((x) => x !== from), from].slice(-MERGED_KEEP) };
  try { localStorage.setItem(MERGED_KEY, JSON.stringify(all)); } catch {}
}
function forgetMerged(id) {
  const all = readMerged();
  if (id in all) { delete all[id]; try { localStorage.setItem(MERGED_KEY, JSON.stringify(all)); } catch {} }
}
/** Every version of this plan a save may still need. */
function neededBases(id, holds, stamps, merged) {
  const need = new Set();
  const q = queuedBase(id); if (q) need.add(q);
  if (holds[id]) need.add(holds[id]);
  if (stamps[id]) need.add(stamps[id]);
  for (const s of (merged[id] && merged[id].from) || []) need.add(s);
  for (const s of (basesInUse.get(id) || new Map()).keys()) need.add(s);
  return need;
}
/** Note the account's content at a version: entries [{ id, stamp, data }]. */
function noteBases(entries) {
  const list = (entries || []).filter((e) => e && e.id && e.stamp && e.data && typeof e.data === 'object');
  if (!list.length) return;
  const all = readBases();
  const holds = readHolds(); const stamps = readStamps(); const merged = readMerged();
  const now = Date.now();
  for (const { id, stamp, data } of list) {
    const v = { ...((all[id] && all[id].v) || {}), [stamp]: data };
    const keep = new Set(Object.keys(v).sort((a, b) => (newerStamp(a, b) ? -1 : newerStamp(b, a) ? 1 : 0)).slice(0, BASE_KEEP));
    for (const s of neededBases(id, holds, stamps, merged)) keep.add(s);
    const kept = {};
    for (const s of Object.keys(v)) if (keep.has(s)) kept[s] = v[s];
    all[id] = { at: now, v: kept };
  }
  const touched = new Set(list.map((e) => e.id));
  // Room is made from what no save needs, the plans noted longest ago first:
  // first whole plans nothing is pending, held or in flight for, then any
  // version of another plan that no save still needs. Never one a save needs.
  const pending = new Set(getPending().map((m) => m && m.id));
  const byAge = Object.keys(all).sort((a, b) => (all[a].at || 0) - (all[b].at || 0));
  const spare = [];
  for (const id of byAge) if (!touched.has(id) && !pending.has(id) && !holds[id] && !basesInUse.has(id)) for (const s of Object.keys(all[id].v || {})) spare.push([id, s]);
  for (const id of byAge) {
    const need = neededBases(id, holds, stamps, merged);
    for (const s of Object.keys(all[id].v || {})) if (!need.has(s) && !spare.some(([i, x]) => i === id && x === s)) spare.push([id, s]);
  }
  const drop = () => {
    const [id, s] = spare.shift();
    if (all[id] && all[id].v) { delete all[id].v[s]; if (!Object.keys(all[id].v).length) delete all[id]; }
    return JSON.stringify(all);
  };
  let out = JSON.stringify(all);
  while (out.length > BASE_BUDGET && spare.length) out = drop();
  // Past the device's storage quota too: the same, one at a time. With
  // nothing left to drop, what is stored stays as it was.
  for (;;) {
    try { localStorage.setItem(BASE_KEY, out); return; } catch (e) {
      if (!spare.length) { captureError(e, { where: 'events.noteBases', size: out.length }); return; }
      out = drop();
    }
  }
}
function baseAt(id, stamp) {
  const b = id && stamp ? readBases()[id] : null;
  return (b && b.v && b.v[stamp]) || null;
}
function forgetBase(id) {
  const all = readBases();
  if (id in all) { delete all[id]; try { localStorage.setItem(BASE_KEY, JSON.stringify(all)); } catch {} }
}

// ─── EACH PLAN REMEMBERS ITS ACCOUNT (owner's iPad, 12/3/2026) ─────────────────
// A plan made while one account was signed in stayed on the device when another
// signed in, and every save of it then wrote against the other account's
// studio: zero rows, "changed somewhere else", then "no longer in your
// account" — it never was. So the account a plan was loaded from or saved to
// is kept here, per id ({ studio, email }; the email only names it on this
// device), first account wins: a different account never re-labels it by
// SAVING. A LOAD is different (owner's iPad, 12/4/2026): the account just
// returned the plan, so the plan is there. With first-wins on loads too, a
// co-host who loaded the plan on this iPad first kept the owner's own plan
// tagged to the co-host's account; every edit was held and every send stopped.
const OWNER_KEY = 'ngw-cache-owner';
function readOwners() {
  try { return JSON.parse(localStorage.getItem(OWNER_KEY) || '{}') || {}; } catch { return {}; }
}
function noteOwner(id, studio, email, { loaded = false } = {}) {
  if (!id || !studio) return;
  const all = readOwners();
  const cur = all[id];
  if (cur && cur.studio !== studio && !loaded) return;
  if (cur && cur.studio !== studio) { all[id] = { studio, email: email || null }; try { localStorage.setItem(OWNER_KEY, JSON.stringify(all)); } catch {} return; }
  all[id] = { studio, email: email || (cur && cur.email) || null };
  try { localStorage.setItem(OWNER_KEY, JSON.stringify(all)); } catch {}
}
function forgetOwner(id) {
  const all = readOwners();
  if (id in all) { delete all[id]; try { localStorage.setItem(OWNER_KEY, JSON.stringify(all)); } catch {} }
}
// Who needs to know the account just returned these plans (syncState clears
// a stale "another account's" mark).
const loadedListeners = new Set();
export function onPlansLoaded(fn) { loadedListeners.add(fn); return () => loadedListeners.delete(fn); }

/** The account this plan was loaded from or saved to on this device: { studio, email } or null. */
export function accountOfPlan(id) {
  const o = id ? readOwners()[id] : null;
  return o && o.studio ? { studio: o.studio, email: o.email || null } : null;
}
async function signedInEmail() {
  try { const { data } = await supabase.auth.getSession(); return (data && data.session && data.session.user && data.session.user.email) || null; } catch { return null; }
}

/** The version this device should write against: its copy's stamp or the newest on record, whichever is later — unless a refused save is holding the version she loaded. */
export function knownVersion(event) {
  const held = event && event.id ? readHolds()[event.id] : undefined;
  const carried = event && event._cloudUpdatedAt;
  if (held) {
    // The hold guards HER copy — the one she loaded at `held`. A copy carrying a
    // NEWER version is the account's copy, taken on this device (the frozen CRA
    // shell does that on reload): editing it is not overwriting anything she has
    // not seen, so the hold is released rather than refusing her forever.
    if (!newerStamp(carried, held)) return held;
    clearHold(event.id);
  }
  const own = event && event.id ? readStamps()[event.id] : undefined;
  return newerStamp(own, carried) ? own : carried;
}

export { samePlan };

// ─── A REFUSED WRITE IS NEVER A STORM (production, 12/3/2026) ───────────────
// Supabase logged 3,475 refusals (42501, row-level security on events) in a
// burst of about 7 a second. Writes for one plan run one after another (below),
// so a pile of saves drained at one request per round trip, and a refusal was
// queued again and retried at every flush. Two guards, checked as each write
// is about to go, so a pile built up in the meantime cannot get past them:
//  · REFUSED BY ROW-LEVEL SECURITY: the plan is another account's. Recorded for
//    the account signed in now, answered "not in this account", held, and never
//    sent to that account again. Its own account can still save it.
//  · A FAILED TRY WAITS: one prompt retry, then exponential backoff from
//    RETRY_BASE_MS, capped at RETRY_CAP_MS, and at most RETRY_LIMIT tries per
//    plan per session. A try
//    that lands resets it. The edit is always kept, queued.
export const RETRY_LIMIT = 5;
const RETRY_BASE_MS = 2000;
const RETRY_CAP_MS = 5 * 60 * 1000;
const REFUSED_KEY = 'ngw-cache-refused';
function readRefused() {
  try { return JSON.parse(localStorage.getItem(REFUSED_KEY) || '{}') || {}; } catch { return {}; }
}
function refusedHere(id, sid) { const r = readRefused()[id]; return Array.isArray(r) && r.includes(sid); }
function noteRefused(id, sid) {
  const all = readRefused();
  const cur = Array.isArray(all[id]) ? all[id] : [];
  if (!cur.includes(sid)) { all[id] = [...cur, sid]; try { localStorage.setItem(REFUSED_KEY, JSON.stringify(all)); } catch {} }
}
function forgetRefused(id) {
  const all = readRefused();
  if (id in all) { delete all[id]; try { localStorage.setItem(REFUSED_KEY, JSON.stringify(all)); } catch {} }
}
export function isRowSecurityRefusal(e) {
  const code = e && (e.code || (e.error && e.error.code));
  return code === '42501' || /row-level security/i.test(String((e && e.message) || ''));
}
const tries = new Map();   // eventId → { n, next } for this session
class TryLater extends Error { constructor() { super('waiting to retry'); this.tryLater = true; } }
function mayTry(id, manual) {
  const t = tries.get(id);
  if (!t) return true;
  if (t.n >= RETRY_LIMIT) return false;
  return manual || Date.now() >= t.next;
}
function noteFailedTry(id) {
  const t = tries.get(id) || { n: 0, next: 0 };
  t.n += 1;
  // One prompt retry (a flush when the connection is back), then waits that double.
  t.next = t.n <= 1 ? 0 : Date.now() + Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** (t.n - 2));
  tries.set(id, t);
}
/** Tests only: a new session's retry guard. */
export function __resetRetryGuard() { tries.clear(); }
const refusedResult = (id) => ({ ok: false, queued: false, reason: 'not-in-account', account: accountOfPlan(id) });

const inFlight = new Map();   // eventId → the write currently running for it
function writeGuarded(sid, event, base, opts = {}) {
  const id = event && event.id;
  // The one door every direct write to the events table passes (saveEvent, the
  // queue flush, resolveConflict, undoKeepMine): a sample plan stops here.
  if (isSampleEventId(id)) return Promise.resolve({ ...SAMPLE_REFUSED });
  const prev = inFlight.get(id) || Promise.resolve();
  const run = prev.catch(() => {}).then(() => {
    if (refusedHere(id, sid)) return refusedResult(id);
    if (!mayTry(id, opts.manual)) throw new TryLater();
    return writeGuardedNow(sid, event, base, opts).then((r) => {
      if (r && r.ok) { tries.delete(id); forgetRefused(id); }
      return r;
    }, (e) => {
      if (isRowSecurityRefusal(e)) { noteRefused(id, sid); return refusedResult(id); }
      noteFailedTry(id);
      throw e;
    });
  });
  inFlight.set(id, run);
  run.then(() => { if (inFlight.get(id) === run) inFlight.delete(id); }, () => { if (inFlight.get(id) === run) inFlight.delete(id); });
  return run;
}

async function writeGuardedNow(sid, event, base, opts = {}) {
  const { _cloudUpdatedAt: _carried, _cohostOf: cohostOf, ...raw } = event;
  // The plan's open dated items ride every save of a plan with a date
  // (lib/planCalendar.withCalendarFeed): the feed and the Monday note read
  // them, so the server never derives a date.
  const data = withCalendarFeed(raw);
  // PER-EVENT CO-HOST (026, 11/16/2026): a co-hosted event is written in its
  // HOST'S studio, never the co-host's own — `_cohostOf` is that studio, set
  // on load and never saved. And it is never upserted: an upsert could create
  // or re-home the row (the database refuses both; this never asks).
  const owner = cohostOf || sid;
  // A held conflict outranks everything (resolveConflict writes through it);
  // then the version the caller or the queue says the edit was made on.
  const held = readHolds()[event.id];
  // A copy made before she had a merge carries an older version than the
  // merge: it is written against its own version, so it is refused and merged
  // again from it — or, with no base kept for it, held and asked — never
  // landing over the merge.
  const merge = readMerged()[event.id];
  const premerge = !held && !base && !queuedBase(event.id) && _carried && merge && newerStamp(merge.stamp, _carried) ? _carried : null;
  const loadedAt = premerge || (!held && (base || queuedBase(event.id))) || knownVersion(event);
  if (loadedAt) holdBase(event.id, loadedAt, 1);
  try { return await writeAgainst(sid, event, base, opts, { data, owner, cohostOf, held, loadedAt }); } finally { if (loadedAt) holdBase(event.id, loadedAt, -1); }
}

async function writeAgainst(sid, event, base, opts, { data, owner, cohostOf, held, loadedAt }) {
  if (loadedAt) {
    const { data: rows, error } = await supabase
      .from('events')
      .update({ data })
      .eq('id', event.id).eq('studio_id', owner)
      .lte('updated_at', loadedAt)
      .select('id, updated_at');
    if (error) throw error;
    if (rows && rows.length) {
      noteStamp(event.id, rows[0].updated_at);
      noteBases([{ id: event.id, stamp: rows[0].updated_at, data }]);
      noteOwner(event.id, sid, await signedInEmail());
      rebaseQueued(event.id, rows[0].updated_at);
      return { ok: true, updatedAt: rows[0].updated_at };
    }
    // Zero rows: newer write, or gone. One read tells which, and what it holds.
    const { data: cur, error: e2 } = await supabase
      .from('events').select('updated_at, data').eq('id', event.id).eq('studio_id', owner).maybeSingle();
    if (e2) throw e2;
    // THE SAME PLAN IS NO CONFLICT (owner's iPad, 12/3/2026): another device
    // that merged the same guest replies, or recounted its checklist, moved the
    // version without changing the plan. Her copy takes the account's version;
    // nothing is written and nothing is asked of her.
    // An unsent edit still queued for this plan is hers too: until it lands,
    // the copies are not known to match, and the hold stays.
    const unsent = getPending().some((m) => m && m.type === 'upsert' && m.id === event.id && m.event && !samePlan(withCalendarFeed(m.event), cur && cur.data));
    // NOT IN THIS ACCOUNT (owner's iPad, 12/3/2026): no row here at all is not
    // "changed somewhere else". The plan is another account's (or gone from
    // this one); nothing is held, and nothing is ever written here for it.
    if (!cur) return { ok: false, queued: false, reason: 'not-in-account', account: accountOfPlan(event.id) };
    if (cur && cur.updated_at && !unsent && samePlan(data, cur.data)) {
      clearHold(event.id);
      noteStamp(event.id, cur.updated_at);
      rebaseQueued(event.id, cur.updated_at);
      return { ok: true, updatedAt: cur.updated_at, matched: true };
    }
    // CHANGES COMBINE PER ITEM (owner decision 7, 12/5/2026): the account's
    // copy and hers are merged against the version her edit was made on, and
    // the merge is written. The host is asked only when there is no merge: no
    // base on this device, a merge error, a held choice of hers, or the plan
    // moving again on every try.
    if (!held) {
      // Made earlier than now: sent from the queue, or built on a version the
      // caller or the queue names (an edit made signed out or offline).
      const earlier = !!(opts.queued || base || queuedBase(event.id));
      const merged = await writeMerged(event.id, owner, sid, loadedAt, data, cur, cohostOf, earlier);
      if (merged) return merged;
    }
    setHold(event.id, loadedAt);
    return { ok: false, queued: false, reason: 'conflict', loadedAt, serverUpdatedAt: cur ? cur.updated_at : null };
  }
  if (cohostOf) {
    const { data: rows, error } = await supabase
      .from('events').update({ data }).eq('id', event.id).eq('studio_id', owner).select('updated_at');
    if (error) throw error;
    if (!rows || !rows.length) return { ok: false, queued: false, reason: 'cohost-gone' };
    noteStamp(event.id, rows[0].updated_at);
    noteBases([{ id: event.id, stamp: rows[0].updated_at, data }]);
    return { ok: true, updatedAt: rows[0].updated_at };
  }
  const { data: rows, error } = await supabase
    .from('events')
    .upsert({ id: event.id, studio_id: sid, data }, { onConflict: 'id' })
    .select('updated_at');
  if (error) throw error;
  const updatedAt = rows && rows[0] ? rows[0].updated_at : undefined;
  noteStamp(event.id, updatedAt);
  noteBases([{ id: event.id, stamp: updatedAt, data }]);
  noteOwner(event.id, sid, await signedInEmail());
  return { ok: true, updatedAt };
}

// The merge of a refused write, written against the account's copy it was
// merged with, and read again if that moved too (a few tries at most). Returns
// the result to give the caller, or null when the host has to be asked. The
// stamp it lands at is this device's own (so the next save builds on it), and
// is recorded as a merge: a copy of hers made before she had the merge is
// merged again from its own version, not written over it. The caller takes
// `merged` (the plan as the account now has it) as her copy, and `collisions`
// (the parts both changed where hers was kept) and `replies` (the guest
// replies both changed, where the account's was kept) to say so.
// The host is asked instead when a QUEUED edit collides at all: it was made
// before the account moved on, or not, and with no clock to tell, it is not
// given a field both sides changed.
const MERGE_TRIES = 3;
async function writeMerged(id, owner, sid, loadedAt, mine, cur, cohostOf, queued) {
  const base = baseAt(id, loadedAt);
  if (!base) return null;
  let theirs = cur;
  for (let attempt = 0; attempt < MERGE_TRIES; attempt++) {
    if (!theirs || !theirs.updated_at || !theirs.data || typeof theirs.data !== 'object') return null;
    let res;
    try { res = mergePlan(base, mine, theirs.data); } catch (e) { captureError(e, { where: 'events.mergePlan', id }); return null; }
    if (queued && res.collisions.length) return null;
    const data = withCalendarFeed(res.plan);
    const { data: rows, error } = await supabase
      .from('events').update({ data })
      .eq('id', id).eq('studio_id', owner)
      .lte('updated_at', theirs.updated_at)
      .select('id, updated_at');
    if (error) throw error;
    if (rows && rows.length) {
      const stamp = rows[0].updated_at;
      noteMerged(id, stamp, loadedAt);
      noteStamp(id, stamp);
      noteBases([{ id, stamp, data }]);
      noteOwner(id, sid, await signedInEmail());
      return { ok: true, updatedAt: stamp, merged: { ...data, id, _cloudUpdatedAt: stamp, ...(cohostOf ? { _cohostOf: cohostOf } : {}) }, conflicts: res.conflicts, collisions: res.collisions, replies: res.replies };
    }
    const { data: again, error: e2 } = await supabase
      .from('events').select('updated_at, data').eq('id', id).eq('studio_id', owner).maybeSingle();
    if (e2) throw e2;
    theirs = again;
  }
  return null;
}

// ─── Resolving a conflict (N3, ruled by the owner 2026-11-02) ─────────────────
// Two choices, each undoable. Both read the account's CURRENT row first, so the
// host chooses against what is really there now, not a stale memory of it.
async function readCloudRow(sid, id) {
  const { data: row, error } = await supabase
    .from('events').select('id, data, updated_at').eq('id', id).eq('studio_id', sid).maybeSingle();
  if (!row && !error) {
    // A co-hosted event lives in its host's studio; the rules show it to its co-host only.
    const { data: co, error: e2 } = await supabase
      .from('events').select('id, data, updated_at, studio_id').eq('id', id).neq('studio_id', sid).maybeSingle();
    if (e2) throw e2;
    return co ? { ...co, data: { ...co.data, _cohostOf: co.studio_id } } : null;
  }
  if (error) throw error;
  return row || null;
}
const KEEP_MINE_TRIES = 3;
function dropQueued(id) {
  const q = getPending();
  const kept = q.filter((m) => !(m && m.type === 'upsert' && m.id === id));
  if (kept.length !== q.length) setPending(kept);
}
function replaceLocal(ev) {
  const local = readLocal();
  writeLocal(local.some((e) => e.id === ev.id) ? local.map((e) => (e.id === ev.id ? ev : e)) : [...local, ev]);
}

/**
 * choice 'theirs' — "Use the newer version": adopt the account's copy here. No
 *   cloud write. Returns { ok, event: theirs, previous: her copy }.
 * choice 'mine'   — "Keep mine": write her copy, CONDITIONALLY against the
 *   version she has just been shown. If it moved again in between, that is a
 *   new conflict and is refused like any other — a choice is never a blind
 *   overwrite. Returns { ok, event: hers (new stamp), replaced: theirs }.
 */
/**
 * The account's copy of a plan in conflict, read only, for "What's different"
 * (lib/conflictSummary). null when there is none to read, or no account.
 */
export async function accountCopyOf(eventId) {
  if (!isSupabaseConfigured() || !supabase || !eventId) return null;
  try {
    const sid = await currentStudioId();
    if (!sid || !isCloudStudioId(sid)) return null;
    const row = await readCloudRow(sid, eventId);
    return row ? row.data || null : null;
  } catch { return null; }
}

export async function resolveConflict(localEvent, choice) {
  if (!isSupabaseConfigured() || !supabase) return { ok: false, reason: 'not-configured' };
  const sid = await currentStudioId();
  if (!sid || !isCloudStudioId(sid)) return { ok: false, reason: 'no-studio' };
  const id = localEvent && localEvent.id;
  const row = await readCloudRow(sid, id);
  if (!row) return { ok: false, reason: 'gone' };
  const theirs = { ...row.data, id: row.id, _cloudUpdatedAt: row.updated_at };
  if (choice === 'theirs') {
    clearHold(id);
    noteStamp(id, row.updated_at);
    noteBases([{ id, stamp: row.updated_at, data: row.data }]);
    replaceLocal(theirs);
    return { ok: true, event: theirs, previous: localEvent };
  }
  // Write against EXACTLY the version she was shown — not "the newest this
  // device has on record", which could differ — by holding it for this write.
  // KEEP MINE HOLDS (owner, 12/3/2026: "Keep mine didn't work"): another device
  // that only recounted (RECOMPUTED) between the read and the write moved the
  // version without changing the plan she chose over, so it is read again and
  // written again, a few times at most. A real change in between still stops.
  let shown = row;
  let res = null;
  for (let attempt = 0; attempt < KEEP_MINE_TRIES; attempt++) {
    setHold(id, shown.updated_at);
    res = await writeGuarded(sid, { ...localEvent, _cloudUpdatedAt: shown.updated_at });
    if (res.ok || res.reason !== 'conflict') break;
    const again = await readCloudRow(sid, id);
    if (!again || !samePlan(again.data, shown.data)) break;
    shown = again;
  }
  if (!res.ok) return res;                       // moved again for real: refused, and still held
  clearHold(id);
  // What was queued before her choice is older than the copy she kept: it must
  // not be flushed over it.
  dropQueued(id);
  const hers = { ...localEvent, _cloudUpdatedAt: res.updatedAt };
  replaceLocal(hers);
  return { ok: true, event: hers, replaced: theirs };
}

/**
 * Undo "Keep mine": put the account's previous version back, and return to the
 * state before the choice — her copy here, the conflict held, her next edit
 * refused again. `stampAfterMine` is the version her "Keep mine" wrote.
 */
export async function undoKeepMine(replaced, stampAfterMine, mineLocal) {
  if (!isSupabaseConfigured() || !supabase) return { ok: false, reason: 'not-configured' };
  const sid = await currentStudioId();
  if (!sid || !isCloudStudioId(sid)) return { ok: false, reason: 'no-studio' };
  setHold(replaced.id, stampAfterMine);          // write against exactly what "Keep mine" left
  const res = await writeGuarded(sid, { ...replaced, _cloudUpdatedAt: stampAfterMine });
  if (!res.ok) return res;
  setHold(mineLocal.id, mineLocal._cloudUpdatedAt || stampAfterMine);
  replaceLocal(mineLocal);
  return { ok: true, event: mineLocal };
}

/** Undo "Use the newer version": her copy back here and the conflict held again. Local only — the account was never touched. */
export function undoUseTheirs(previous) {
  if (!previous || !previous.id) return { ok: false };
  setHold(previous.id, previous._cloudUpdatedAt);
  replaceLocal(previous);
  return { ok: true, event: previous };
}

// ─── Public API (signatures unchanged) ─────────────────────────────────────────

/** Load all events for the current studio. Falls back to local cache. */
// THE LIGHT READ (item 44, 12/30/2026): ids and version stamps only, own and
// co-hosted plans, for the poll that looks for another device's edit
// (hostv2/src/useAccountPoll.js). NOTHING is recorded here: a stamp noted by
// this read would count as "seen", and the next save from this device could
// then overwrite the newer edit. Throws on a failed read, so the caller can
// back off. Null when there is no account to read.
export async function loadPlanStamps() {
  if (!isSupabaseConfigured() || !supabase) return null;
  const sid = await currentStudioId();
  if (!sid || !isCloudStudioId(sid)) return null;
  const read = async (query) => { const { data, error } = await query; if (error) throw error; return data || []; };
  const [own, cohosted] = await Promise.all([
    read(supabase.from('events').select('id, updated_at').eq('studio_id', sid)),
    read(supabase.from('events').select('id, updated_at').neq('studio_id', sid)),
  ]);
  return own.concat(cohosted);
}
/** Of those rows, the ones later than anything this device has produced or loaded. */
export function newerThanHere(rows) {
  const stamps = readStamps();
  return (rows || []).filter((r) => r && r.id && newerStamp(r.updated_at, stamps[r.id]));
}

export async function loadEvents() {
  if (!isSupabaseConfigured() || !supabase) return readLocal();
  const sid = await currentStudioId();
  // Sprint 58E-B: no real (uuid) studio ⇒ local-only (dev-bypass 'dev-studio' is
  // not a uuid and would 400). Avoids a doomed cloud round-trip on hydration.
  if (!sid || !isCloudStudioId(sid)) return readLocal();
  // PER-EVENT CO-HOST (026): the events this person co-hosts live in their
  // host's studio; the database rules return only those to this query. It is
  // started NOW, beside the host's own query, never after it: one more round
  // trip on this path delayed the sign-in upload enough to lose its "your
  // event is on your account" toast (CI, tryFirstSignInToKeep, 11/16/2026).
  const cohosted = (async () => {
    try {
      const { data: co, error: coErr } = await supabase
        .from('events').select('id, data, updated_at, studio_id').neq('studio_id', sid);
      if (coErr) throw coErr;
      return co || [];
    } catch (coE) { captureError(coE, { where: 'events.loadEvents.cohosted' }); return []; }
  })();
  try {
    const { data, error } = await supabase
      .from('events')
      .select('id, data, updated_at')
      .eq('studio_id', sid)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    // `_cloudUpdatedAt` is the row's `updated_at` COLUMN, never the blob — the
    // version this device loaded, carried as provenance (same convention as
    // `_sample`). saveEvent writes conditionally against it, so a newer write
    // from another device is refused and disclosed instead of silently
    // overwritten. Stripped from `data` on every write, so the blob never
    // carries a stale copy of its own column.
    const events = (data || []).map((row) => ({ ...row.data, id: row.id, _cloudUpdatedAt: row.updated_at }));
    // Tagged with the studio they belong to (`_cohostOf`, never saved). A
    // failure there costs only the co-hosted list, never the host's own events.
    (await cohosted).forEach((row) => events.push({ ...row.data, id: row.id, _cloudUpdatedAt: row.updated_at, _cohostOf: row.studio_id }));
    events.forEach((e) => noteStamp(e.id, e._cloudUpdatedAt));   // seen — see writeGuarded
    // …and what each held, for a merge of an edit made on it (THE BASE OF A MERGE).
    noteBases((data || []).map((row) => ({ id: row.id, stamp: row.updated_at, data: row.data })).concat(
      (await cohosted).map((row) => ({ id: row.id, stamp: row.updated_at, data: row.data }))));
    const email = await signedInEmail();
    events.forEach((e) => noteOwner(e.id, sid, email, { loaded: true }));   // the account it came from
    loadedListeners.forEach((fn) => { try { fn(events.map((e) => e.id)); } catch { /* a listener never breaks a load */ } });
    writeLocal(events);
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    return events;
  } catch (e) {
    captureError(e, { where: 'events.loadEvents', onLine: onLine() });
    return readLocal();
  }
}

/**
 * Persist a single event (guarded upsert). Queues locally if cloud write fails.
 *   { ok: false, queued: false, reason: 'conflict', loadedAt, serverUpdatedAt }
 *     — the row changed since this device loaded it; NOT written, NOT queued,
 *       the local copy keeps the edit. See writeGuarded.
 *
 * SYNC-HONESTY-1: now returns an honest result object so callers (V2 shell via
 * lib/api/syncState) can distinguish a real cloud success from a swallowed
 * failure. Existing callers that ignore the return value are unaffected.
 *   { ok: true }                                        — cloud row confirmed written
 *   { ok: false, queued: true,  reason: 'no-studio' }   — no studio yet; write queued
 *   { ok: false, queued: true,  reason: 'error', error } — cloud write failed; queued for retry
 *   { ok: false, queued: false, reason: 'not-configured' | 'local-studio' } — local-only world
 */
export async function saveEvent(event, opts = {}) {
  const local = readLocal();
  const kept = writeLocal(local.some((e) => e.id === event.id)
    ? local.map((e) => (e.id === event.id ? event : e))
    : [...local, event]);
  // The device copy did not land (storage full, nothing left to shed): never
  // answer as if it had. Only a cloud save below can still make this edit safe.
  const LOCAL_FAILED = { ok: false, queued: false, reason: 'local-write-failed' };

  // A SAMPLE PLAN STAYS ON THIS DEVICE (lib/samplePlan). The device copy above
  // is kept as before; nothing is written to the account and nothing is queued.
  if (isSampleEventId(event.id)) return kept ? { ...SAMPLE_REFUSED } : LOCAL_FAILED;
  if (!isSupabaseConfigured() || !supabase) return kept ? { ok: false, queued: false, reason: 'not-configured' } : LOCAL_FAILED;
  // Marked BEFORE the first await (issue #100, D-7): until the write settles the
  // event is neither queued nor re-stamped, and a pull landing in that gap read
  // it as synced and adopted the older cloud row over the edit.
  saving.set(event.id, (saving.get(event.id) || 0) + 1);
  // `opts.base`: the version this copy was built on, when the caller knows it
  // is older than the newest this device has seen (see queuedBase).
  try { const r = await saveEventToCloud(event, opts && opts.base); return kept ? r : { ...r, localSaved: false }; } finally {
    const n = (saving.get(event.id) || 1) - 1;
    if (n > 0) saving.set(event.id, n); else saving.delete(event.id);
  }
}

// Writes started on this device that have not settled yet. In memory only: a
// reload ends every in-flight write, and a write that failed is in the queue.
const saving = new Map();
/** True while a save for this event is on its way to the cloud. */
export function isEventWriteInFlight(eventId) { return (saving.get(eventId) || 0) > 0; }

/**
 * True when a pulled copy is OLDER than the newest version this device wrote
 * or saw — a read that started before this device's own write landed. Such a
 * copy is not "someone else's later write" and must never replace the local
 * one. Strictly older: loadEvents records the stamp of every row it returns,
 * so a genuinely newer row from another device carries exactly that stamp.
 */
export function cloudCopyIsStale(cloudEvent) {
  const stamp = cloudEvent && cloudEvent._cloudUpdatedAt;
  if (!stamp || !cloudEvent.id) return false;
  return newerStamp(readStamps()[cloudEvent.id], stamp);
}

/**
 * Two copies of one event say the same thing. `_cloudUpdatedAt` is the row's
 * version, not the event, and object KEY ORDER is not content: Postgres jsonb
 * stores keys in its own order, so this device's own write came back "different"
 * and was announced as a newer version from the account (issue #100, D-7).
 * Array order IS content (guest and task order are the host's).
 */
export function sameEventContent(a, b) {
  const canon = (v) => (Array.isArray(v) ? v.map(canon)
    : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {})
      : v);
  // calendarFeed is derived from the rest of the plan on every save (lib/planCalendar
  // withCalendarFeed); like the version stamp, a copy that differs only there is
  // the same plan. So is recordKind 'host_event': hostv2/src/eventPool.js writes it
  // onto a plan that carries none, and none already means that (lib/welcomeGate), so a
  // missing one is filled in before comparing.
  const strip = (e) => { if (!e || typeof e !== 'object') return e; const { _cloudUpdatedAt, _cohostOf, calendarFeed, calendarDay, recordKind, ...rest } = e; return { ...rest, recordKind: recordKind || 'host_event' }; };
  return JSON.stringify(canon(strip(a))) === JSON.stringify(canon(strip(b)));
}

async function saveEventToCloud(event, base) {
  // Read before the first await: the version this edit was made on.
  const madeOn = base || queuedBase(event.id) || knownVersion(event);
  const sid = await currentStudioId();
  if (!sid) { enqueueMutation({ type: 'upsert', id: event.id, data: event, base: madeOn }); return { ok: false, queued: true, reason: 'no-studio' }; }
  // Sprint 58E-B: a non-uuid studio (dev-bypass) has no cloud row — stay local-only
  // (the localStorage write above already persisted it). Do NOT send 'dev-studio'
  // to a uuid column (22P02 400). Real prod studios are uuids and proceed normally.
  if (!isCloudStudioId(sid)) return { ok: false, queued: false, reason: 'local-studio' };
  // A PLAN FROM ANOTHER ACCOUNT IS NEVER WRITTEN INTO THIS ONE: her edit stays
  // here and waits, tagged with its own account, for that account to sign in.
  const acct = accountOfPlan(event.id);
  if (acct && acct.studio !== sid) {
    enqueueMutation({ type: 'upsert', id: event.id, data: event, base: madeOn, account: acct.studio });
    return { ok: false, queued: true, reason: 'not-in-account', account: acct };
  }
  try {
    // A conflict is an ANSWER, not an error: it is not queued (retrying a
    // refused overwrite would just refuse again) and it is not thrown.
    const res = await writeGuarded(sid, event, base);
    // Not in this account, with no account on record: kept and waiting (no
    // tag), so the account it belongs to can still take the edit.
    if (res && res.reason === 'not-in-account') {
      enqueueMutation({ type: 'upsert', id: event.id, data: event, base: madeOn });
      return { ...res, queued: true };
    }
    return res;
  } catch (e) {
    // THE HOST KEEPS THIS PART (concept C14, migration 041): the database refused a
    // co-host's change to money, the run of show or a hand-off. Retrying refuses
    // again, so it is not queued; the shell's own check normally stops it first.
    const role = refusedRoleFromError(e && e.message);
    if (role) return { ok: false, queued: false, reason: 'not-allowed', role };
    if (!(e && e.tryLater)) captureError(e, { where: 'events.saveEvent', id: event.id, onLine: onLine(), pending: getPendingCount() });
    enqueueMutation({ type: 'upsert', id: event.id, data: event, base: madeOn, account: sid });
    return { ok: false, queued: true, reason: 'error', error: (e && e.message) || String(e), ...(e && e.tryLater ? { waiting: true } : {}) };
  }
}

/** Delete an event by id (within the current studio). */
// Resolves { ok: true } once the account has the delete (or there is no account
// to tell), and { ok: false, queued: true } when it was queued for later. A
// caller that holds a tombstone keeps it until ok: a queued delete has not
// reached the account, whose next pull still returns the row (11/28/2026).
export async function deleteEvent(eventId) {
  writeLocal(readLocal().filter((e) => e.id !== eventId));
  forgetStamp(eventId);
  forgetBase(eventId); forgetMerged(eventId);
  clearHold(eventId);   // a deleted event has no conflict left to resolve
  if (!isSupabaseConfigured() || !supabase) return { ok: true };
  const sid = await currentStudioId();
  if (!sid) { enqueueMutation({ type: 'delete', id: eventId }); return { ok: false, queued: true }; }
  if (!isCloudStudioId(sid)) return { ok: true }; // Sprint 58E-B: dev-bypass non-uuid studio ⇒ local-only
  try {
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', eventId)
      .eq('studio_id', sid);
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    captureError(e, { where: 'events.deleteEvent', id: eventId, onLine: onLine() });
    enqueueMutation({ type: 'delete', id: eventId });
    return { ok: false, queued: true };
  }
}

/**
 * Flush pending mutations that failed earlier. Call when back online.
 *
 * SYNC-HONESTY-1: the result now also carries per-op detail so sync-state
 * readers can stamp real successes and explain real failures (extra fields —
 * existing { flushed, failed } consumers are unaffected):
 *   flushedIds — event ids whose queued UPSERT reached the cloud this flush
 *   failedOps  — [{ id, type, error }] for ops that stayed queued
 */
export async function flushPendingEvents(opts = {}) {
  const onlyId = opts && opts.onlyId;
  const empty = { flushed: 0, failed: 0, flushedIds: [], failedOps: [], heldIds: [] };
  if (!isSupabaseConfigured() || !supabase) return empty;
  const sid = await currentStudioId();
  // Sprint 58E-B: never retry the queue against a non-uuid (dev) studio — it would
  // 400 forever. Real-studio flushes proceed; stale dev ops stay queued harmlessly.
  if (!sid || !isCloudStudioId(sid)) return empty;
  const queue = getPending();
  if (!queue.length) return empty;
  let flushed = 0;
  const flushedIds = [];
  const failedOps = [];
  const heldIds = [];
  const remaining = [];
  let errored = 0;   // ops that tried and stayed queued (held or skipped ops are not failures)
  for (const op of queue) {
    // A sample upsert queued by an older build is dropped, never sent.
    if (op.type === 'upsert' && isSampleEventId(op.id)) continue;
    // RETRY IS PER PLAN (owner's iPad, 12/3/2026): another plan's write is
    // neither tried nor reported here.
    if (onlyId && op.id !== onlyId) { remaining.push(op); continue; }
    // ANOTHER ACCOUNT'S WRITE WAITS FOR THAT ACCOUNT: held, not tried, not failed.
    // An untagged first save (no version) for a plan another account holds is
    // held too: it must never be upserted into this one.
    const owner = op.account || ((accountOfPlan(op.id) || {}).studio);
    if (op.type === 'upsert' && owner && owner !== sid) { remaining.push(op); heldIds.push(op.id); continue; }
    try {
      if (op.type === 'upsert') {
        const r = await writeGuarded(sid, { ...op.data, id: op.id }, op.base, { manual: !!onlyId, queued: true });
        if (r && r.reason === 'not-in-account') {
          // Refused here: it is not this account's. Untag it, so the account it
          // belongs to can still take it (a refused write once came back tagged
          // to the account signed in, and its own account then held it).
          remaining.push(op.account === sid ? { ...op, account: undefined } : op);
          heldIds.push(op.id);
          continue;
        }
        if (r && r.reason === 'conflict') {
          // Not retried: the refusal is final until the host sees a newer
          // version. Dropped from the queue, reported by name, and the local
          // copy still holds the edit.
          failedOps.push({ id: op.id, type: op.type, error: 'conflict' });
          continue;
        }
        flushedIds.push(op.id);
      } else if (op.type === 'delete') {
        const { error } = await supabase
          .from('events').delete().eq('id', op.id).eq('studio_id', sid);
        if (error) throw error;
      }
      flushed++;
    } catch (e) {
      remaining.push(op);
      errored++;
      failedOps.push({ id: op.id, type: op.type, error: (e && e.message) || String(e) });
    }
  }
  setPending(remaining);
  return { flushed, failed: errored, flushedIds, failedOps, heldIds };
}

/** Import localStorage events into the current studio (first-time migration). */
export async function migrateLocalToCloud(localEvents) {
  if (!isSupabaseConfigured() || !supabase) return { migrated: 0, failed: 0 };
  const sid = await currentStudioId();
  if (!sid || !isCloudStudioId(sid)) return { migrated: 0, failed: 0 }; // Sprint 58E-B: non-uuid (dev) ⇒ skip
  let migrated = 0, failed = 0, skipped = 0, firstError = null;
  for (const event of localEvents) {
    // Sample plans are never imported; a skip is not a failure.
    if (isSampleEventId(event && event.id)) { skipped++; continue; }
    try {
      const { error } = await supabase
        .from('events')
        // Blind on purpose: a first-time import of local events has no cloud
        // version to compare. The stamp is stripped so the blob stays clean.
        .upsert({ id: event.id, studio_id: sid, data: (({ _cloudUpdatedAt, ...d }) => d)(event) }, { onConflict: 'id' });
      if (error) throw error;
      migrated++;
    } catch (e) {
      failed++;
      // Capture the FIRST real Supabase error so the "Partial import" modal can show
      // the reason (RLS studio-mismatch / auth / network) instead of a blind "N failed."
      if (!firstError) firstError = e?.message || String(e);
    }
  }
  if (migrated > 0) localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
  return { migrated, failed, skipped, firstError };
}

export function getLastSyncTime() { return localStorage.getItem(LAST_SYNC_KEY) || null; }
export function getPendingCount() { return getPending().length; }


// ─── A PLAN FROM ANOTHER ACCOUNT: THE TWO WAYS ON (owner's iPad, 12/3/2026) ───
// Fields that belong to the original plan's guests and sends, never a copy's:
// its reply link, what went out and when, and each guest's reply and invite.
// A pass belongs to the account that bought it (owner, 12/3/2026): passPurchased,
// passPurchasedAt and the rest stay with the original.
const PLAN_ONLY_KEYS = /^(rsvpCode|invitesSent|sendLedger|guestTold|nudge|lastNudge|guestLink|_cloudUpdatedAt|_cohostOf|passPurchased)/;
const GUEST_ONLY_KEYS = /^(rsvp|plusOneRsvp|datePicks|invited|nudged|replied|responded|reply|told)/i;
/**
 * "Save a copy to this account": a new plan, with a new id, in the account
 * signed in now. The guests come along; their replies and invite records stay
 * with the original, which is not touched.
 */
export function planCopy(event) {
  if (!event) return null;
  const copy = { id: mintEventId() };
  for (const [k, v] of Object.entries(event)) if (k !== 'id' && !PLAN_ONLY_KEYS.test(k)) copy[k] = v;
  if (Array.isArray(event.guests)) {
    copy.guests = event.guests.map((g) => (g && typeof g === 'object'
      ? Object.fromEntries(Object.entries(g).filter(([k]) => !GUEST_ONLY_KEYS.test(k))) : g));
  }
  // It says it is a copy (owner, 12/3/2026), so two plans never share a name.
  copy.name = (String(event.name || '').trim() || 'Your plan') + ' (copy)';
  return copy;
}
export async function copyToAccount(event) {
  if (!event) return { ok: false, reason: 'nothing' };
  const copy = planCopy(event);
  const res = await saveEvent(copy);
  return { ...res, ok: !!(res && res.ok), event: res && res.ok && res.updatedAt ? { ...copy, _cloudUpdatedAt: res.updatedAt } : copy };
}

/**
 * "Remove from this device": the copy here and everything this device kept
 * about it (its version, account, hold and unsent writes). No account is
 * touched: its own account keeps the plan.
 */
export function removeFromDevice(id) {
  if (!id) return;
  writeLocal(readLocal().filter((e) => e && e.id !== id));
  forgetStamp(id);
  forgetOwner(id);
  forgetBase(id);
  forgetMerged(id);
  clearHold(id);
  dropQueuedAll(id);
}
function dropQueuedAll(id) {
  const q = getPending();
  const kept = q.filter((m) => !(m && m.id === id));
  if (kept.length !== q.length) setPending(kept);
}
