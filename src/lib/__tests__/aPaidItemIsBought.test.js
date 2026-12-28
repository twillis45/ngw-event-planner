// An amount she paid is proof she bought it (GALAXY-DIAG section 1, 12/28/2026). One write records both, and every count and total
// reads that one record. Estimates never tick. A tick with no amount is bought at its estimate, as before.
import fs from 'node:fs';
import path from 'node:path';
import { paidEdit, tickEdit, repairPaidTicks, shoppingSpent } from '../shoppingSpent';
import { shoppingBar } from '../shoppingPriceRule';
import { resolvePaidConflict } from '../mergePlan';
import { boughtMoney } from '../foodStepWhy';
import { playbookFoodPlan } from '../playbooks';

const EV = { id: 'e1', type: 'Brunch', date: '2027-05-01', guestEstimate: 12, guestCount: 12, guestCountSource: 'host' };
const plan = (ev) => playbookFoodPlan(ev);
const lines = () => plan(EV).list.filter((it) => !it.added && !it.friendBrings && !it.broughtByCommunity && !it.excludeFromFoodTotal && !it.skipped).slice(0, 4);
const paidFour = () => [50, 10, 12, 5].reduce((ev, amt, i) => ({ ...ev, ...paidEdit(ev, lines()[i], amt) }), EV);
const rows = (ev) => plan(ev).list.map((it) => ({ low: it.low, high: it.high, skipped: it.skipped, added: it.added, locked: it.locked,
  got: !!(ev.foodGot || {})[it.id], real: (ev.foodReal || {})[it.id] === true }));

test('typing an amount marks it paid and bought, and $0 counts', () => {
  const [a] = lines();
  const ev = { ...EV, ...paidEdit(EV, a, 0) };
  expect(ev.foodLocked[a.id]).toBe(0);
  expect(ev.foodReal[a.id]).toBe(true);
  expect(ev.foodGot[a.id]).toBe(true);
  expect({ ...EV, ...paidEdit({ ...EV, foodGot: { [a.id]: false } }, a, 3) }.foodGot[a.id]).toBe(true);
});

test('four amounts typed: the footer, the Food page, Your money and the items left agree', () => {
  const ev = paidFour();
  const fp = plan(ev);
  const bar = shoppingBar(ev, fp);
  expect([bar.bought, bar.paid]).toEqual([4, 77]);
  expect(fp.shoppingBought).toBe(4);
  expect(shoppingSpent(ev, fp).firm).toBe(77);
  expect(shoppingSpent(ev, fp).bought).toBe(4);
  expect(boughtMoney(rows(ev)).paid).toBe(77);
});

test('the Food page counts as paid only what is bought at her own figure', () => {
  const [a] = lines();
  const typical = { ...EV, foodLocked: { [a.id]: 20 }, foodReal: { [a.id]: false } };
  expect(boughtMoney(rows(typical)).paid).toBe(0);
});

test('the two-price answer records the tick too', () => {
  expect(resolvePaidConflict({ paidConflicts: { x: {} } }, 'x', 11).foodGot).toEqual({ x: true });
});

test('a tick with no amount is bought at its estimate; no estimate writer ticks', () => {
  const [a] = lines();
  const t = tickEdit(EV, [a.id], true);
  expect(t).toEqual({ foodGot: { [a.id]: true } });
});

test('unticking an item she paid by hand takes the amount out; a receipt-priced one is left as it was', () => {
  const [a, b] = lines();
  let ev = { ...EV, ...paidEdit(EV, a, 9) };
  ev = { ...ev, ...tickEdit(ev, [a.id], false) };
  expect([ev.foodGot[a.id], ev.foodLocked[a.id], ev.foodReal[a.id]]).toEqual([false, undefined, undefined]);
  const rec = { ...EV, foodGot: { [b.id]: true }, foodLocked: { [b.id]: 7 }, foodReal: { [b.id]: true }, foodPaidFrom: { [b.id]: 'receipt' } };
  expect(tickEdit(rec, [b.id], false)).toEqual({ foodGot: { [b.id]: false } });
});

test('an old plan is repaired once; an explicit untick is kept', () => {
  const [a, b, c] = lines();
  const old = { ...EV, foodLocked: { [a.id]: 9, [b.id]: 4, [c.id]: 6 }, foodReal: { [a.id]: true, [b.id]: true, [c.id]: false }, foodGot: { [b.id]: false } };
  const patch = repairPaidTicks(old);
  expect(patch).toEqual({ foodGot: { [a.id]: true, [b.id]: false } });
  expect(repairPaidTicks({ ...old, ...patch })).toBeNull();
  expect(repairPaidTicks(EV)).toBeNull();
});

test('only shoppingSpent.js writes an amount as paid', () => {
  const root = path.join(__dirname, '../../..');
  const writes = /foodReal\??:[^\n]{0,80}?\]:\s*true|\breal(?:Next)?\[[^\]\n]+\]\s*=\s*true/;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
  const bad = ['src/lib', 'src/guestsKit', 'hostv2/src'].flatMap((d) => walk(path.join(root, d)))
    .filter((f) => /\.(js|jsx|mjs)$/.test(f) && !f.endsWith('shoppingSpent.js') && !f.endsWith('.test.js') && writes.test(fs.readFileSync(f, 'utf8')));
  expect(bad.map((f) => path.relative(root, f))).toEqual([]);
});
