// A sample plan is never written to the account, never queued, never imported.
// Every writer in api/events.js goes through the one rule (lib/samplePlan):
// saveEvent, the offline queue (enqueue and flush), writeGuarded (so
// resolveConflict and undoKeepMine too), and migrateLocalToCloud.
// Supabase is mocked: no network. `writes` records every cloud write attempt.
const STUDIO = '11111111-1111-4111-8111-111111111111';
const mockCloud = { writes: [], studio: STUDIO };

jest.mock('../../supabaseClient', () => {
  const ok = () => { const p = Promise.resolve({ data: [{ updated_at: '2026-12-08T00:00:00.000000+00:00' }], error: null }); p.select = () => p; return p; };
  return {
    isSupabaseConfigured: () => true,
    supabase: {
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u', email: 'a@example.test' } } } }) },
      from: () => ({
        upsert: (row) => { mockCloud.writes.push({ kind: 'upsert', id: row.id }); return ok(); },
        update: () => { const ch = { eq: () => ch, lte: () => ch, select: () => { mockCloud.writes.push({ kind: 'update' }); return Promise.resolve({ data: [], error: null }); } }; return ch; },
        insert: (row) => { mockCloud.writes.push({ kind: 'insert', id: row && row.id }); return ok(); },
        delete: () => ({ eq: () => ({ eq: () => Promise.resolve({ error: null }) }) }),
        select: () => { const q = { eq: () => q, neq: () => q, order: () => Promise.resolve({ data: [], error: null }), maybeSingle: () => Promise.resolve({ data: null, error: null }), then: (r) => r({ data: [], error: null }) }; return q; },
      }),
    },
  };
});
jest.mock('../studio', () => ({
  currentStudioId: async () => mockCloud.studio,
  isCloudStudioId: (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s),
}));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const events = require('../events');

const SAMPLES = ['ev-x-wanda', 'ev-x-repast', 'ev-dmv-anything', 'ev-demo-dinner-party', 'demo-jun', 'ev-june', 'ev-wedding', 'ev-msg'];
const REAL = ['cust-1764000000000-ab12cd', 'ev-copy-1764000000000', 'ev-k3j9x2', 'ev-1', 'demoqa-wedding-1'];
const ev = (id) => ({ id, name: 'A plan', date: '2026-12-20' });
const queue = () => JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]');

beforeEach(() => { localStorage.clear(); mockCloud.writes = []; mockCloud.studio = STUDIO; });

describe('saveEvent', () => {
  test.each(SAMPLES)('%s is refused: nothing written, nothing queued', async (id) => {
    const r = await events.saveEvent(ev(id));
    expect(r).toEqual({ ok: false, queued: false, reason: 'sample' });
    expect(mockCloud.writes).toEqual([]);
    expect(queue()).toEqual([]);
  });
  test('refused even when signed out (no studio): not queued for the sign-in', async () => {
    mockCloud.studio = null;
    const r = await events.saveEvent(ev('ev-x-wanda'));
    expect(r).toEqual({ ok: false, queued: false, reason: 'sample' });
    expect(queue()).toEqual([]);
  });
  test('the device copy is still kept (local-first behavior is unchanged)', async () => {
    await events.saveEvent(ev('ev-x-wanda'));
    expect(JSON.parse(localStorage.getItem('ngw-events')).map((e) => e.id)).toEqual(['ev-x-wanda']);
  });
  test.each(REAL)('real id %s still reaches the account', async (id) => {
    const r = await events.saveEvent(ev(id));
    expect(r.ok).toBe(true);
    expect(mockCloud.writes.length).toBeGreaterThan(0);
  });
  test('real id signed out is still queued', async () => {
    mockCloud.studio = null;
    const r = await events.saveEvent(ev('cust-1-a'));
    expect(r).toMatchObject({ ok: false, queued: true, reason: 'no-studio' });
    expect(queue().map((o) => o.id)).toEqual(['cust-1-a']);
  });
});

describe('the offline queue', () => {
  test('a sample upsert left in the queue by an older build is dropped at flush, never sent', async () => {
    localStorage.setItem('ngw-cache-pending', JSON.stringify([
      { type: 'upsert', id: 'ev-x-wanda', data: ev('ev-x-wanda') },
      { type: 'upsert', id: 'cust-9-z', data: ev('cust-9-z') },
    ]));
    const r = await events.flushPendingEvents();
    expect(mockCloud.writes.map((w) => w.id).filter(Boolean)).not.toContain('ev-x-wanda');
    expect(queue().map((o) => o.id)).not.toContain('ev-x-wanda');
    expect(r.flushedIds).toEqual(['cust-9-z']);
  });
});

describe('migrateLocalToCloud', () => {
  test('imports the real plans, skips the samples, and does not call a skip a failure', async () => {
    const list = [...SAMPLES, ...REAL].map(ev);
    const r = await events.migrateLocalToCloud(list);
    expect(mockCloud.writes.map((w) => w.id).sort()).toEqual([...REAL].sort());
    expect(r.migrated).toBe(REAL.length);
    expect(r.failed).toBe(0);
    expect(r.skipped).toBe(SAMPLES.length);
  });
  test('only samples: nothing sent, nothing failed', async () => {
    const r = await events.migrateLocalToCloud(SAMPLES.map(ev));
    expect(mockCloud.writes).toEqual([]);
    expect(r).toMatchObject({ migrated: 0, failed: 0, skipped: SAMPLES.length });
  });
});
