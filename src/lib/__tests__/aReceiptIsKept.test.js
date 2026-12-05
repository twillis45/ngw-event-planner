// ─── A RECEIPT IS KEPT (owner designs R1–R4 and R6, 12/5/2026; solo host) ────
// A receipt total is saved as a record, event.foodReceipts
// [{ id, store, at, total, notForParty, lineIds }], so it can be listed, edited
// and deleted. The total is shared across THIS RUN's bought lines still at an
// estimate, by their estimates, to the cent; the lines she typed and the part
// that wasn't for the party come off first. Edit re-shares across the same
// lines; Delete puts the lines it priced back to their estimates. A line is on
// one receipt only. Made-up plans only; no payer yet (owner decision 7).
import { playbookFoodPlan } from '../playbooks';
import { shoppingSpent, shoppingLineCost, receiptSplit, receiptLines, receiptSave, receiptDelete, receiptFor, foodReceiptsOf } from '../shoppingSpent';
import { duplicateEvent } from '../duplicateEvent';

const PLAN = { id: 'rk', type: 'Birthday Party', date: '2099-03-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
const planOf = (ev) => playbookFoodPlan(ev, { priceFactor: 1 });
const list = planOf(PLAN).list.filter((i) => shoppingLineCost(i) > 0 && !i.friendBrings && !i.broughtByCommunity && !i.excludeFromFoodTotal);
const [a, b, c, d] = list;
const cents = (n) => Math.round(n * 100);
const sumC = (m, ids) => ids.reduce((t, id) => t + cents(m[id]), 0);

// A run of three bought lines (a, b, c); d is bought too but belongs to another run.
const run = [a.id, b.id, c.id];
const bought = { ...PLAN, foodGot: { [a.id]: true, [b.id]: true, [c.id]: true, [d.id]: true } };

describe('receiptSave keeps a record and shares only this run', () => {
  test('a saved receipt is a record with store, day, total, not-for-party and the lines it covered', () => {
    const r = receiptSave(bought, planOf(bought), { id: 'rc-1', store: 'Harris Teeter', at: '2026-12-05T15:00:00.000Z', total: 60, lineIds: run });
    expect(r.ok).toBe(true);
    expect(r.patch.foodReceipts).toEqual([{ id: 'rc-1', store: 'Harris Teeter', at: '2026-12-05T15:00:00.000Z', total: 60, notForParty: 0, lineIds: run }]);
    expect(r.forParty).toBe(60);
    expect(r.ids.sort()).toEqual([...run].sort());
  });
  test('only this run’s lines share; a bought line on another run is untouched', () => {
    const r = receiptSave(bought, planOf(bought), { id: 'rc-1', store: 'Grocery', at: 'x', total: 60, lineIds: run });
    expect(sumC(r.patch.foodLocked, run)).toBe(6000);
    expect(r.patch.foodLocked[d.id]).toBeUndefined();
    expect(r.patch.foodPaidFrom[d.id]).toBeUndefined();
  });
  test('the part that wasn’t for the party comes off first', () => {
    const r = receiptSave(bought, planOf(bought), { id: 'rc-1', store: 'Grocery', at: 'x', total: 142.18, notForParty: 18.40, lineIds: run });
    expect(r.ok).toBe(true);
    expect(r.forParty).toBe(123.78);
    expect(sumC(r.patch.foodLocked, run)).toBe(12378);
    expect(r.record.total).toBe(142.18);
    expect(r.record.notForParty).toBe(18.4);
  });
  test('a typed line on the run is kept and comes off first, after the not-for-party part', () => {
    const ev = { ...bought, foodLocked: { [c.id]: 8.47 }, foodReal: { [c.id]: true } };
    const r = receiptSave(ev, planOf(ev), { id: 'rc-1', store: 'Grocery', at: 'x', total: 142.18, notForParty: 18.40, lineIds: run });
    expect(r.ok).toBe(true);
    expect(r.patch.foodLocked[c.id]).toBe(8.47);
    expect(r.patch.foodPaidFrom[c.id]).toBeUndefined();
    expect(sumC(r.patch.foodLocked, [a.id, b.id])).toBe(12378 - 847);
    // The record covers the kept line too.
    expect(r.record.lineIds.sort()).toEqual([...run].sort());
    // What she spent on the run is the party part, the typed line counted once.
    const after = { ...ev, ...r.patch, foodGot: { [a.id]: true, [b.id]: true, [c.id]: true } };
    expect(shoppingSpent(after, planOf(after)).total).toBe(123.78);
  });
  test('the shares follow the estimates, to the cent; the largest line takes the rounding', () => {
    const plan = planOf(bought);
    const r = receiptSave(bought, plan, { id: 'rc-1', store: 'Grocery', at: 'x', total: 100.01, lineIds: run });
    const w = run.map((id) => shoppingLineCost(plan.list.find((i) => i.id === id)));
    const sum = w.reduce((t, x) => t + x, 0);
    const big = w.indexOf(Math.max(...w));
    run.forEach((id, i) => { if (i !== big) expect(cents(r.patch.foodLocked[id])).toBe(Math.floor((10001 * w[i]) / sum)); });
    expect(sumC(r.patch.foodLocked, run)).toBe(10001);
  });
  test('a receipt that is all not-for-the-party is refused in plain words', () => {
    const r = receiptSave(bought, planOf(bought), { id: 'rc-1', store: 'Grocery', at: 'x', total: 20, notForParty: 20, lineIds: run });
    expect(r.ok).toBe(false);
    expect(r.refused).toMatch(/\$20/);
    expect(r.refused).not.toMatch(/error|invalid/i);
    expect(r.patch).toBeUndefined();
  });
  test('R6: a party part below what she already typed is refused, naming both amounts', () => {
    const ev = { ...bought, foodLocked: { [c.id]: 30 }, foodReal: { [c.id]: true } };
    const r = receiptSave(ev, planOf(ev), { id: 'rc-1', store: 'Grocery', at: 'x', total: 40, notForParty: 15, lineIds: run });
    expect(r.ok).toBe(false);
    expect(r.refused).toMatch(/\$25/);
    expect(r.refused).toMatch(/\$30/);
  });
  test('R6: nothing bought on the run means nothing to share, and nothing is saved', () => {
    const r = receiptSave(PLAN, planOf(PLAN), { id: 'rc-1', store: 'Grocery', at: 'x', total: 40, lineIds: run });
    expect(r.ok).toBe(false);
    expect(r.empty).toBe(true);
  });
});

describe('a saved receipt can be edited and deleted', () => {
  const plan = planOf(bought);
  const first = receiptSave(bought, plan, { id: 'rc-1', store: 'Grocery', at: '2026-12-05T15:00:00.000Z', total: 60, lineIds: run });
  const saved = { ...bought, ...first.patch };

  test('Edit re-shares the new total across the same lines and keeps the record’s day', () => {
    const r = receiptSave(saved, planOf(saved), { id: 'rc-1', store: 'Grocery', at: 'later', total: 90, notForParty: 10, lineIds: foodReceiptsOf(saved)[0].lineIds });
    expect(r.ok).toBe(true);
    expect(sumC(r.patch.foodLocked, run)).toBe(8000);
    expect(r.patch.foodReceipts).toHaveLength(1);
    expect(r.patch.foodReceipts[0]).toMatchObject({ id: 'rc-1', at: '2026-12-05T15:00:00.000Z', total: 90, notForParty: 10 });
  });
  test('Edit ignores the receipt’s own earlier shares (they are not “typed”)', () => {
    const r = receiptSave(saved, planOf(saved), { id: 'rc-1', store: 'Grocery', at: 'x', total: 30, lineIds: run });
    expect(r.ok).toBe(true);
    expect(sumC(r.patch.foodLocked, run)).toBe(3000);
  });
  test('Delete puts the lines it priced back to their estimates and drops the record', () => {
    const r = receiptDelete(saved, 'rc-1');
    expect(r.n).toBe(3);
    expect(r.patch.foodReceipts).toEqual([]);
    for (const id of run) {
      expect(r.patch.foodLocked[id]).toBeUndefined();
      expect(r.patch.foodReal[id]).toBeUndefined();
      expect(r.patch.foodPaidFrom[id]).toBeUndefined();
    }
  });
  test('Delete keeps a price she typed after saving', () => {
    const typed = { ...saved, foodLocked: { ...saved.foodLocked, [a.id]: 12 }, foodPaidFrom: (() => { const m = { ...saved.foodPaidFrom }; delete m[a.id]; return m; })() };
    const r = receiptDelete(typed, 'rc-1');
    expect(r.n).toBe(2);
    expect(r.patch.foodLocked[a.id]).toBe(12);
    expect(r.patch.foodReal[a.id]).toBe(true);
  });
  test('a line is on one receipt: a second receipt leaves the first one’s lines alone', () => {
    const ev = { ...saved, foodGot: { ...saved.foodGot } };
    const r = receiptSave(ev, planOf(ev), { id: 'rc-2', store: 'Butcher', at: 'x', total: 25, lineIds: [...run, d.id] });
    expect(r.ok).toBe(true);
    expect(r.ids).toEqual([d.id]);
    expect(r.patch.foodLocked[d.id]).toBe(25);
    expect(sumC(r.patch.foodLocked, run)).toBe(6000);
    expect(r.record.lineIds).toEqual([d.id]);
    expect(r.patch.foodReceipts.map((x) => x.id)).toEqual(['rc-1', 'rc-2']);
  });
  test('receiptFor finds the receipt that covers a run', () => {
    expect(receiptFor(saved, run).id).toBe('rc-1');
    expect(receiptFor(saved, [d.id])).toBeNull();
  });
});

describe('the list’s own receipt box writes the same record', () => {
  test('receiptSplit with no run still shares across every bought line (unchanged)', () => {
    const r = receiptSplit(bought, planOf(bought), 80);
    expect(r.ids.sort()).toEqual([a.id, b.id, c.id, d.id].sort());
  });
  test('receiptLines can be scoped to a run, and leaves out lines on another receipt', () => {
    const first = receiptSave(bought, planOf(bought), { id: 'rc-1', store: 'Grocery', at: 'x', total: 60, lineIds: run });
    const saved = { ...bought, ...first.patch };
    expect(receiptLines(bought, planOf(bought), { lineIds: run }).lines.map((i) => i.id).sort()).toEqual([...run].sort());
    expect(receiptLines(saved, planOf(saved)).lines.map((i) => i.id)).toEqual([d.id]);
    expect(receiptLines(saved, planOf(saved)).typed).toBe(0);
  });
});

describe('a receipt records what happened, so a copied plan starts without it', () => {
  test('duplicateEvent drops foodReceipts', () => {
    const copy = duplicateEvent({ ...PLAN, foodReceipts: [{ id: 'rc-1', store: 'Grocery', at: 'x', total: 5, notForParty: 0, lineIds: [] }] }, { id: 'new', now: '2026-12-05T00:00:00.000Z' });
    expect(copy.foodReceipts).toBeUndefined();
  });
});
