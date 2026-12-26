// ─── DONE IS SAFE (owner, 12/26/2026: "Close gaps and go with recommendations") ──
// Every Done writes through lib/dayOfEdits: the tick, the time it was tapped, and a
// reopen that takes the time away. Two devices keep the first tap's time.
import { describe, it, expect } from 'vitest';
import { cuesDoneEdit, cueReopenEdit } from '../../src/lib/dayOfEdits.js';
import { mergePlan } from '../../src/lib/mergePlan.js';
import { duplicateEvent } from '../../src/lib/duplicateEvent.js';

const AT = new Date('2026-12-12T15:41:00.000Z');

describe('the time Done was tapped', () => {
  it('is saved beside the tick, one stamp per moment, earlier stamps kept', () => {
    const ed = cuesDoneEdit({ rosDone: { a: true }, rosDoneAt: { a: 'x' } }, ['b'], 'm', AT);
    expect(ed.patch).toEqual({ rosDone: { a: true, b: true }, rosDoneAt: { a: 'x', b: AT.toISOString() } });
  });
  it('no clock passed, no stamp invented', () => {
    expect(cuesDoneEdit({}, ['b']).patch).toEqual({ rosDone: { b: true } });
  });
  it('reopening a moment takes its stamp with it', () => {
    expect(cueReopenEdit({ rosDone: { a: true, b: true }, rosDoneAt: { a: '1', b: '2' } }, 'b').patch)
      .toEqual({ rosDone: { a: true, b: false }, rosDoneAt: { a: '1' } });
  });
  it('the same moment ticked on two devices keeps the first tap and asks the host nothing', () => {
    const base = { id: 'e', rosDone: {} };
    const mine = { id: 'e', rosDone: { a: true }, rosDoneAt: { a: '2026-12-12T16:00:00.000Z' } };
    const theirs = { id: 'e', rosDone: { a: true }, rosDoneAt: { a: '2026-12-12T15:00:00.000Z' } };
    const out = mergePlan(base, mine, theirs);
    expect(out.plan.rosDoneAt.a).toBe('2026-12-12T15:00:00.000Z');
    expect(out.collisions).toEqual([]);
  });
  it('a copy of the plan for next time carries no stamps', () => {
    const copy = duplicateEvent({ id: 'e', name: 'n', type: 'Cookout', date: '2026-12-12', rosDoneAt: { a: '1' } }, { id: 'f' });
    expect(copy.rosDoneAt).toBeUndefined();
  });
});
