// ─── A REFUSED WRITE IS NEVER A STORM (production, 12/3/2026) ────────────────
//
// Supabase's Postgres logs (owner's export, 12/3/2026): 3,475 errors in 24
// hours, every one 42501 "new row violates row-level security policy (USING
// expression) for table events", about 7 a second in a burst that ended at
// 20:59:56 UTC. The database held: nothing crossed accounts. But the app kept
// sending. A plan whose id is another account's, with no account on record on
// this device (a legacy copy, or one uploaded at sign-in), was upserted, refused,
// queued again tagged to the account signed in now, and tried again at every
// flush; and nothing capped how often one plan could be tried.
//
// Now a refusal by row-level security is "not in this account": recorded for
// that account, held, and never sent there again. And every write has a guard:
// after a failure it waits (exponential, capped), and one plan is tried at most
// RETRY_LIMIT times a session.
const MAIN = '11111111-1111-4111-8111-111111111111';
const TEST3 = '33333333-3333-4333-8333-333333333333';
const T1 = '2026-12-02T22:00:00.000000+00:00';
let mockTick = 0;
const mockStamp = () => `2026-12-03T06:${String(++mockTick).padStart(2, '0')}:00.000000+00:00`;

const mockCloud = { rows: {}, studio: null, email: null, writes: [], down: false };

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
              if (mockCloud.down) return Promise.resolve({ data: null, error: { message: 'Failed to fetch' } });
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
          const res = mockCloud.down ? { data: null, error: { message: 'Failed to fetch' } }
            : existing && existing.studio_id !== row.studio_id
            ? { data: null, error: { code: '42501', message: 'new row violates row-level security policy (USING expression) for table "events"' } }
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
const { saveEvent, flushPendingEvents, getPendingEventIds, RETRY_LIMIT, __resetRetryGuard } = events;
const syncState = require('../syncState');

const FOREIGN = 'cust-demo-santafe';
const MOMS = { id: FOREIGN, name: 'Mom’s 80th Birthday', guests: [] };
const OWN = { id: 'cust-own', name: 'Supper at ours', guests: [] };
let now = Date.parse('2026-12-03T20:51:00Z');
beforeEach(() => {
  localStorage.clear();
  mockTick = 0;
  mockCloud.rows = { [FOREIGN]: { studio_id: TEST3, data: { ...MOMS }, updated_at: T1 } };
  mockCloud.writes = [];
  mockCloud.down = false;
  mockCloud.studio = MAIN; mockCloud.email = 'main@example.com';
  now = Date.parse('2026-12-03T20:51:00Z');
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  if (__resetRetryGuard) __resetRetryGuard();
});
afterEach(() => jest.restoreAllMocks());
const sent = (id) => mockCloud.writes.filter((w) => w.id === id).length;

test('a plan refused by row-level security is not in this account, and is never sent here again', async () => {
  // A legacy copy: no account on record on this device.
  const r = await saveEvent({ ...MOMS });
  expect(r.reason).toBe('not-in-account');
  expect(r.queued).toBe(true);
  expect(sent(FOREIGN)).toBe(1);
  expect(syncState.recordSaveResult(MOMS, r)).toBe(syncState.SYNC_STATUS.NOT_IN_ACCOUNT);
  // More edits and every kind of flush: nothing more is sent for it here.
  for (let i = 0; i < 20; i += 1) await saveEvent({ ...MOMS, name: 'Mom’s 80th, take ' + i });
  for (let i = 0; i < 20; i += 1) await flushPendingEvents();
  await flushPendingEvents({ onlyId: FOREIGN });
  expect(sent(FOREIGN)).toBe(1);
  // The edit is kept, waiting, and the database row is untouched.
  expect(getPendingEventIds()).toContain(FOREIGN);
  expect(mockCloud.rows[FOREIGN].studio_id).toBe(TEST3);
  expect(mockCloud.rows[FOREIGN].data).toEqual(MOMS);
});

test('a queued write from an older version, untagged, is refused once and then held', async () => {
  localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: FOREIGN, data: MOMS, base: null, ts: 1 }]));
  const first = await flushPendingEvents();
  expect(sent(FOREIGN)).toBe(1);
  expect(first.heldIds).toContain(FOREIGN);
  expect(first.failed).toBe(0);
  for (let i = 0; i < 30; i += 1) await flushPendingEvents();
  expect(sent(FOREIGN)).toBe(1);
  expect(getPendingEventIds()).toContain(FOREIGN);
});

test('a burst of saves for that plan sends one request, not hundreds', async () => {
  await Promise.all(Array.from({ length: 300 }, (_, i) => saveEvent({ ...MOMS, name: 'burst ' + i })));
  expect(sent(FOREIGN)).toBe(1);
});

test('the account the plan belongs to can still save it', async () => {
  await saveEvent({ ...MOMS });
  expect(sent(FOREIGN)).toBe(1);
  mockCloud.studio = TEST3; mockCloud.email = 'test3@example.com';
  const r = await flushPendingEvents();
  expect(r.flushedIds).toContain(FOREIGN);
  expect(mockCloud.rows[FOREIGN].studio_id).toBe(TEST3);
});

test(`a server that keeps failing sees at most RETRY_LIMIT requests for a plan in a minute, not hundreds`, async () => {
  expect(RETRY_LIMIT).toBeGreaterThan(0);
  expect(RETRY_LIMIT).toBeLessThanOrEqual(8);
  mockCloud.studio = MAIN;
  mockCloud.down = true;
  const start = now;
  // A minute of a render loop saving and the queue flushing, 7 a second.
  while (now - start < 60_000) {
    await saveEvent({ ...OWN, name: 'tick ' + now });
    await flushPendingEvents();
    now += 140;
  }
  expect(sent(OWN.id)).toBeLessThanOrEqual(RETRY_LIMIT);
  expect(sent(OWN.id)).toBeGreaterThan(1);   // it does retry, with backoff
  expect(getPendingEventIds()).toContain(OWN.id);   // and the edit is kept
});

test('one prompt retry, then the waits between tries grow', async () => {
  mockCloud.down = true;
  const times = [];
  const start = now;
  while (now - start < 120_000) {
    const before = sent(OWN.id);
    await saveEvent({ ...OWN, name: 'tick ' + now });
    if (sent(OWN.id) > before) times.push(now);
    now += 100;
  }
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  expect(times.length).toBe(RETRY_LIMIT);
  expect(gaps[0]).toBeLessThan(1000);   // the prompt retry
  expect(gaps[1]).toBeGreaterThanOrEqual(2000);
  gaps.slice(2).forEach((g, i) => expect(g).toBeGreaterThanOrEqual(2 * gaps[i + 1] - 200));
});

test('once the server answers again, the edit lands and the guard resets', async () => {
  mockCloud.down = true;
  await saveEvent({ ...OWN });
  expect(sent(OWN.id)).toBe(1);
  mockCloud.down = false;
  now += 10 * 60_000;
  const r = await flushPendingEvents();
  expect(r.flushedIds).toContain(OWN.id);
  const again = await saveEvent({ ...OWN, name: 'later' });
  expect(again.ok).toBe(true);
});
