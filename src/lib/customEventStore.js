// ─── THE HOST'S ONLY COPY, BEHIND ONE DOOR (2026-08-06) ─────────────────────
//
// WHY THIS EXISTS. On 2026-08-06 three review agents, driving a browser against
// the host's own running dev server, replaced her event store with a test event:
//
//     localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]))
//
// A wholesale array replacement, not an append. One call, and a real
// user-created event was gone. It was recovered only because a second copy
// happened to exist on the deployed origin — luck, not design.
//
// The agents were the trigger. They were not the defect. The defect is that
// this store had ONE read path and FOUR scattered write paths, no guard, no
// backup, and no way to get the data back out. A host who clears a site's data,
// switches browser, or hits a quota error loses everything with no agent
// involved — and the app's own doctrine (UX_08: "never claim cloud save when it
// is localStorage") already admits this store is the only copy.
//
// So: every write goes through saveCustomEvents(). It refuses to drop a
// user-created event unless the caller says so in as many words, and it takes a
// timestamped snapshot before it writes. Nothing here can prevent a determined
// caller from using localStorage directly — the point is that the app's own
// paths cannot do it by accident, and that a mistake is recoverable.
//
// This lives in src/lib/ rather than hostv2/src/ for one specific reason: jest
// does not compile the hostv2 tree. A guard nothing tests is not a guard — and
// this file was written the same day a syntax error in hostv2/src sailed through
// a fully green 5,451-test run.

import { reportFailure } from './failureTelemetry';

export const LS_CUSTOMS = 'ngw-hostv2-custom-events';
export const LS_BACKUP_INDEX = 'ngw-hostv2-store-backups';
export const BACKUP_PREFIX = 'ngw-hostv2-backup-';
export const LS_WRITE_LOG = 'ngw-hostv2-write-log';
export const LS_DURABILITY = 'ngw-hostv2-durability';

/** Test-created events announce themselves. Anything else is the host's. */
export const TEST_ID_PREFIX = 'E2E_TEST_';

/**
 * How many snapshots to keep, and how many characters they may hold together.
 * Old ones are dropped oldest-first, never the newest. The owner's browser held
 * 20 copies of ~401 KB (7.8 MB, 79% of localStorage) with the old cap of 10, so
 * the byte cap is the one that bites on a big plan: 3 copies at 401 KB.
 */
export const MAX_BACKUPS = 5;
export const MAX_BACKUP_CHARS = 1_500_000;
/** Two saves inside this gap share one copy, unless the write destroys data. */
export const MIN_BACKUP_GAP_MS = 60_000;
/** Set once the existing excess on a device has been pruned. Not a backup key. */
export const LS_BACKUP_CAP_DONE = 'ngw-hostv2-backupcap-v1';

const store = () => {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return null;
    return localStorage;
  } catch { return null; }   // private mode / disabled storage
};

const readJSON = (ls, key, fallback) => {
  try {
    const raw = ls.getItem(key);
    if (raw == null) return fallback;
    const v = JSON.parse(raw);
    return v == null ? fallback : v;
  } catch { return fallback; }
};

/**
 * A test event says so in its id. Nothing infers it from shape, name or
 * position — an inference here would be exactly the "absence is a claim"
 * mistake this codebase keeps finding.
 */
export function isTestEvent(ev) {
  if (!ev || typeof ev !== 'object') return false;
  return String(ev.id || '').startsWith(TEST_ID_PREFIX);
}

/** A demo seed is disposable too — it is re-created on demand, never authored. */
export function isDisposableEvent(ev) {
  if (!ev || typeof ev !== 'object') return false;
  return isTestEvent(ev) || ev.demoSeed === true;
}

/** Read the store. Never throws; a corrupt value reads as empty, not as a crash. */
export function readCustomEvents() {
  const ls = store();
  if (!ls) return [];
  const list = readJSON(ls, LS_CUSTOMS, []);
  return Array.isArray(list) ? list.filter((e) => e && e.id) : [];
}

// Every backup copy on the device, indexed or not, oldest first. The index holds
// the newest MAX_BACKUPS; a copy whose index write failed (quota) was an orphan
// that nothing ever dropped — 11 of the owner's 21 (12/14/2026). Reading the keys
// themselves reconciles them: they age out with the rest, oldest first.
const stampOf = (k) => Number(String(k).slice(BACKUP_PREFIX.length)) || 0;
const allBackupKeys = (ls, indexed) => {
  const seen = new Set(indexed);
  for (let i = 0; i < ls.length; i += 1) {
    const k = ls.key(i);
    if (k && k.startsWith(BACKUP_PREFIX) && /^\d+$/.test(k.slice(BACKUP_PREFIX.length))) seen.add(k);
  }
  return [...seen].sort((a, b) => stampOf(a) - stampOf(b));   // stable: ties keep index order
};

// Eviction to the count and byte caps. When over a cap, copies closer than
// MIN_BACKUP_GAP_MS to a newer kept copy go first (the newest of each window
// stays, and the newest overall always): a burst of near-identical copies must
// not push out older, distinct ones. Only then oldest-first, never the newest.
// Under the caps nothing is thinned, so a delete or restore copy taken inside
// the gap survives. Returns the survivors; a copy that could not be removed
// is not reported as gone by callers (they re-read the disk).
const trimToCap = (ls, keys) => {
  const size = (k) => { try { return (ls.getItem(k) || '').length; } catch { return 0; } };
  const over = (list) => list.length > MAX_BACKUPS || list.reduce((n, k) => n + size(k), 0) > MAX_BACKUP_CHARS;
  const drop = (k) => { try { ls.removeItem(k); } catch { /* already gone */ } };
  let kept = keys.slice();
  if (kept.length > 1 && over(kept)) {
    const thin = [];
    let newer = null;
    for (let i = kept.length - 1; i >= 0; i -= 1) {
      const k = kept[i];
      if (newer === null || stampOf(newer) - stampOf(k) >= MIN_BACKUP_GAP_MS) { thin.unshift(k); newer = k; } else drop(k);
    }
    kept = thin;
  }
  while (kept.length > 1 && over(kept)) drop(kept.shift());
  return kept;
};

/**
 * ONE-TIME MIGRATION. Cuts the backups already on a device to the caps, newest
 * kept. Only keys named `ngw-hostv2-backup-<digits>` are ever touched. It reports
 * what is really gone (re-read from the disk) and sets the done flag only when
 * every copy it meant to remove is gone, so a failed removeItem is retried next load.
 */
export function pruneBackupExcess() {
  const ls = store();
  if (!ls) return { removed: 0 };
  try {
    if (ls.getItem(LS_BACKUP_CAP_DONE)) return { removed: 0 };
    const index = readJSON(ls, LS_BACKUP_INDEX, []);
    const keys = allBackupKeys(ls, Array.isArray(index) ? index : []);
    const kept = trimToCap(ls, keys);
    const stuck = keys.filter((k) => !kept.includes(k) && ls.getItem(k) !== null);
    ls.setItem(LS_BACKUP_INDEX, JSON.stringify(allBackupKeys(ls, kept)));
    if (!stuck.length) ls.setItem(LS_BACKUP_CAP_DONE, '1');
    return { removed: keys.length - kept.length - stuck.length };
  } catch { return { removed: 0 }; }
}

/**
 * A full device: drop the OLDEST backup (indexed or orphan) to make room.
 * Never the newest backup and never the live store. Returns true when a copy
 * was dropped, false when nothing more may be.
 */
export function shedOldestBackup() {
  const ls = store();
  if (!ls) return false;
  const index = readJSON(ls, LS_BACKUP_INDEX, []);
  const prior = Array.isArray(index) ? index : [];
  const keys = allBackupKeys(ls, prior);
  if (keys.length <= 1) return false;
  const drop = keys[0];
  try { ls.removeItem(drop); } catch { return false; }
  try { ls.setItem(LS_BACKUP_INDEX, JSON.stringify(prior.filter((k) => k !== drop))); } catch { /* the index only shrank */ }
  return true;
};

/**
 * Snapshot the store under a timestamped key, and return that key.
 *
 * `now` is injected so tests are deterministic and so two writes in the same
 * millisecond cannot collide on a key.
 */
export function backupCustomEvents(now = Date.now(), opts = {}) {
  const ls = store();
  if (!ls) return null;
  const raw = ls.getItem(LS_CUSTOMS);
  if (raw == null) return null;             // nothing to lose yet
  const key = `${BACKUP_PREFIX}${now}`;
  try {
    const index = readJSON(ls, LS_BACKUP_INDEX, []);
    const prior = allBackupKeys(ls, Array.isArray(index) ? index : []);
    // ONE COPY PER STATE (owner's demo, 11/15/2026: Settings listed two "saved
    // copies" with the same time). A write that changes nothing would snapshot
    // the same data again; the newest copy already holds it, so it is reused.
    const newest = prior[prior.length - 1];
    if (newest && ls.getItem(newest) === raw) return newest;
    // ONE COPY PER MINUTE (12/14/2026): bursts of saves made 4 copies in 110 ms.
    // Backups exist to undo data loss, so a write that shrinks the store by more
    // than 10% or deletes an event still gets its own copy at once.
    const gap = newest ? now - stampOf(newest) : Infinity;
    const shrank = typeof opts.nextRaw === 'string' && opts.nextRaw.length < raw.length * 0.9;
    if (gap >= 0 && gap < MIN_BACKUP_GAP_MS && !shrank && !opts.destructive) return newest;
    ls.setItem(key, raw);
    // Same millisecond, same key: index it once (the copy above is the newer data).
    const next = [...prior.filter((k) => k !== key), key];
    // Oldest-first eviction, so the newest copies always survive.
    ls.setItem(LS_BACKUP_INDEX, JSON.stringify(trimToCap(ls, next)));
    return key;
  } catch {
    // Quota is the likely failure. A backup we could not take must NOT block
    // the host's own write — losing her edit to protect a snapshot of the
    // previous edit is the wrong trade. The write path reports it instead.
    return null;
  }
}

/** Newest first. */
export function listBackups() {
  const ls = store();
  if (!ls) return [];
  const index = readJSON(ls, LS_BACKUP_INDEX, []);
  return (Array.isArray(index) ? index : []).slice().reverse();
}

/** What a backup holds, without restoring it. */
export function readBackup(key) {
  const ls = store();
  if (!ls) return [];
  const list = readJSON(ls, String(key || ''), []);
  return Array.isArray(list) ? list.filter((e) => e && e.id) : [];
}

// ─── ASK THE BROWSER TO KEEP IT (2026-09-02, review board) ──────────────────
//
// The shipping profile is localStorage only. Everything else in this file —
// the backups, the drop-guard, the export — protects against THIS APP losing
// data, and none of it protects against the BROWSER evicting it. Nothing here
// had ever called navigator.storage.persist(), so a host learned their storage
// was never durable at the moment a write failed, which is after the plan is
// already gone.
//
// Two seats reached this independently: the practitioner ("an event plan that
// vanishes on a cache clear is what ends my use of the tool") and the
// accessibility seat, who is right that eviction is ROUTINE on shared,
// borrowed and low-storage devices rather than a tail risk. It is a
// device-equity item as much as a durability one.
//
// Asked ONCE and the answer recorded, because persist() can prompt and because
// a surface needs to be able to say what happened. Fire-and-forget by
// construction: nothing here may block, delay or fail a host's write.

/** What we know about durability. Sync, so a render can read it. */
export function durabilityStatus() {
  const ls = store();
  if (!ls) return { state: 'no-storage', asked: false };
  const rec = readJSON(ls, LS_DURABILITY, null);
  if (!rec || typeof rec !== 'object') return { state: 'unknown', asked: false };
  return rec;
}

/**
 * Ask once. Returns the recorded answer; never throws, never rejects.
 * `state` is one of: persisted | refused | unsupported | no-storage | unknown.
 */
export async function requestDurableStorage(now = Date.now()) {
  const ls = store();
  if (!ls) return { state: 'no-storage', asked: false };

  const prior = durabilityStatus();
  // Re-ask only if we have never had a real answer. A refusal is a real
  // answer and is NOT retried on every write.
  if (prior.asked === true) return prior;

  const write = (rec) => {
    try { ls.setItem(LS_DURABILITY, JSON.stringify(rec)); } catch { /* quota — the answer is a nicety */ }
    return rec;
  };

  const nav = typeof navigator !== 'undefined' ? navigator : null;
  if (!nav || !nav.storage || typeof nav.storage.persist !== 'function') {
    return write({ state: 'unsupported', asked: true, at: now });
  }
  try {
    // persisted() first: already-granted needs no prompt.
    let granted = false;
    if (typeof nav.storage.persisted === 'function') granted = await nav.storage.persisted();
    if (!granted) granted = await nav.storage.persist();
    return write({ state: granted ? 'persisted' : 'refused', asked: true, at: now });
  } catch {
    return write({ state: 'unsupported', asked: true, at: now });
  }
}

const logWrite = (entry) => {
  const ls = store();
  if (!ls) return;
  try {
    const log = readJSON(ls, LS_WRITE_LOG, []);
    const next = [...(Array.isArray(log) ? log : []), entry].slice(-50);
    ls.setItem(LS_WRITE_LOG, JSON.stringify(next));
  } catch { /* logging must never break a write */ }
};

// Did any list inside any event get shorter (a guest, task or row deleted)? The
// 10% whole-store test cannot see that on a big plan. Text getting shorter does
// not count; only lists do. Events are matched by id, lists by position.
const lostRows = (was, now) => {
  if (Array.isArray(was) && Array.isArray(now)) {
    return now.length < was.length || now.some((v, i) => i < was.length && lostRows(was[i], v));
  }
  if (was && now && typeof was === 'object' && typeof now === 'object' && !Array.isArray(was) && !Array.isArray(now)) {
    return Object.keys(now).some((k) => k in was && lostRows(was[k], now[k]));
  }
  return false;
};
const anyEventLostRows = (before, list) => {
  const byId = new Map(before.map((e) => [String(e.id), e]));
  return list.some((e) => byId.has(String(e.id)) && lostRows(byId.get(String(e.id)), e));
};

/**
 * THE ONE WRITE PATH.
 *
 * Refuses any write that would drop a user-created event, unless the caller
 * passes `allowRemovingUserEvents: true` — which the host's own "delete this
 * event" action does, and nothing else should.
 *
 * @param {Array}   next            the complete next state of the store
 * @param {object} [opts]
 * @param {string} [opts.reason]    what is doing this, for the log
 * @param {boolean}[opts.allowRemovingUserEvents]  explicit host-authored deletion
 * @param {boolean}[opts.force]     always take a copy of the current store, even inside
 *                                  the 60 s gap (import and restore: the undo paths)
 * @param {number} [opts.now]       injected clock, for tests
 * @returns {{ok:boolean, wrote:boolean, backupKey:string|null, dropped:string[], reason?:string}}
 */
export function saveCustomEvents(next, opts = {}) {
  const ls = store();
  const list = Array.isArray(next) ? next.filter((e) => e && e.id) : [];
  if (!ls) {
    reportFailure('save', { where: 'customEventStore.save', reason: 'no-storage', eventId: opts.eventId });
    return { ok: false, wrote: false, backupKey: null, dropped: [], reason: 'no-storage' };
  }

  const before = readCustomEvents();
  const keptIds = new Set(list.map((e) => String(e.id)));
  // A user-created event about to vanish from the store. Demo seeds and
  // E2E_TEST_ events are disposable and never count.
  const dropped = before
    .filter((e) => !keptIds.has(String(e.id)) && !isDisposableEvent(e))
    .map((e) => String(e.id));

  if (dropped.length && !opts.allowRemovingUserEvents) {
    // REFUSE. This is the exact shape of the 2026-08-06 loss: a caller
    // replacing the whole array with its own single event.
    logWrite({ at: opts.now || Date.now(), reason: String(opts.reason || 'unknown'), refused: true, dropped });
    reportFailure('save', { where: 'customEventStore.save', reason: 'would-drop-user-events', eventId: opts.eventId });
    return {
      ok: false,
      wrote: false,
      backupKey: null,
      dropped,
      reason: 'would-drop-user-events',
    };
  }

  const raw = JSON.stringify(list);
  const backupKey = backupCustomEvents(opts.now || Date.now(), { nextRaw: raw, destructive: dropped.length > 0 || opts.force === true || anyEventLostRows(before, list) });
  // A full device sheds its oldest backups and tries again before it gives up.
  let wrote = false;
  for (;;) {
    try { ls.setItem(LS_CUSTOMS, raw); wrote = true; break; } catch { if (!shedOldestBackup()) break; }
  }
  if (!wrote) {
    reportFailure('save', { where: 'customEventStore.save', reason: 'write-failed', eventId: opts.eventId });
    return { ok: false, wrote: false, backupKey, dropped, reason: 'write-failed' };
  }
  logWrite({
    at: opts.now || Date.now(),
    reason: String(opts.reason || 'unknown'),
    refused: false,
    count: list.length,
    dropped,
    backupKey,
  });
  // Fire-and-forget, AFTER the write has already succeeded. Never awaited: a
  // durability question must not delay, block or fail a host's save.
  try { requestDurableStorage(opts.now || Date.now()); } catch { /* never */ }
  return { ok: true, wrote: true, backupKey, dropped };
}

/**
 * One edit to one saved event, for every shell.
 * Reads the COMMITTED list, so back-to-back edits build on the last successful
 * write even before a caller re-renders; `opts.fallback` is the caller's list,
 * used only when the store does not hold the event yet.
 * @returns {{ok:boolean, saved:object|null, next:Array|null, reason?:string}}
 */
export function patchSavedEvent(eventId, obj, opts = {}) {
  const stored = readCustomEvents();
  const has = (l) => Array.isArray(l) && l.some((c) => c && c.id === eventId);
  const list = has(stored) ? stored : has(opts.fallback) ? opts.fallback : null;
  if (!list) return { ok: false, saved: null, next: null, reason: 'no-such-event' };
  let saved = null;
  const next = list.map((c) => {
    if (!c || c.id !== eventId) return c;
    saved = { ...c, ...obj };
    return saved;
  });
  const res = saveCustomEvents(next, { reason: opts.reason || 'patch-event', eventId });
  return res.ok ? { ok: true, saved, next } : { ok: false, saved: null, next: null, reason: res.reason };
}

/** Put a backup back. Guarded the same way — restoring cannot silently drop either. */
export function restoreBackup(key, opts = {}) {
  const list = readBackup(key);
  if (!list.length) return { ok: false, wrote: false, backupKey: null, dropped: [], reason: 'empty-backup' };
  return saveCustomEvents(list, { ...opts, reason: `restore:${key}`, force: true });
}

/**
 * EXPORT — the durability half.
 *
 * The loss on 2026-08-06 was survivable only because a copy happened to exist
 * on another origin. This makes that a feature rather than an accident: the
 * host can take her events with her, to another browser, another machine, or a
 * file. Versioned, so an importer can refuse a shape it does not understand.
 */
export function exportCustomEvents(now = Date.now()) {
  const events = readCustomEvents();
  return {
    kind: 'ngw-event-export',
    version: 1,
    exportedAt: new Date(now).toISOString(),
    count: events.length,
    events,
    // The destructive-action log rides along (gate row s7-recovery2, owner
    // ruling 2026-11-02): a host who sends support her export sends the record
    // of every whole-store write and every refused one with it. Ids, counts,
    // reasons and backup keys only — never event content. Import ignores it.
    writeLog: readWriteLog(),
  };
}

/**
 * IMPORT — merges, never replaces.
 *
 * By id: an incoming event with an id already present updates it only when
 * `overwriteExisting` is set; otherwise the copy already here wins. The default
 * is the conservative one, because the common case is a host restoring a backup
 * onto a browser that already has some work in it, and silently overwriting
 * that work would be the same class of defect this module exists to stop.
 */
export function importCustomEvents(payload, opts = {}) {
  const p = payload && typeof payload === 'object' ? payload : {};
  if (p.kind !== 'ngw-event-export') {
    return { ok: false, added: 0, updated: 0, skipped: 0, reason: 'not-an-export' };
  }
  if (Number(p.version) !== 1) {
    return { ok: false, added: 0, updated: 0, skipped: 0, reason: 'unsupported-version' };
  }
  const incoming = Array.isArray(p.events) ? p.events.filter((e) => e && e.id) : [];
  if (!incoming.length) return { ok: false, added: 0, updated: 0, skipped: 0, reason: 'no-events' };

  const current = readCustomEvents();
  const byId = new Map(current.map((e) => [String(e.id), e]));
  let added = 0; let updated = 0; let skipped = 0;
  for (const ev of incoming) {
    const id = String(ev.id);
    if (!byId.has(id)) { byId.set(id, ev); added += 1; continue; }
    if (opts.overwriteExisting) { byId.set(id, ev); updated += 1; } else { skipped += 1; }
  }
  const res = saveCustomEvents([...byId.values()], { ...opts, reason: 'import', force: true });
  if (!res.ok) return { ok: false, added: 0, updated: 0, skipped: 0, reason: res.reason };
  return { ok: true, added, updated, skipped };
}

/** The destructive-action log, newest last. Read-only; for support and audits. */
export function readWriteLog() {
  const ls = store();
  if (!ls) return [];
  const log = readJSON(ls, LS_WRITE_LOG, []);
  return Array.isArray(log) ? log : [];
}
