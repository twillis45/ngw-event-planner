// ─── A PLAN FROM ANOTHER ACCOUNT STAYS THERE (owner's iPad, 12/3/2026) ────────
//
// The Watch Party was made while the iPad was signed in to the owner's MAIN
// account. Signed in as test3, the same iPad still listed it ("Yours · On this
// device"), and every save of it was a conditional write against test3's
// studio: zero rows, a probe that found nothing, "changed somewhere else", and
// then "The other copy is no longer in your account" — a dead end, because the
// plan was never in that account. Back in MAIN, "Retry now" flushed the whole
// queue, met test3's queued plan, and said "couldn't reach your account" under
// a plan that was synced.
//
// Each plan now remembers the account it was saved to. A plan from another
// account is "not in this account", never a conflict; its edits stay on this
// device and wait, tagged with their account, until that account signs in
// again; nothing of it is ever written into the account signed in now. Retry
// is per plan. "Save a copy" makes a new plan in the account signed in now;
// "Remove from this device" touches no account.
const MAIN = '11111111-1111-4111-8111-111111111111';
const TEST3 = '33333333-3333-4333-8333-333333333333';
const T1 = '2026-12-02T22:00:00.000000+00:00';
let mockTick = 0;
const mockStamp = () => `2026-12-03T06:${String(++mockTick).padStart(2, '0')}:00.000000+00:00`;

const mockCloud = { rows: {}, studio: null, email: null, writes: [] };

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
            neq: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: null }), then: (res) => res({ data: [], error: null }) }),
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
const { saveEvent, loadEvents, flushPendingEvents, getPendingEventIds, accountOfPlan, copyToAccount, removeFromDevice } = events;
const syncState = require('../syncState');

const WATCH = { id: 'cust-watch', name: 'Ryan’s Commanders Watch Party', rsvpCode: 'watch-code-000000001',
  guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com', rsvp: 'Yes', invitedAt: '2026-12-02T23:00:00Z', invitedVia: 'email' }],
  invitesSentAt: '2026-12-02T23:00:00Z', invitesSentVia: 'email' };
const signIn = (studio, email) => { mockCloud.studio = studio; mockCloud.email = email; };

beforeEach(() => {
  localStorage.clear();
  mockTick = 0;
  mockCloud.rows = { 'cust-watch': { studio_id: MAIN, data: { ...WATCH }, updated_at: T1 } };
  mockCloud.writes = [];
  signIn(MAIN, 'main@example.com');
});

const loadedInMain = async () => {
  const list = await loadEvents();
  return list.find((e) => e.id === 'cust-watch');
};

test('a plan remembers the account it was loaded from, and a different account never overwrites that', async () => {
  await loadedInMain();
  expect(accountOfPlan('cust-watch')).toEqual({ studio: MAIN, email: 'main@example.com' });
  signIn(TEST3, 'test3@example.com');
  await loadEvents();
  expect(accountOfPlan('cust-watch')).toEqual({ studio: MAIN, email: 'main@example.com' });
});

test('saved while another account is signed in: not in this account, nothing written there, the edit kept and held', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  mockCloud.writes = [];
  const r = await saveEvent({ ...mine, name: 'Watch Party, 1pm' });
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('not-in-account');
  expect(r.account).toEqual({ studio: MAIN, email: 'main@example.com' });
  expect(mockCloud.writes.filter((w) => w.studio === TEST3)).toEqual([]);
  expect(mockCloud.writes).toEqual([]);
  expect(getPendingEventIds()).toContain('cust-watch');
  expect(mockCloud.rows['cust-watch'].data.name).toBe(WATCH.name);
});

test('a plan with no account on record, refused by the account signed in now: not in this account, not a conflict', async () => {
  // A copy from before plans remembered their account: stamped, no record.
  signIn(TEST3, 'test3@example.com');
  const r = await saveEvent({ ...WATCH, _cloudUpdatedAt: T1, name: 'Watch Party, 1pm' });
  expect(r.reason).toBe('not-in-account');
  expect(mockCloud.writes.filter((w) => w.kind === 'upsert')).toEqual([]);
});

test('a flush under another account holds that plan\'s write: not tried, not failed, still queued', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  await saveEvent({ ...mine, name: 'Watch Party, 1pm' });
  mockCloud.writes = [];
  const out = await flushPendingEvents();
  expect(mockCloud.writes).toEqual([]);
  expect(out.failedOps).toEqual([]);
  expect(getPendingEventIds()).toContain('cust-watch');
});

test('back in its own account, the held edit lands on the version it was made on', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  await saveEvent({ ...mine, name: 'Watch Party, 1pm' });
  signIn(MAIN, 'main@example.com');
  const out = await flushPendingEvents();
  expect(out.flushedIds).toContain('cust-watch');
  expect(mockCloud.rows['cust-watch'].data.name).toBe('Watch Party, 1pm');
  expect(getPendingEventIds()).not.toContain('cust-watch');
});

test('an old queued first save with no version, for a plan another account holds, is held, never upserted', async () => {
  await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'cust-watch', data: { ...WATCH, name: 'Old snapshot' } }]));
  mockCloud.writes = [];
  await flushPendingEvents();
  expect(mockCloud.writes).toEqual([]);
  expect(getPendingEventIds()).toContain('cust-watch');
});

test('Retry for one plan tries and reports only that plan', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  mockCloud.rows['cust-santafe'] = { studio_id: TEST3, data: { id: 'cust-santafe', name: 'Mom’s 80th Birthday' }, updated_at: T1 };
  await loadEvents();
  // test3's plan has an unsent write…
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'cust-santafe', data: { id: 'cust-santafe', name: 'Mom’s 80th' }, base: T1, account: TEST3 }]));
  // …and MAIN signs in and retries the Watch Party.
  signIn(MAIN, 'main@example.com');
  await saveEvent({ ...mine, name: 'Watch Party' });
  mockCloud.writes = [];
  const out = await syncState.flushPendingEvents(undefined, { onlyId: 'cust-watch' });
  expect(mockCloud.writes.every((w) => w.id === 'cust-watch')).toBe(true);
  expect(out.failedOps.filter((o) => o.id !== 'cust-watch')).toEqual([]);
  expect(getPendingEventIds()).toContain('cust-santafe');
});

test('Retry shows only for a plan with its own unsent write, never for a synced one', async () => {
  const mine = await loadedInMain();
  syncState.markEventSynced('cust-watch');
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'cust-santafe', data: { id: 'cust-santafe' }, base: T1, account: TEST3 }]));
  expect(syncState.retryShownFor(mine)).toBe(false);
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'cust-watch', data: mine, base: T1, account: MAIN }]));
  syncState.markEventSyncAttemptFailed('cust-watch', 'Failed to fetch');
  expect(syncState.retryShownFor(mine)).toBe(true);
});

test('Save a copy to this account: a new plan here, without the original\'s replies or invite records', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  mockCloud.writes = [];
  const r = await copyToAccount({ ...mine, passPurchased: true, passPurchasedAt: '2026-12-01T12:00:00Z' });
  expect(r.ok).toBe(true);
  const copy = r.event;
  expect(copy.id).not.toBe('cust-watch');
  // Owner, 12/3/2026: the copy says it is one, and a pass bought in the other
  // account stays with the original.
  expect(copy.name).toBe(WATCH.name + ' (copy)');
  expect(copy.passPurchased).toBeUndefined();
  expect(copy.passPurchasedAt).toBeUndefined();
  expect(copy.guests[0]).toEqual({ id: 'g1', name: 'Ryan', email: 'ryan@example.com' });
  expect(copy.rsvpCode).toBeUndefined();
  expect(copy.invitesSentAt).toBeUndefined();
  expect(mockCloud.rows[copy.id].studio_id).toBe(TEST3);
  // The original is untouched, in its own account.
  expect(mockCloud.rows['cust-watch'].data).toEqual(WATCH);
  expect(accountOfPlan(copy.id)).toEqual({ studio: TEST3, email: 'test3@example.com' });
});

test('Remove from this device: the copy and everything this device kept about it, and no account is touched', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  await saveEvent({ ...mine, name: 'Watch Party, 1pm' });
  mockCloud.writes = [];
  removeFromDevice('cust-watch');
  expect(JSON.parse(localStorage.getItem('ngw-events') || '[]').some((e) => e.id === 'cust-watch')).toBe(false);
  expect(getPendingEventIds()).not.toContain('cust-watch');
  expect(accountOfPlan('cust-watch')).toBeNull();
  // The account's email stays on this device only, and leaves with the copy.
  expect(localStorage.getItem('ngw-cache-owner') || '').not.toContain('main@example.com');
  expect(mockCloud.writes).toEqual([]);
  expect(mockCloud.rows['cust-watch'].data).toEqual(WATCH);
});

test('the account email is never sent anywhere: analytics never reads the owner record', () => {
  const fs = require('fs');
  const path = require('path');
  for (const f of ['../../analytics.js', '../../analyticsReader.js']) {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
    expect(src).not.toMatch(/ngw-cache-owner|accountOfPlan/);
  }
});

test('the status says not in this account, not a conflict, and clears once its account has it', async () => {
  const mine = await loadedInMain();
  signIn(TEST3, 'test3@example.com');
  const r = await saveEvent({ ...mine, name: 'Watch Party, 1pm' });
  syncState.recordSaveResult(mine, r);
  expect(syncState.getEventSyncStatus(mine)).toBe(syncState.SYNC_STATUS.NOT_IN_ACCOUNT);
  signIn(MAIN, 'main@example.com');
  await syncState.flushPendingEvents();
  expect(syncState.getEventSyncStatus(mine)).toBe(syncState.SYNC_STATUS.SYNCED);
});
