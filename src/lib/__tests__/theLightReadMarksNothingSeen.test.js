// The poll's light read (item 44) must not record a version as "seen": a stamp
// noted by it would let the next save from this device overwrite the newer edit.
jest.mock('../supabaseClient', () => {
  const rows = [{ id: 'p1', updated_at: '2026-12-05T12:05:00Z' }];
  const asked = [];
  const from = () => ({ select: (cols) => { asked.push(cols); return { eq: async () => ({ data: rows, error: null }), neq: async () => ({ data: [], error: null }) }; } });
  return { supabase: { from }, isSupabaseConfigured: () => true, __asked: asked };
});
jest.mock('../api/studio', () => ({ currentStudioId: async () => '11111111-2222-3333-4444-555555555555', isCloudStudioId: () => true }));

const { loadPlanStamps, newerThanHere } = require('../api/events');

test('it asks for ids and stamps only, and writes nothing to the device', async () => {
  localStorage.clear();
  const rows = await loadPlanStamps();
  expect(require('../supabaseClient').__asked).toEqual(['id, updated_at', 'id, updated_at']);
  expect(rows).toEqual([{ id: 'p1', updated_at: '2026-12-05T12:05:00Z' }]);
  expect(localStorage.length).toBe(0);
});

test('only a row later than what this device has is new', async () => {
  localStorage.setItem('ngw-cache-stamps', JSON.stringify({ p1: '2026-12-05T12:05:00Z' }));
  expect(newerThanHere(await loadPlanStamps())).toEqual([]);
  localStorage.setItem('ngw-cache-stamps', JSON.stringify({ p1: '2026-12-05T12:00:00Z' }));
  expect(newerThanHere(await loadPlanStamps()).map((r) => r.id)).toEqual(['p1']);
});
