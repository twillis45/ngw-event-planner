// ─── A MATCHING COPY IS NOT A CONFLICT (owner's iPad, 12/3/2026 2:54 AM EST) ──
//
// "Changed somewhere else — your edit is on this device only", signed in, on a
// plan nobody had edited anywhere else. The account copy moves on more often
// than a second editor would explain: every device that opens a plan merges
// the guests' new replies into it and writes them (HostShellV2 announceReplies,
// `cloud: true`), and recounts its checklist (checklistCount). With the plan
// open on the phone and the iPad, both merge the same reply; the first write
// moves the version, and the second, made on the version before, was refused
// as "changed somewhere else" with the very same plan in hand.
//
// Now a refused write reads the account's copy and compares it with hers. The
// same plan (leaving out what every device recomputes for itself: the
// checklist count and the calendar feed) is no conflict: her copy takes the
// account's version and nothing is asked of her. Any real difference still
// stops and asks, as before (aSaveNeverSilentlyOverwrites).
const T1 = '2026-12-03T04:00:00.000000+00:00';   // the version this device loaded
const T2 = '2026-12-03T04:25:00.000000+00:00';   // the other device's write

const mockCloud = { row: null, updates: [] };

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
            mockCloud.updates.push(ctx);
            const row = mockCloud.row;
            const landed = !!(row && ctx.lte && row.updated_at <= ctx.lte);
            if (!landed) return Promise.resolve({ data: [], error: null });
            row.updated_at = '2026-12-03T05:00:00.000000+00:00';
            row.data = payload.data;
            return Promise.resolve({ data: [{ id: row.id, updated_at: row.updated_at }], error: null });
          },
        };
        return ch;
      },
      select: () => ({
        eq: () => ({
          eq: () => ({ maybeSingle: () => Promise.resolve({
            data: mockCloud.row ? { updated_at: mockCloud.row.updated_at, data: mockCloud.row.data } : null, error: null }) }),
        }),
      }),
    }),
  },
}));
jest.mock('../studio', () => ({
  currentStudioId: async () => '11111111-2222-3333-4444-555555555555',
  isCloudStudioId: (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(s),
}));
jest.mock('../../sentry', () => ({ captureError: () => {} }));

const { saveEvent, samePlan } = require('../events');

const PLAN = {
  id: 'e1', name: 'Supper at ours', date: '2026-12-23',
  guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com', rsvp: 'Yes' }, { id: 'g2', name: 'Todd', email: 'todd@example.com' }],
};

beforeEach(() => {
  localStorage.clear();
  mockCloud.updates = [];
});

test('two devices merged the same reply: no conflict, her copy takes the newer version', async () => {
  // The phone wrote the reply first; the iPad, still on T1, merged the same one.
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, checklistCount: { done: 3, total: 15 } } };
  const r = await saveEvent({ ...PLAN, checklistCount: { done: 2, total: 15 }, _cloudUpdatedAt: T1 });
  expect(r.ok).toBe(true);
  expect(r.updatedAt).toBe(T2);
  expect(r.reason).toBeUndefined();
  // Nothing of hers was written over the account copy.
  expect(mockCloud.row.updated_at).toBe(T2);
  // And her next edit is made on the account's version, so it lands.
  const next = await saveEvent({ ...PLAN, name: 'Supper at ours, 7pm', _cloudUpdatedAt: r.updatedAt });
  expect(next.ok).toBe(true);
  expect(mockCloud.row.data.name).toBe('Supper at ours, 7pm');
});

test('a real difference is still a conflict, and nothing is overwritten', async () => {
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, guests: [{ ...PLAN.guests[0], name: 'Ryan Moore' }, PLAN.guests[1]] } };
  const r = await saveEvent({ ...PLAN, _cloudUpdatedAt: T1 });
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('conflict');
  expect(mockCloud.row.data.guests[0].name).toBe('Ryan Moore');
});

test('a reply only one device has seen is a difference too', async () => {
  mockCloud.row = { id: 'e1', updated_at: T2, data: { ...PLAN, guests: [PLAN.guests[0], { ...PLAN.guests[1], rsvp: 'No' }] } };
  const r = await saveEvent({ ...PLAN, _cloudUpdatedAt: T1 });
  expect(r.reason).toBe('conflict');
});

// No row in the account signed in now is not "changed somewhere else": the plan
// belongs to another account, or is gone from this one (owner's iPad, 12/3/2026;
// aPlanFromAnotherAccountStaysThere). Either way it is never a conflict to choose on.
test('a plan with no row in this account is not in this account, not a conflict', async () => {
  mockCloud.row = null;
  const r = await saveEvent({ ...PLAN, _cloudUpdatedAt: T1 });
  expect(r.reason).toBe('not-in-account');
});

test('the same plan, leaving out what each device recomputes for itself', () => {
  expect(samePlan({ ...PLAN, checklistCount: { done: 1, total: 9 }, calendarFeed: [{ a: 1 }] }, { ...PLAN, checklistCount: { done: 2, total: 9 } })).toBe(true);
  expect(samePlan({ ...PLAN, name: 'x' }, PLAN)).toBe(false);
  // Key order is not a difference.
  expect(samePlan({ name: PLAN.name, id: 'e1', guests: PLAN.guests, date: PLAN.date }, PLAN)).toBe(true);
  expect(samePlan(PLAN, null)).toBe(false);
});
