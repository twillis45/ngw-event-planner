// ─── "KEEP MINE" HOLDS (owner's iPad, 12/3/2026, about 3:00 AM EST: "Keep mine
// didn't work") ───────────────────────────────────────────────────────────────
// resolveConflict(…, 'mine') read the account's row, then wrote her copy only if
// the row was still at that version. Three ways it failed her:
//   1. The other device kept writing what it recomputes for itself (its
//      checklist count, the calendar feed) between the read and the write, so
//      the write was refused every time: "It changed again just now".
//   2. A refusal for another reason (no studio, the plan gone) was said as
//      "Couldn't reach your account". The reasons stay distinct here, so the
//      sheet can say each in its own words.
//   3. It landed, and then a snapshot queued before the conflict (older than
//      the copy she kept) was flushed on top of it, or her next edit was
//      refused again.
// Now: a refusal whose newer row differs from the one she was shown only in
// those recomputed fields is read again and written again, a bounded number of
// times; a real change in between is still a conflict and nothing is
// overwritten. Once her copy lands, what was queued before it is dropped.
const T1 = '2026-12-03T04:00:00.000000+00:00';
const T2 = '2026-12-03T04:25:00.000000+00:00';
let tick = 0;
const stamp = () => `2026-12-03T05:${String(++tick).padStart(2, '0')}:00.000000+00:00`;

const mockCloud = { row: null, beforeUpdate: null, studio: '11111111-2222-3333-4444-555555555555' };

jest.mock('../../supabaseClient', () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    from: () => ({
      update: (payload) => {
        const ctx = { payload, lte: null };
        const ch = {
          eq: () => ch,
          lte: (k, v) => { ctx.lte = v; return ch; },
          select: () => {
            if (mockCloud.beforeUpdate) mockCloud.beforeUpdate();
            const row = mockCloud.row;
            const landed = !!(row && ctx.lte && row.updated_at <= ctx.lte);
            if (!landed) return Promise.resolve({ data: [], error: null });
            row.updated_at = stamp();
            row.data = payload.data;
            return Promise.resolve({ data: [{ id: row.id, updated_at: row.updated_at }], error: null });
          },
        };
        return ch;
      },
      select: () => {
        const q = {
          eq: () => q,
          neq: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: null }) }),
          maybeSingle: () => Promise.resolve({
            data: mockCloud.row ? { id: mockCloud.row.id, updated_at: mockCloud.row.updated_at, data: mockCloud.row.data } : null, error: null }),
        };
        return q;
      },
    }),
  },
}));
jest.mock('../studio', () => ({
  currentStudioId: async () => mockCloud.studio,
  isCloudStudioId: (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s),
}));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const { resolveConflict, saveEvent, getPendingEventIds, flushPendingEvents } = require('../events');

const MINE = { id: 'e1', name: 'Supper at ours', date: '2026-12-23', guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com' }] };
const THEIRS = { ...MINE, guests: [{ id: 'g1', name: 'Ryan Moore', email: 'ryan@example.com' }], checklistCount: { done: 1, total: 9 } };

beforeEach(() => {
  localStorage.clear();
  tick = 0;
  mockCloud.studio = '11111111-2222-3333-4444-555555555555';
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...THEIRS } };
  mockCloud.beforeUpdate = null;
});

describe('path 1: the other device keeps recounting between the read and the write', () => {
  test('a recount in between is read again, and Keep mine lands', async () => {
    let n = 0;
    mockCloud.beforeUpdate = () => {
      if (n++ < 1) { mockCloud.row.updated_at = stamp(); mockCloud.row.data = { ...mockCloud.row.data, checklistCount: { done: 2, total: 9 } }; }
    };
    const r = await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine');
    expect(r.ok).toBe(true);
    expect(mockCloud.row.data.guests[0].name).toBe('Ryan');
  });

  test('it stops after a few tries, says so, and overwrites nothing', async () => {
    mockCloud.beforeUpdate = () => { mockCloud.row.updated_at = stamp(); mockCloud.row.data = { ...mockCloud.row.data, checklistCount: { done: tick, total: 9 } }; };
    const r = await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('conflict');
    expect(mockCloud.row.data.guests[0].name).toBe('Ryan Moore');
  });

  test('a real change in between is still a conflict, and nothing is overwritten', async () => {
    let n = 0;
    mockCloud.beforeUpdate = () => {
      if (n++ < 1) { mockCloud.row.updated_at = stamp(); mockCloud.row.data = { ...mockCloud.row.data, date: '2026-12-24' }; }
    };
    const r = await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine');
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('conflict');
    expect(mockCloud.row.data.date).toBe('2026-12-24');
    expect(mockCloud.row.data.guests[0].name).toBe('Ryan Moore');
  });
});

describe('path 2: each refusal keeps its own reason', () => {
  test('no account studio and a plan gone from the account are not "couldn\'t reach"', async () => {
    mockCloud.studio = null;
    expect((await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine')).reason).toBe('no-studio');
    mockCloud.studio = '11111111-2222-3333-4444-555555555555';
    mockCloud.row = null;
    expect((await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine')).reason).toBe('gone');
  });
});

describe('path 3: once her copy lands it stays', () => {
  test('a snapshot queued before the conflict is dropped, not flushed over her choice', async () => {
    // An earlier edit that could not reach the account waits in the queue.
    localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'e1', event: { ...MINE, name: 'An older name' }, base: T1, ts: Date.now() }]));
    const r = await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine');
    expect(r.ok).toBe(true);
    expect(getPendingEventIds()).not.toContain('e1');
    await flushPendingEvents();
    expect(mockCloud.row.data.name).toBe('Supper at ours');
  });

  test('her next edit after Keep mine lands, with no conflict', async () => {
    const r = await resolveConflict({ ...MINE, _cloudUpdatedAt: T1 }, 'mine');
    expect(r.ok).toBe(true);
    const next = await saveEvent({ ...r.event, name: 'Supper at ours, 7pm' });
    expect(next.ok).toBe(true);
    expect(mockCloud.row.data.name).toBe('Supper at ours, 7pm');
  });
});

describe('the same-plan rule, guarded', () => {
  test('guests in another order are a real difference', async () => {
    const two = [{ id: 'g1', name: 'Ryan' }, { id: 'g2', name: 'Todd' }];
    mockCloud.row = { id: 'e1', updated_at: T2, data: { ...MINE, guests: [two[1], two[0]] } };
    const r = await saveEvent({ ...MINE, guests: two, _cloudUpdatedAt: T1 });
    expect(r.reason).toBe('conflict');
  });

  test('the same plan with an unsent edit still queued keeps the hold until that edit lands', async () => {
    mockCloud.row = { id: 'e1', updated_at: T2, data: { ...MINE } };
    localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'e1', event: { ...MINE, name: 'Supper, unsent edit' }, base: T1, ts: Date.now() }]));
    const r = await saveEvent({ ...MINE, _cloudUpdatedAt: T1 }, { base: T1 });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('conflict');
  });
});
