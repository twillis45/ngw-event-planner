// QUOTA FIX (12/14/2026). On the owner's device 21 backup snapshots held 4,217 KB
// of ~5,115 KB: 10 indexed, 11 orphans that nothing ever shed. A full store then
// failed every write. Two guards: orphans are reconciled into the MAX_BACKUPS
// index (oldest dropped first), and a quota failure sheds the oldest backups and
// retries before it reports the write as failed.
import { installQuotaStorage } from '../../testUtils/quotaStorage';
import {
  LS_CUSTOMS, LS_BACKUP_INDEX, BACKUP_PREFIX, MAX_BACKUPS,
  saveCustomEvents, listBackups, readCustomEvents,
} from '../customEventStore';

const ev = (id, pad = 0) => ({ id, name: 'Plan ' + id, notes: 'x'.repeat(pad) });
const backupKeys = (stub) => {
  const out = [];
  for (let i = 0; i < stub.length; i += 1) { const k = stub.key(i); if (k.startsWith(BACKUP_PREFIX)) out.push(k); }
  return out.sort();
};
const seedBackups = (stub, stamps, { indexed }, pad = 0) => {
  stamps.forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, JSON.stringify([ev('old-' + t, pad)])));
  stub.setItem(LS_BACKUP_INDEX, JSON.stringify(indexed.map((t) => `${BACKUP_PREFIX}${t}`)));
};

test('(b) orphan backups outside the index are reconciled: 21 snapshots end at MAX_BACKUPS, oldest dropped first', () => {
  const { stub } = installQuotaStorage(10_000_000);
  const stamps = Array.from({ length: 21 }, (_, i) => 1000 + i * 100_000);
  seedBackups(stub, stamps, { indexed: stamps.slice(11) });           // copies 100 s apart (closer ones are thinned when over the cap); 10 indexed (newest), 11 orphans (oldest)
  stub.setItem(LS_CUSTOMS, JSON.stringify([ev('live-1')]));

  const res = saveCustomEvents([ev('live-1'), ev('live-2')], { reason: 'add', now: 5_000_000 });

  expect(res.ok).toBe(true);
  expect(backupKeys(stub).length).toBeLessThanOrEqual(MAX_BACKUPS);
  expect(backupKeys(stub).length).toBe(MAX_BACKUPS);
  expect(listBackups()[0]).toBe(`${BACKUP_PREFIX}5000000`);              // newest kept
  expect(stub.getItem(`${BACKUP_PREFIX}1000`)).toBeNull();            // oldest orphan gone
  expect(readCustomEvents().map((e) => e.id)).toEqual(['live-1', 'live-2']);
});

test('(b) an orphan NEWER than the indexed copies is kept ahead of older indexed ones, not deleted blindly', () => {
  const { stub } = installQuotaStorage(10_000_000);
  seedBackups(stub, [1000, 1001, 1002], { indexed: [1000, 1001] });  // 1002 is an orphan and the newest
  stub.setItem(LS_CUSTOMS, JSON.stringify([ev('live-1')]));
  saveCustomEvents([ev('live-1'), ev('live-2')], { reason: 'add', now: 100_000 });
  expect(listBackups()).toEqual([`${BACKUP_PREFIX}100000`, `${BACKUP_PREFIX}1002`, `${BACKUP_PREFIX}1001`, `${BACKUP_PREFIX}1000`]);
});

test('(a) quota failure on the live write sheds the oldest backups, retries, and the write lands', () => {
  const pad = 300;
  const { stub } = installQuotaStorage(3000);
  const stamps = [1000, 1001, 1002, 1003, 1004, 1005];
  seedBackups(stub, stamps, { indexed: stamps }, pad);                // ~6 x 380 = 2.3 KB of backups
  const live = [ev('live-1', pad)];
  stub.setItem(LS_CUSTOMS, JSON.stringify(live));
  const next = [ev('live-1', pad), ev('live-2', pad)];

  const res = saveCustomEvents(next, { reason: 'add', now: 5000 });

  expect(res.ok).toBe(true);
  expect(readCustomEvents().map((e) => e.id)).toEqual(['live-1', 'live-2']);
  expect(stub.getItem(`${BACKUP_PREFIX}1000`)).toBeNull();            // oldest shed first
  expect(stub.getItem(`${BACKUP_PREFIX}1005`)).not.toBeNull();        // newest backup kept (the new snapshot itself did not fit, which must not block the write)
});

test('(a) when shedding cannot make room the failure is reported, live data and the newest backup are untouched', () => {
  const pad = 300;
  const { stub } = installQuotaStorage(1500);
  seedBackups(stub, [1000, 1001], { indexed: [1000, 1001] }, pad);
  const live = [ev('live-1', pad)];
  stub.setItem(LS_CUSTOMS, JSON.stringify(live));
  const huge = [ev('live-1', pad), ev('live-2', 5000)];

  const res = saveCustomEvents(huge, { reason: 'add', now: 5000 });

  expect(res.ok).toBe(false);
  expect(res.reason).toBe('write-failed');
  expect(readCustomEvents()).toEqual(live);                           // live data never deleted
  expect(listBackups().length).toBeGreaterThanOrEqual(1);             // newest backup survives
});

test('control: a normal-size write sheds nothing and keeps every backup', () => {
  const { stub } = installQuotaStorage(10_000_000);
  const stamps = [1000, 1001, 1002];
  seedBackups(stub, stamps, { indexed: stamps });
  stub.setItem(LS_CUSTOMS, JSON.stringify([ev('live-1')]));
  const res = saveCustomEvents([ev('live-1'), ev('live-2')], { reason: 'add', now: 100_000 });
  expect(res.ok).toBe(true);
  expect(listBackups().length).toBe(4);
  expect(stub.getItem(`${BACKUP_PREFIX}1000`)).not.toBeNull();
});
