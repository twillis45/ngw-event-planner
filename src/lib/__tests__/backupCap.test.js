// BACKUP CAP (12/14/2026). On the owner's signed-in browser, hostv2 localStorage
// held ~9.9 MB, 79% of it 20 `ngw-hostv2-backup-<ms>` copies of ~401 KB each, with
// bursts of four copies in ~110 ms (each save snapshots the store). Backups exist
// to undo data loss, so the cap must not cost the newest copy, and a change that
// destroys data must still get its own copy at once.
import { installQuotaStorage } from '../../testUtils/quotaStorage';
import * as S from '../customEventStore';

const { LS_CUSTOMS, LS_BACKUP_INDEX, BACKUP_PREFIX, saveCustomEvents } = S;
const BIG = 400_000;                                     // ~401 KB state, as measured
const ev = (id, pad = 0) => ({ id, name: 'Plan ' + id, notes: 'x'.repeat(pad) });
const state = (n, pad = BIG) => [ev('a', pad), ...Array.from({ length: n }, (_, i) => ev('b' + i))];
const keysOf = (stub) => {
  const out = [];
  for (let i = 0; i < stub.length; i += 1) { const k = stub.key(i); if (k.startsWith(BACKUP_PREFIX)) out.push(k); }
  return out.sort((x, y) => Number(x.slice(BACKUP_PREFIX.length)) - Number(y.slice(BACKUP_PREFIX.length)));
};
const stampOf = (k) => Number(k.slice(BACKUP_PREFIX.length));
const bytesOf = (stub) => keysOf(stub).reduce((n, k) => n + stub.getItem(k).length, 0);
const MIN_GAP = 60_000;
const T0 = 1_797_152_000_000;

test('a burst of saves of a 400 KB state leaves at most 5 backups, ~1.5 MB, and none closer than 60 s', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0)));
  for (let i = 1; i <= 12; i += 1) saveCustomEvents(state(i), { reason: 'burst', now: T0 + i * 30 });   // 12 saves in 360 ms
  const keys = keysOf(stub);
  expect(keys.length).toBeLessThanOrEqual(5);
  expect(bytesOf(stub)).toBeLessThanOrEqual(1_500_000);
  for (let i = 1; i < keys.length; i += 1) expect(stampOf(keys[i]) - stampOf(keys[i - 1])).toBeGreaterThanOrEqual(MIN_GAP);
  expect(keys.length).toBeGreaterThanOrEqual(1);          // the burst still left an undo copy
});

test('sustained saves a minute apart stay under the count and byte caps, and the newest copy is always kept', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0)));
  let lastKey = null;
  for (let i = 1; i <= 20; i += 1) {
    const r = saveCustomEvents(state(i), { reason: 'steady', now: T0 + i * (MIN_GAP + 1) });
    lastKey = r.backupKey;
    expect(keysOf(stub)).toContain(lastKey);              // never prunes the copy just taken
    expect(keysOf(stub).length).toBeLessThanOrEqual(5);
    expect(bytesOf(stub)).toBeLessThanOrEqual(1_500_000);
  }
  expect(lastKey).toBe(`${BACKUP_PREFIX}${T0 + 20 * (MIN_GAP + 1)}`);
});

test('a single copy bigger than the byte cap is still kept: the newest copy is never pruned', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0, 2_000_000)));
  const a = saveCustomEvents(state(1, 2_000_000), { reason: 'a', now: T0 });
  const b = saveCustomEvents(state(2, 2_000_000), { reason: 'b', now: T0 + MIN_GAP + 1 });
  expect(keysOf(stub)).toEqual([b.backupKey]);                      // the older oversize copy goes, the newest stays
  expect(a.backupKey).not.toBe(b.backupKey);
  expect(S.pruneBackupExcess().removed).toBe(0);                    // migration keeps it too
  expect(keysOf(stub)).toEqual([b.backupKey]);
});

test('exception: a write that shrinks the state by more than 10% still takes a copy inside the 60 s gap', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0)));
  saveCustomEvents(state(1), { reason: 'a', now: T0 });
  const r = saveCustomEvents([ev('a', Math.floor(BIG * 0.8))], { reason: 'shrink', now: T0 + 50, allowRemovingUserEvents: true });
  expect(r.ok).toBe(true);
  expect(r.backupKey).toBe(`${BACKUP_PREFIX}${T0 + 50}`);
  expect(JSON.parse(stub.getItem(r.backupKey)).length).toBe(2);   // the copy holds the state before the shrink
});

test('exception: a write that deletes an event takes a copy inside the 60 s gap', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(3, 10)));
  saveCustomEvents(state(4, 10), { reason: 'a', now: T0 });
  const r = saveCustomEvents(state(3, 10).slice(0, 3), { reason: 'delete', now: T0 + 50, allowRemovingUserEvents: true });
  expect(r.backupKey).toBe(`${BACKUP_PREFIX}${T0 + 50}`);
});

test('control: a small change inside the gap reuses the newest copy and stays ok', () => {
  const { stub } = installQuotaStorage(50_000_000);
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0)));
  const first = saveCustomEvents(state(1), { reason: 'a', now: T0 });
  const second = saveCustomEvents(state(2), { reason: 'b', now: T0 + 40 });
  expect(second.ok).toBe(true);
  expect(second.backupKey).toBe(first.backupKey);
  expect(keysOf(stub).length).toBe(1);
});

test('orphans: backup keys missing from the index are pruned with the rest (20 on disk, 10 indexed)', () => {
  const { stub } = installQuotaStorage(50_000_000);
  const stamps = Array.from({ length: 20 }, (_, i) => T0 + i * 100_000);
  stamps.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([ev('old', 1000)])));
  stub.setItem(LS_BACKUP_INDEX, JSON.stringify(stamps.slice(10).map((t) => `${BACKUP_PREFIX}${t}`)));
  stub.setItem(LS_CUSTOMS, JSON.stringify(state(0, 1000)));
  saveCustomEvents(state(1, 1000), { reason: 'add', now: T0 + 30 * 100_000 });
  expect(keysOf(stub).length).toBeLessThanOrEqual(5);
  expect(keysOf(stub)).toContain(`${BACKUP_PREFIX}${T0 + 30 * 100_000}`);
});

test('a refused write takes no copy and prunes nothing, even over the cap', () => {
  const { stub } = installQuotaStorage(50_000_000);
  const stamps = Array.from({ length: 5 }, (_, i) => T0 + i * 100_000);
  stamps.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([ev('old', 100)])));
  stub.setItem(LS_BACKUP_INDEX, JSON.stringify(stamps.map((t) => `${BACKUP_PREFIX}${t}`)));
  stub.setItem(LS_CUSTOMS, JSON.stringify([ev('user-1')]));
  const r = saveCustomEvents([ev('other')], { reason: 'replace', now: T0 + 9_000_000 });   // would drop user-1, not allowed
  expect(r.reason).toBe('would-drop-user-events');
  expect(keysOf(stub).length).toBe(5);
});

describe('one-time migration: prune the excess already on a device', () => {
  const seed20 = (stub) => {
    const stamps = Array.from({ length: 20 }, (_, i) => T0 + i * 1000);     // 1 s apart, like the owner's bursts
    stamps.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify(state(0))));
    stub.setItem(LS_BACKUP_INDEX, JSON.stringify(stamps.slice(10).map((t) => `${BACKUP_PREFIX}${t}`)));
    stub.setItem(LS_CUSTOMS, JSON.stringify([ev('mine', 50)]));
    stub.setItem('ngw-events', 'EVENTS-CACHE');
    stub.setItem('ngw-cache-base', 'CACHE-BASE');
    stub.setItem('ngw-hostv2-custom-events-patch', 'PATCH');
    stub.setItem('ngw-hostv2-backups-notes', 'NOT-A-BACKUP');
    stub.setItem(`${BACKUP_PREFIX}notanumber`, 'ODD-NAME');
    return stamps;
  };

  test('20 seeded backups are cut to the cap, newest kept, nothing else touched', () => {
    const { stub } = installQuotaStorage(50_000_000);
    const stamps = seed20(stub);
    const res = S.pruneBackupExcess();
    const keys = keysOf(stub).filter((k) => /^\d+$/.test(k.slice(BACKUP_PREFIX.length)));
    expect(keys.length).toBeLessThanOrEqual(5);
    expect(bytesOf(stub)).toBeLessThanOrEqual(1_500_000 + 'ODD-NAME'.length);
    expect(keys[keys.length - 1]).toBe(`${BACKUP_PREFIX}${stamps[19]}`);          // newest kept
    expect(res.removed).toBe(20 - keys.length);
    ['ngw-events', 'ngw-cache-base', 'ngw-hostv2-custom-events-patch', 'ngw-hostv2-backups-notes', LS_CUSTOMS, `${BACKUP_PREFIX}notanumber`]
      .forEach((k) => expect(stub.getItem(k)).not.toBeNull());
    expect(JSON.parse(stub.getItem(LS_BACKUP_INDEX)).every((k) => stub.getItem(k) !== null)).toBe(true);   // index lists only survivors
  });

  test('it runs once: a second call does nothing, even with new excess', () => {
    const { stub } = installQuotaStorage(50_000_000);
    seed20(stub);
    S.pruneBackupExcess();
    const stamp = T0 + 99_000_000;
    stub.setItem(`${BACKUP_PREFIX}${stamp}`, JSON.stringify(state(0)));
    stub.setItem(`${BACKUP_PREFIX}${stamp + 1}`, JSON.stringify(state(0)));
    stub.setItem(`${BACKUP_PREFIX}${stamp + 2}`, JSON.stringify(state(0)));
    const before = keysOf(stub).length;
    const again = S.pruneBackupExcess();
    expect(again.removed).toBe(0);
    expect(keysOf(stub).length).toBe(before);
  });
});

// ─── REVIEW ATTACKS B and C (12/14/2026): the two undo paths always take their own copy ─────────────
describe('review: import and restore inside the 60 s gap', () => {
  const anyBackupHas = (stub, needle) => keysOf(stub).some((k) => (stub.getItem(k) || '').includes(needle));
  const e = (id, extra = {}) => ({ id, name: 'Plan ' + id, ...extra });

  test('B. import with Replace-matching within 60 s of a save: the pre-import state is recoverable', () => {
    const { stub } = installQuotaStorage(50e6);
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('a', { name: 'Original' })]));
    saveCustomEvents([e('a', { name: 'HostWork-1' })], { now: T0, reason: 'edit' });
    const r = S.importCustomEvents({ kind: 'ngw-event-export', version: 1, events: [e('a', { name: 'Imported' })] }, { overwriteExisting: true, now: T0 + 10_000 });
    expect(r.ok).toBe(true);
    expect(anyBackupHas(stub, 'HostWork-1')).toBe(true);
  });

  test('C. restore (same events, other content) then edit: the pre-restore state is recoverable', () => {
    const { stub } = installQuotaStorage(50e6);
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('a', { name: 'OldOldOld' })]));
    const a = saveCustomEvents([e('a', { name: 'MidMidMid' })], { now: T0, reason: 'edit' });
    saveCustomEvents([e('a', { name: 'LatestWrk' })], { now: T0 + 70_000, reason: 'edit' });
    const r = S.restoreBackup(a.backupKey, { allowRemovingUserEvents: true, now: T0 + 80_000 });
    expect(r.ok).toBe(true);
    saveCustomEvents([e('a', { name: 'AfterRestr' })], { now: T0 + 90_000, reason: 'edit' });
    expect(anyBackupHas(stub, 'LatestWrk')).toBe(true);
  });
});

// ─── REVIEW ATTACKS E and E2 (12/14/2026): deleting part of an event is destructive ────────────────
describe('review: deleting rows inside one event inside the 60 s gap', () => {
  const anyBackupHas = (stub, needle) => keysOf(stub).some((k) => (stub.getItem(k) || '').includes(needle));
  const e = (id, extra = {}) => ({ id, name: 'Plan ' + id, ...extra });
  const guests = (n) => Array.from({ length: n }, (_, i) => ({ g: 'Guest' + i, pad: 'y'.repeat(20) }));
  const big = (n = 0) => e('big', { notes: 'x'.repeat(400_000), guests: guests(n) });

  test('E. delete 30 guests (under 10% of a big store) 30 s after adding them: the guests are recoverable', () => {
    const { stub } = installQuotaStorage(50e6);
    stub.setItem(LS_CUSTOMS, JSON.stringify([big(0)]));
    saveCustomEvents([big(30)], { now: T0, reason: 'add guests' });
    saveCustomEvents([big(0)], { now: T0 + 30_000, reason: 'delete guests' });
    expect(anyBackupHas(stub, 'Guest29')).toBe(true);
  });

  test('E2. delete 2 of 30 guests on a small store 30 s after adding them: the guests are recoverable', () => {
    const { stub } = installQuotaStorage(50e6);
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('s')]));
    saveCustomEvents([e('s', { guests: guests(30) })], { now: T0, reason: 'add guests' });
    saveCustomEvents([e('s', { guests: guests(28) })], { now: T0 + 30_000, reason: 'delete 2 guests' });
    expect(anyBackupHas(stub, 'Guest29')).toBe(true);
  });

  test('control: a nested row removed, or a shorter text, inside the gap: rows count, text length does not', () => {
    const { stub } = installQuotaStorage(50e6);
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('s', { notes: 'x'.repeat(1000) })]));
    saveCustomEvents([e('s', { notes: 'x'.repeat(1001), menu: { rows: [1, 2, 3] } })], { now: T0, reason: 'a' });
    saveCustomEvents([e('s', { notes: 'x'.repeat(990), menu: { rows: [1, 2, 3] } })], { now: T0 + 1000, reason: 'shorter text' });
    expect(keysOf(stub).length).toBe(1);                              // a shorter string is not a deletion
    saveCustomEvents([e('s', { notes: 'x'.repeat(990), menu: { rows: [1, 2] } })], { now: T0 + 2000, reason: 'row gone' });
    expect(keysOf(stub).length).toBe(2);                              // a nested row is
  });
});

// ─── REVIEW ATTACK L and the migration honesty fix (12/14/2026) ──────────────────────────────────────
describe('review: thinning before the caps, and an honest migration', () => {
  const anyBackupHas = (stub, needle) => keysOf(stub).some((k) => (stub.getItem(k) || '').includes(needle));
  const e = (id, extra = {}) => ({ id, name: 'Plan ' + id, ...extra });
  const pad = 'p'.repeat(400_000);
  const seedHourlyThenBurst = (stub) => {
    const older = Array.from({ length: 8 }, (_, i) => T0 + i * 3_600_000);
    older.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([e('a', { pad }), e('gone', { m: 'EVENT-GONE' })])));
    const burst = Array.from({ length: 12 }, (_, i) => T0 + 100 * 3_600_000 + i * 30);
    burst.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([e('a', { pad })])));
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('a', { pad })]));
    return { older, burst };
  };

  test('L. migration: a same-second burst does not evict the older copy that held a since-deleted event', () => {
    const { stub } = installQuotaStorage(50e6);
    const { burst } = seedHourlyThenBurst(stub);
    S.pruneBackupExcess();
    expect(anyBackupHas(stub, 'EVENT-GONE')).toBe(true);
    expect(keysOf(stub)).toContain(`${BACKUP_PREFIX}${burst[11]}`);   // newest overall kept
    expect(keysOf(stub).length).toBeLessThanOrEqual(5);
    expect(bytesOf(stub)).toBeLessThanOrEqual(1_500_000);
  });

  test('L (live). the same burst on disk, then one save: thinning also runs in the live path', () => {
    const { stub } = installQuotaStorage(50e6);
    seedHourlyThenBurst(stub);
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('a', { pad, v: 0 })]));   // differs from the newest copy, so a new copy is taken
    saveCustomEvents([e('a', { pad, v: 1 })], { now: T0 + 200 * 3_600_000, reason: 'edit' });
    expect(anyBackupHas(stub, 'EVENT-GONE')).toBe(true);
  });

  test('thinning only runs when over the cap: close copies under the cap are kept (delete, shrink and import copies)', () => {
    const { stub } = installQuotaStorage(50e6);
    [T0, T0 + 10, T0 + 20].forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([e('a')])));
    S.pruneBackupExcess();
    expect(keysOf(stub).length).toBe(3);
  });

  test('I. migration when removeItem throws: it does not claim removals that did not happen, and it does not set the done flag', () => {
    const { stub } = installQuotaStorage(50e6);
    for (let i = 0; i < 12; i += 1) stub.setItem(`${BACKUP_PREFIX}${T0 + i * 100_000}`, JSON.stringify([e('e', { i })]));
    stub.setItem(LS_CUSTOMS, JSON.stringify([e('e')]));
    const orig = stub.removeItem; stub.removeItem = () => { throw new Error('boom'); };
    let res; expect(() => { res = S.pruneBackupExcess(); }).not.toThrow();
    stub.removeItem = orig;
    expect(res.removed).toBe(0);
    expect(keysOf(stub).length).toBe(12);
    expect(stub.getItem(S.LS_BACKUP_CAP_DONE)).toBeNull();
    expect(keysOf(stub)).toContain(`${BACKUP_PREFIX}${T0 + 11 * 100_000}`);
    const again = S.pruneBackupExcess();                              // storage works now: it retries and finishes
    expect(again.removed).toBe(12 - keysOf(stub).length);
    expect(keysOf(stub).length).toBeLessThanOrEqual(5);
    expect(stub.getItem(S.LS_BACKUP_CAP_DONE)).not.toBeNull();
  });
});
