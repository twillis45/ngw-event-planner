// ─── A PLAN IN THIS ACCOUNT IS NEVER ANOTHER ACCOUNT'S (owner's iPad, 12/4/2026) ─
// Signed in, the owner's Send said "Your latest changes didn't save" and the
// plan read as held for another account. A plan remembers the account it was
// loaded from, and the FIRST account won: if any other account loaded it on
// this device first (a co-host signed in on the same iPad), the owner's own
// plan stayed tagged to that account even after the owner's account loaded
// it, so every edit was held "for its own account" and every send stopped.
// A load from the account is proof the plan is there: it now sets the tag.
// A save never re-labels a plan (aPlanFromAnotherAccountStaysThere, unchanged).
const MAIN = '11111111-1111-4111-8111-111111111111';
const TEST3 = '33333333-3333-4333-8333-333333333333';
const T1 = '2026-12-02T22:00:00.000000+00:00';
let mockTick = 0;
const mockStamp = () => `2026-12-03T06:${String(++mockTick).padStart(2, '0')}:00.000000+00:00`;

const mockCloud = { rows: {}, studio: null, email: null, writes: [], cohost: {} };

jest.mock('../../supabaseClient', () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u', email: mockCloud.email } } } }) },
    from: () => {
      // Row-level security: only the signed-in account's own studio is visible.
      const visible = (id, studio) => { const r = mockCloud.rows[id]; return r && r.studio_id === mockCloud.studio && (!studio || r.studio_id === studio) ? r : null; };
      return {
        update: (payload) => {
          const f = {};
          const ch = {
            eq: (k, v) => { f[k] = v; return ch; },
            lte: (k, v) => { f.lte = v; return ch; },
            select: () => {
              mockCloud.writes.push({ kind: 'update', id: f.id, studio: f.studio_id });
              const r = visible(f.id, f.studio_id);
              if (!r || (f.lte && r.updated_at > f.lte)) return Promise.resolve({ data: [], error: null });
              r.updated_at = mockStamp(); r.data = payload.data;
              return Promise.resolve({ data: [{ id: f.id, updated_at: r.updated_at }], error: null });
            },
          };
          return ch;
        },
        upsert: (row) => {
          mockCloud.writes.push({ kind: 'upsert', id: row.id, studio: row.studio_id });
          const existing = mockCloud.rows[row.id];
          const res = existing && existing.studio_id !== row.studio_id
            ? { data: null, error: { message: 'new row violates row-level security policy' } }
            : (mockCloud.rows[row.id] = { studio_id: row.studio_id, data: row.data, updated_at: mockStamp() }, { data: [{ updated_at: mockCloud.rows[row.id].updated_at }], error: null });
          const p = Promise.resolve(res); p.select = () => p; return p;
        },
        select: () => {
          const f = {};
          const q = {
            eq: (k, v) => { f[k] = v; return q; },
            // Co-hosted plans: rows in another studio this account co-hosts.
            neq: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: null }), then: (res) => res({ data: Object.entries(mockCloud.rows).filter(([id, r]) => r.studio_id !== mockCloud.studio && (mockCloud.cohost[mockCloud.studio] || []).includes(id)).map(([id, r]) => ({ id, data: r.data, updated_at: r.updated_at, studio_id: r.studio_id })), error: null }) }),
            maybeSingle: () => { const r = visible(f.id, f.studio_id); return Promise.resolve({ data: r ? { id: f.id, updated_at: r.updated_at, data: r.data } : null, error: null }); },
            order: () => Promise.resolve({ data: Object.entries(mockCloud.rows).filter(([, r]) => r.studio_id === f.studio_id && r.studio_id === mockCloud.studio).map(([id, r]) => ({ id, data: r.data, updated_at: r.updated_at })), error: null }),
          };
          return q;
        },
        delete: () => ({ eq: () => ({ eq: () => Promise.resolve({ error: null }) }) }),
      };
    },
  },
}));
jest.mock('../studio', () => ({
  currentStudioId: async () => mockCloud.studio,
  isCloudStudioId: (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s),
}));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const events = require('../events');
const { saveEvent, loadEvents, accountOfPlan, getPendingEventIds } = events;
const syncState = require('../syncState');
const { readyToSend } = require('../../sendGate');

const PLAN = { id: 'cust-game', name: 'Game night at ours', rsvpCode: 'game-code-0000000001', guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }] };
const signIn = (studio, email) => { mockCloud.studio = studio; mockCloud.email = email; };

beforeEach(() => {
  localStorage.clear();
  mockTick = 0;
  mockCloud.rows = { 'cust-game': { studio_id: MAIN, data: { ...PLAN }, updated_at: T1 } };
  mockCloud.writes = [];
  mockCloud.cohost = { [TEST3]: ['cust-game'] };
});

test('a co-host loads the plan on this device first; the owner then loads it: it is the owner\'s account\'s', async () => {
  signIn(TEST3, 'cohost@example.com');
  await loadEvents();
  signIn(MAIN, 'owner@example.com');
  await loadEvents();
  expect(accountOfPlan('cust-game')).toEqual({ studio: MAIN, email: 'owner@example.com' });
});

test('then the owner\'s edit is written to the account, not held, and the send goes', async () => {
  signIn(TEST3, 'cohost@example.com');
  await loadEvents();
  signIn(MAIN, 'owner@example.com');
  const mine = (await loadEvents()).find((e) => e.id === 'cust-game');
  const r = await saveEvent({ ...mine, name: 'Game night, 7pm' });
  syncState.recordSaveResult({ id: 'cust-game' }, r);
  expect(r.ok).toBe(true);
  expect(getPendingEventIds()).not.toContain('cust-game');
  expect(mockCloud.rows['cust-game'].data.name).toBe('Game night, 7pm');
  expect(syncState.getEventSyncStatus({ id: 'cust-game' })).not.toBe(syncState.SYNC_STATUS.NOT_IN_ACCOUNT);
  expect(await readyToSend({ id: 'cust-game' }, { signedIn: true, sleep: async () => {} })).toEqual({ ok: true });
});

test('a plan already marked "another account\'s" is cleared once its account loads it', async () => {
  signIn(TEST3, 'cohost@example.com');
  await loadEvents();
  syncState.recordSaveResult({ id: 'cust-game' }, { ok: false, queued: true, reason: 'not-in-account' });
  expect(syncState.getEventSyncStatus({ id: 'cust-game' })).toBe(syncState.SYNC_STATUS.NOT_IN_ACCOUNT);
  signIn(MAIN, 'owner@example.com');
  await loadEvents();
  expect(syncState.getEventSyncStatus({ id: 'cust-game' })).not.toBe(syncState.SYNC_STATUS.NOT_IN_ACCOUNT);
});

test('unchanged: an account that cannot load the plan never takes it', async () => {
  signIn(MAIN, 'owner@example.com');
  await loadEvents();
  mockCloud.cohost = {};
  signIn(TEST3, 'other@example.com');
  await loadEvents();
  expect(accountOfPlan('cust-game')).toEqual({ studio: MAIN, email: 'owner@example.com' });
});
