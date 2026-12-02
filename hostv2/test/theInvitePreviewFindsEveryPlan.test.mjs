// The Your invite preview frame (./?invite-preview=ID) finds any plan the host
// shell can open in this browser, not only the ones the host created (owner
// screenshot, 12/2/2026: Wanda's sample plan read "That plan isn’t saved in
// this browser" in an empty frame). src/invitePreviewPlan.js.
import { describe, it, expect } from 'vitest';
import { previewPlan } from '../src/invitePreviewPlan.js';

const memory = (seed = {}) => {
  const m = new Map(Object.entries(seed));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const POOL = { ALL_SAMPLES: [{ id: 'ev-x-wanda', name: 'Wanda’s Retirement', rsvpCode: 'wanda' }] };
const loadPool = async () => POOL;

describe('the invite preview finds the plan', () => {
  it('a plan the host created comes from their own store', async () => {
    const storage = memory({ 'ngw-hostv2-custom-events': JSON.stringify([{ id: 'cust-1', name: 'Vida’s Friendsgiving' }]) });
    expect((await previewPlan('cust-1', { storage, loadPool }))?.name).toBe('Vida’s Friendsgiving');
  });

  it('a sample plan comes from the pool, with the host’s edits on top', async () => {
    const storage = memory({ 'ngw-hostv2-patch-ev-x-wanda': JSON.stringify({ venue: 'The Ironwood Room' }) });
    const plan = await previewPlan('ev-x-wanda', { storage, loadPool });
    expect(plan?.name).toBe('Wanda’s Retirement');
    expect(plan?.venue).toBe('The Ironwood Room');
  });

  it('a plan this browser does not have is still nothing', async () => {
    expect(await previewPlan('ev-nowhere', { storage: memory(), loadPool })).toBeNull();
  });
});
