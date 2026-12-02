// THE SOURCED BUDGET COUNTS WHAT IS SHOWN (12/1/2026, from the drinks work).
//
// sourcedBudget() read every priced, cited purchase and ignored its
// whenChoice. An essential line gated to one pick (Watch Party's dry-party
// soda, shown only with "Dry / family-friendly") was counted in the
// "essentials" step of every event, whatever the host picked. The shopping
// list, the food plan and the buy-tasks all gate a line through
// choiceShown(); the budget now reads the same gate.
//
// The oracle, across ALL_PLAYBOOKS: the essentials step holds exactly the
// essential lines that are priced, cited AND shown (choiceShown) for the
// event, and its total is their sum. Checked for the default picks, and again
// with, for each gated essential line, one pick that shows it.
import { sourcedBudget, ALL_PLAYBOOKS, choiceShown, governedPurchase, purchaseCostProvenance } from '../playbooks';

const AS_OF = new Date('2026-09-01T12:00:00Z');
const GUESTS = 20;

// Priced and cited: the lines sourcedBudget counts at all (uncited lines are
// only named as left out; a line priced with another has no band of its own).
const countable = (pb, raw) => {
  const p = governedPurchase(pb, raw);
  const r = Array.isArray(p.unitCostRange) ? p.unitCostRange : null;
  if (!r || !(Number(r[1]) > 0)) return null;
  const cp = purchaseCostProvenance(pb, p) || {};
  if (cp.verificationStatus !== 'cited' || !(Array.isArray(cp.sources) && cp.sources.length)) return null;
  return p;
};

// One pick that turns a gate on: the first `in` answer, or the first authored
// option a `not` gate leaves standing. Arrays need every gate; `any` takes its
// first branch.
const picksToShow = (pb, gate, into = {}) => {
  if (!gate) return into;
  if (Array.isArray(gate)) { gate.forEach((g) => picksToShow(pb, g, into)); return into; }
  if (Array.isArray(gate.any)) return picksToShow(pb, gate.any[0], into);
  if (!gate.id) return into;
  if (Array.isArray(gate.in) && gate.in.length) { into[gate.id] = gate.in[0]; return into; }
  if (Array.isArray(gate.not)) {
    const dec = (pb.decisions || []).find((d) => d.id === gate.id);
    const opts = ((dec && dec.options) || []).map((o) => (o && typeof o === 'object' ? (o.label || o.value) : o)).filter(Boolean);
    const ok = opts.find((o) => !gate.not.includes(o));
    if (ok) into[gate.id] = ok;
  }
  return into;
};

const eventFor = (pb, foodChoices) => ({ type: pb.type, guestEstimate: GUESTS, guestMode: 'count', ...(foodChoices ? { foodChoices } : {}) });

const expectEssentialsAreTheShownLines = (pb, ev, where) => {
  const b = sourcedBudget(ev, AS_OF);
  const shown = pb.purchases
    .map((raw) => countable(pb, raw))
    .filter((p) => p && p.essential && choiceShown(ev, p.whenChoice))
    .map((p) => p.id).sort();
  if (!b) { expect(shown).toEqual([]); return; }
  const ess = b.steps.find((s) => s.key === 'essentials');
  const ids = ess.adds.map((l) => l.id).sort();
  expect(ids).toEqual(shown);
  const low = ess.adds.reduce((s, l) => s + l.low, 0);
  const high = ess.adds.reduce((s, l) => s + l.high, 0);
  expect(ess.low).toBeCloseTo(low, 6);
  expect(ess.high).toBeCloseTo(high, 6);
  // No step counts a hidden line, essential or not.
  const hiddenCounted = b.steps.flatMap((st) => st.adds).filter((l) => {
    const p = pb.purchases.find((x) => x.id === l.id);
    return !choiceShown(ev, p && p.whenChoice);
  }).map((l) => l.id);
  expect(hiddenCounted).toEqual([]);
};

describe.each(ALL_PLAYBOOKS.map((pb) => [pb.type, pb]))('%s', (_type, pb) => {
  test('default picks: the essentials are exactly the shown essential lines', () => {
    expectEssentialsAreTheShownLines(pb, eventFor(pb), `${pb.type} (default picks)`);
  });
  const gated = (pb.purchases || []).filter((raw) => raw.whenChoice && raw.essential && countable(pb, raw));
  if (gated.length) {
    test.each(gated.map((g) => [g.id, g]))('with a pick that shows %s, it is counted, and only what is shown', (_id, g) => {
      const foodChoices = picksToShow(pb, g.whenChoice);
      const ev = eventFor(pb, foodChoices);
      expect(choiceShown(ev, g.whenChoice)).toBe(true);
      expectEssentialsAreTheShownLines(pb, ev, `${pb.type} with ${JSON.stringify(foodChoices)}`);
    });
  }
});

test('the reported case: Watch Party counts the dry-party soda only for a dry party', () => {
  const pb = ALL_PLAYBOOKS.find((p) => p.type === 'Watch Party');
  const dry = (pb.purchases || []).filter((p) => p.essential && p.whenChoice && JSON.stringify(p.whenChoice).includes('Dry / family-friendly') && countable(pb, p));
  expect(dry.length).toBeGreaterThan(0);
  const ids = (ev) => ((sourcedBudget(ev, AS_OF) || { steps: [] }).steps.find((s) => s.key === 'essentials') || { adds: [] }).adds.map((l) => l.id);
  const byDefault = ids(eventFor(pb));
  for (const p of dry) expect(byDefault).not.toContain(p.id);
  const forDry = ids(eventFor(pb, picksToShow(pb, dry[0].whenChoice)));
  expect(forDry).toContain(dry[0].id);
});
