// ─── A REFUSED SAVE MERGES PER ITEM (owner decision 7, 12/5/2026) ──────────────
// Two devices edit one plan. The second save is refused as stale (the account
// moved on since this device loaded it), and until now that asked "Keep mine"
// or "Use the newer version" for the WHOLE plan: foodGot is one map, so either
// choice dropped one person's checks. Now the refused save is merged against
// the version it was made on (lib/mergePlan) and written; the host is asked
// only when there is no merge. Made-up plan; the account is a mock.
const T1 = '2026-12-05T10:00:00.000000+00:00';   // the version this device loaded
const T2 = '2026-12-05T10:05:00.000000+00:00';   // the other device's write
const STUDIO = '11111111-2222-3333-4444-555555555555';

const mockCloud = { row: null, updates: [], offline: false, n: 0 };
const stampAfter = () => `2026-12-05T11:${String(10 + (mockCloud.n++)).padStart(2, '0')}:00.000000+00:00`;

jest.mock('../../supabaseClient', () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { email: 'dana.lane@example.com' } } } }) },
    from: () => ({
      update: (payload) => {
        const ctx = { payload, lte: null };
        const ch = {
          eq: () => ch,
          lte: (k, v) => { ctx.lte = v; return ch; },
          select: () => {
            if (mockCloud.offline) return Promise.reject(new Error('Failed to fetch'));
            mockCloud.updates.push(ctx);
            const row = mockCloud.row;
            if (!(row && ctx.lte && row.updated_at <= ctx.lte)) return Promise.resolve({ data: [], error: null });
            row.updated_at = stampAfter();
            row.data = payload.data;
            return Promise.resolve({ data: [{ id: row.id, updated_at: row.updated_at }], error: null });
          },
        };
        return ch;
      },
      select: () => {
        const rows = () => (mockCloud.row ? [{ id: mockCloud.row.id, data: mockCloud.row.data, updated_at: mockCloud.row.updated_at }] : []);
        const q = {
          eq: () => q,
          neq: () => Promise.resolve({ data: [], error: null }),
          order: () => Promise.resolve({ data: rows(), error: null }),
          maybeSingle: () => Promise.resolve({ data: mockCloud.row ? { updated_at: mockCloud.row.updated_at, data: mockCloud.row.data } : null, error: null }),
        };
        return q;
      },
    }),
  },
}));
jest.mock('../studio', () => ({
  currentStudioId: async () => '11111111-2222-3333-4444-555555555555',
  isCloudStudioId: (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s),
}));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const { saveEvent, loadEvents, flushPendingEvents, __resetRetryGuard } = require('../events');

const PLAN = {
  id: 'e1', name: 'Supper at ours', type: 'Dinner Party',
  foodGot: { bread: true }, foodLocked: {}, foodReal: {},
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }],
};
const held = () => JSON.parse(localStorage.getItem('ngw-cache-conflict-hold') || '{}');

beforeEach(async () => {
  localStorage.clear();
  __resetRetryGuard();
  mockCloud.updates = []; mockCloud.offline = false; mockCloud.n = 0;
  mockCloud.row = { id: 'e1', updated_at: T1, data: { ...PLAN } };
  void STUDIO;
});

// This device loads the plan at T1; then the other device writes at T2.
const loadThenOtherDeviceWrites = async (theirs) => {
  const [mine] = await loadEvents();
  expect(mine._cloudUpdatedAt).toBe(T1);
  mockCloud.row = { id: 'e1', updated_at: T2, data: theirs };
  return mine;
};

test('two devices check different items: both checks are written and nothing is asked', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodGot: { bread: true, cake: true } });
  const r = await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  expect(r.reason).toBeUndefined();
  expect(r.ok).toBe(true);
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
  // The second write was conditional on the copy it merged with.
  expect(mockCloud.updates.map((u) => u.lte)).toEqual([T1, T2]);
  // The caller is handed the plan as the account now has it.
  expect(r.merged.foodGot).toEqual({ bread: true, chips: true, cake: true });
  expect(r.merged._cloudUpdatedAt).toBe(r.updatedAt);
  expect(held()).toEqual({});
});

test('a guest reply here and a name change there both reach the account', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, guests: [{ ...PLAN.guests[0], name: 'Avery Stone-Lee' }] });
  const r = await saveEvent({ ...mine, guests: [{ ...PLAN.guests[0], rsvp: 'yes' }] });
  expect(r.ok).toBe(true);
  expect(mockCloud.row.data.guests).toEqual([{ id: 'g1', name: 'Avery Stone-Lee', email: 'avery@example.com', rsvp: 'yes' }]);
});

test('two different Paid amounts: written with both kept as a conflict, nothing lost', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodLocked: { cake: 11 }, foodReal: { cake: true } });
  const r = await saveEvent({ ...mine, foodLocked: { cake: 12.4 }, foodReal: { cake: true } });
  expect(r.ok).toBe(true);
  expect(r.conflicts).toEqual([{ kind: 'paid', itemId: 'cake', amounts: [12.4, 11] }]);
  expect(mockCloud.row.data.paidConflicts).toEqual({ cake: { amounts: [12.4, 11] } });
});

test('an offline queue of 4 checks merges with 2 remote checks when it flushes', async () => {
  const [mine] = await loadEvents();
  mockCloud.offline = true;
  const q = await saveEvent({ ...mine, foodGot: { bread: true, chips: true, salsa: true, limes: true, ice: true } });
  expect(q.queued).toBe(true);
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, foodGot: { bread: true, cake: true, candles: true } } };
  mockCloud.offline = false;
  __resetRetryGuard();
  const f = await flushPendingEvents();
  expect(f.flushedIds).toEqual(['e1']);
  expect(f.failedOps).toEqual([]);
  expect(Object.keys(mockCloud.row.data.foodGot).sort()).toEqual(['bread', 'cake', 'candles', 'chips', 'ice', 'limes', 'salsa']);
});

test('a copy of hers made before she had the merge is merged again, not written over it', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodGot: { bread: true, cake: true } });
  const first = await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  expect(first.ok).toBe(true);
  // A second edit, made on her copy from before the merge (still at T1).
  const second = await saveEvent({ ...mine, foodGot: { bread: true, chips: true, salsa: true } });
  expect(second.ok).toBe(true);
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, salsa: true, cake: true });
});

test('with no base on this device the host is asked, as before', async () => {
  // Never loaded here: nothing to merge against.
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, foodGot: { bread: true, cake: true } } };
  const r = await saveEvent({ ...PLAN, foodGot: { bread: true, chips: true }, _cloudUpdatedAt: T1 });
  expect(r.reason).toBe('conflict');
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, cake: true });
});

test('a merge error asks the host, as before, and writes nothing', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, id: 'another-plan' });   // not two copies of one plan
  const r = await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  expect(r.reason).toBe('conflict');
  expect(mockCloud.updates).toHaveLength(1);
  expect(held()).toEqual({ e1: T1 });
});

test('an offline edit to a field the other device changed meanwhile asks the host: neither is known to be later', async () => {
  // The other device's change landed while this one was offline, so "this
  // device wrote last" is not known for a queued edit (G15).
  const [mine] = await loadEvents();
  mockCloud.offline = true;
  await saveEvent({ ...mine, name: 'Supper at ours, 7pm', foodGot: { bread: true, chips: true } });
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, name: 'Supper at the park', foodGot: { bread: true, cake: true } } };
  mockCloud.offline = false;
  __resetRetryGuard();
  const f = await flushPendingEvents();
  expect(f.failedOps).toEqual([{ id: 'e1', type: 'upsert', error: 'conflict' }]);
  expect(mockCloud.row.data.name).toBe('Supper at the park');
});

test('an edit made just now to a field the other device changed goes to the last writer, this device', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, name: 'Supper at the park', foodGot: { bread: true, cake: true } });
  const r = await saveEvent({ ...mine, name: 'Supper at ours, 7pm', foodGot: { bread: true, chips: true } });
  expect(r.ok).toBe(true);
  expect(mockCloud.row.data.name).toBe('Supper at ours, 7pm');
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
});

// ─── Review of #492 (12/5/2026) ──────────────────────────────────────────────
test('a guest reply changed on both devices: the merge is written with the other device\'s reply, nothing else lost, and it is said', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodGot: { bread: true, cake: true }, guests: [{ ...PLAN.guests[0], rsvp: 'No' }] });
  const r = await saveEvent({ ...mine, foodGot: { bread: true, chips: true }, guests: [{ ...PLAN.guests[0], rsvp: 'Yes' }] });
  expect(r.ok).toBe(true);
  expect(mockCloud.row.data.guests[0].rsvp).toBe('No');
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
  expect(r.replies).toEqual([{ guestId: 'g1', name: 'Avery Stone', field: 'rsvp', mine: 'Yes', theirs: 'No' }]);
});

test('a queued edit and a guest reply both changed: the reply is the other device\'s, the rest merges, nothing is asked', async () => {
  const [mine] = await loadEvents();
  mockCloud.offline = true;
  await saveEvent({ ...mine, foodGot: { bread: true, chips: true }, guests: [{ ...PLAN.guests[0], rsvp: 'Yes' }] });
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, foodGot: { bread: true, cake: true }, guests: [{ ...PLAN.guests[0], rsvp: 'No' }] } };
  mockCloud.offline = false;
  __resetRetryGuard();
  const f = await flushPendingEvents();
  expect(f.failedOps).toEqual([]);
  expect(mockCloud.row.data.guests[0].rsvp).toBe('No');
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
});

test('a live save that kept this device\'s value over the other\'s says which parts (collisions)', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, name: 'Supper at the park' });
  const r = await saveEvent({ ...mine, name: 'Supper at ours, 7pm' });
  expect(r.ok).toBe(true);
  expect(r.collisions).toEqual(['name']);
});

test('a burst of saves made on her copy from before the merge all merge: none falls back to asking', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodGot: { bread: true, cake: true } });
  const items = ['chips', 'salsa', 'limes', 'ice', 'cups'];
  const got = { bread: true };
  for (const k of items) {
    got[k] = true;
    const r = await saveEvent({ ...mine, foodGot: { ...got } });
    expect(r.reason).toBeUndefined();
    expect(r.ok).toBe(true);
  }
  expect(Object.keys(mockCloud.row.data.foodGot).sort()).toEqual(['bread', 'cake', 'chips', 'cups', 'ice', 'limes', 'salsa']);
});

test('the base a queued edit needs is never evicted by other plans filling the budget', async () => {
  const [mine] = await loadEvents();
  mockCloud.offline = true;
  await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  mockCloud.offline = false;
  // Thirty other plans, each about 40,000 characters, are loaded after it.
  const big = 'x'.repeat(40000);
  const keep = mockCloud.row;
  for (let i = 0; i < 30; i++) {
    mockCloud.row = { id: 'other-' + i, updated_at: T1, data: { id: 'other-' + i, notes: big } };
    await loadEvents();
  }
  mockCloud.row = { ...keep, updated_at: T2, data: { ...PLAN, foodGot: { bread: true, cake: true } } };
  __resetRetryGuard();
  const f = await flushPendingEvents();
  expect(f.flushedIds).toEqual(['e1']);
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
});

// ─── Second review of #492 (12/5/2026) ───────────────────────────────────────
test('a copy from before a merge, with no base kept for it, is held and asked: never written over the merge', async () => {
  const mine = await loadThenOtherDeviceWrites({ ...PLAN, foodGot: { bread: true, cake: true } });
  const first = await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  expect(first.ok).toBe(true);
  localStorage.removeItem('ngw-cache-base');   // the base at T1 is gone
  const second = await saveEvent({ ...mine, foodGot: { bread: true, chips: true, salsa: true } });
  expect(second.ok).toBe(false);
  expect(second.reason).toBe('conflict');
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
  expect(held()).toEqual({ e1: T1 });
});

test('past the storage quota, only the bases no save needs are dropped', async () => {
  const [mine] = await loadEvents();
  mockCloud.offline = true;
  await saveEvent({ ...mine, foodGot: { bread: true, chips: true } });
  mockCloud.offline = false;
  // Another plan is loaded while the device's storage is nearly full.
  const real = Storage.prototype.setItem;
  const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (k, v) {
    if (k === 'ngw-cache-base' && String(v).length > 20000) throw new DOMException('full', 'QuotaExceededError');
    return real.call(this, k, v);
  });
  const keep = mockCloud.row;
  mockCloud.row = { id: 'other', updated_at: T1, data: { id: 'other', notes: 'x'.repeat(30000) } };
  try { await loadEvents(); } finally { spy.mockRestore(); }
  mockCloud.row = { ...keep, updated_at: T2, data: { ...PLAN, foodGot: { bread: true, cake: true } } };
  __resetRetryGuard();
  const f = await flushPendingEvents();
  expect(f.flushedIds).toEqual(['e1']);
  expect(mockCloud.row.data.foodGot).toEqual({ bread: true, chips: true, cake: true });
});
