// QUOTA FIX (12/14/2026). events.writeLocal swallowed a quota error, so
// saveEvent answered as if the plan was kept while the device copy was gone.
// Now it sheds the oldest backups (orphans included) and retries, and when that
// still fails saveEvent says so: reason 'local-write-failed'.
import { installQuotaStorage } from '../../../testUtils/quotaStorage';

jest.mock('../../supabaseClient', () => ({ isSupabaseConfigured: () => false, supabase: null }));
jest.mock('../studio', () => ({ currentStudioId: async () => null, isCloudStudioId: () => false }));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const events = require('../events');
const { BACKUP_PREFIX, LS_BACKUP_INDEX } = require('../../customEventStore');

const plan = (id, pad = 0) => ({ id, name: 'Plan ' + id, date: '2026-12-20', notes: 'x'.repeat(pad) });
const stored = () => JSON.parse(localStorage.getItem('ngw-events') || '[]');

test('(a) a quota failure no longer drops the plan: oldest backups are shed and the write lands', async () => {
  const { stub } = installQuotaStorage(2500);
  [1000, 1001, 1002, 1003, 1004].forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, 'b'.repeat(400)));
  stub.setItem(LS_BACKUP_INDEX, JSON.stringify([1000, 1001, 1002].map((t) => `${BACKUP_PREFIX}${t}`)));   // 1003, 1004 orphans

  await events.saveEvent(plan('p-1', 600));

  expect(stored().map((e) => e.id)).toEqual(['p-1']);
  expect(stub.getItem(`${BACKUP_PREFIX}1000`)).toBeNull();          // oldest shed first
  expect(stub.getItem(`${BACKUP_PREFIX}1004`)).not.toBeNull();      // newest backup kept
});

test('(a) when nothing more can be shed, saveEvent reports the failed local save instead of looking saved', async () => {
  installQuotaStorage(300);
  const r = await events.saveEvent(plan('p-2', 1000));
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('local-write-failed');
});

test('control: a normal-size write is unchanged and sheds no backup', async () => {
  const { stub } = installQuotaStorage(10_000_000);
  [1000, 1001, 1002].forEach((t) => stub.setItem(`${BACKUP_PREFIX}${t}`, 'b'.repeat(400)));
  stub.setItem(LS_BACKUP_INDEX, JSON.stringify([1000, 1001, 1002].map((t) => `${BACKUP_PREFIX}${t}`)));
  const r = await events.saveEvent(plan('p-3'));
  expect(stored().map((e) => e.id)).toEqual(['p-3']);
  expect(r).toEqual({ ok: false, queued: false, reason: 'not-configured' });
  [1000, 1001, 1002].forEach((t) => expect(stub.getItem(`${BACKUP_PREFIX}${t}`)).not.toBeNull());
});
