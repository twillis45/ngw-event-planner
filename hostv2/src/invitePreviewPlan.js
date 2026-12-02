// ─── WHICH PLAN ?invite-preview=PLAN_ID SHOWS (owner screenshot, 12/2/2026) ───
// The host's Your invite frames ./?invite-preview=ID so the host sees the page a
// guest opens. It used to look only in the store of plans the host created
// (ngw-hostv2-custom-events), so a sample plan (Wanda's) or a plan synced into
// this browser from the account read "That plan isn’t saved in this browser"
// inside an empty frame. It now resolves the plan the way the host shell does:
// the host's own store first, then the shared pool with its edit layer on top.
const LS_CUSTOMS = 'ngw-hostv2-custom-events';
const LS_PATCH = (id) => 'ngw-hostv2-patch-' + id;

const read = (storage, key, empty) => {
  try { return JSON.parse(storage.getItem(key)) || empty; } catch { return empty; }
};

export function storedPlan(id, storage) {
  const list = read(storage, LS_CUSTOMS, []);
  return (Array.isArray(list) ? list : []).find((e) => e && String(e.id) === String(id)) || null;
}

export async function previewPlan(id, { storage = globalThis.localStorage, loadPool = () => import('./eventPool.js') } = {}) {
  if (id == null || String(id).trim() === '') return null;
  const own = storedPlan(id, storage);
  if (own) return own;
  try {
    const { ALL_SAMPLES } = await loadPool();
    const base = (ALL_SAMPLES || []).find((e) => e && String(e.id) === String(id));
    return base ? { ...base, ...read(storage, LS_PATCH(base.id), {}) } : null;
  } catch { return null; }
}
