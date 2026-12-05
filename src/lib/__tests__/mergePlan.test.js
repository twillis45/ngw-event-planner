// ─── TWO DEVICES, ONE PLAN: CHANGES COMBINE PER ITEM (owner decision 7, 12/5/2026) ─
// A refused save asked "Keep mine" / "Use the newer version" for the whole
// plan, and foodGot is one map, so either choice dropped one person's checks.
// lib/mergePlan is the one three-way merge: base (the account's version this
// device's edit was made on), mine (this device's copy), theirs (the account's
// copy now). Made-up plans only.
import { mergePlan } from '../mergePlan';

const plan = (extra = {}) => ({
  id: 'ev-merge', name: 'Supper at ours', type: 'Dinner Party', date: '2027-05-01',
  guestMode: 'list', foodGot: {}, foodLocked: {}, foodReal: {}, foodPaidFrom: {},
  guests: [
    { id: 'g1', name: 'Avery Stone', email: 'avery@example.com' },
    { id: 'g2', name: 'Blake Rivera', phone: '555-0101' },
  ],
  ...extra,
});

describe('mergePlan: changes from two devices combine per item', () => {
  test('two devices checking different items keep both checks', () => {
    const base = plan();
    const mine = plan({ foodGot: { chips: true } });
    const theirs = plan({ foodGot: { salsa: true } });
    const { plan: out, conflicts } = mergePlan(base, mine, theirs);
    expect(out.foodGot).toEqual({ chips: true, salsa: true });
    expect(conflicts).toEqual([]);
  });

  test('an uncheck newer than the check (the check is in the base) wins', () => {
    const base = plan({ foodGot: { chips: true } });
    const mine = plan({ foodGot: { chips: false } });     // this device put it back
    const theirs = plan({ foodGot: { chips: true, salsa: true } });
    expect(mergePlan(base, mine, theirs).plan.foodGot).toEqual({ chips: false, salsa: true });
    // …from either side.
    expect(mergePlan(base, theirs, mine).plan.foodGot).toEqual({ chips: false, salsa: true });
  });

  test('one checks while the other unchecks the same item: a check is a check', () => {
    // Neither side's change is in the base, so neither is known to be newer.
    const base = plan();
    const mine = plan({ foodGot: { chips: true } });
    const theirs = plan({ foodGot: { chips: false } });   // checked, then put back, there
    expect(mergePlan(base, mine, theirs).plan.foodGot.chips).toBe(true);
    expect(mergePlan(base, theirs, mine).plan.foodGot.chips).toBe(true);
  });

  test('two different Paid amounts on one item: a conflict is recorded and nothing is lost', () => {
    // The base holds an estimate pick (foodReal false): that is what keeps counting.
    const base = plan({ foodGot: { cake: true }, foodLocked: { cake: 15 }, foodReal: { cake: false } });
    const mine = plan({ foodGot: { cake: true }, foodLocked: { cake: 12.4 }, foodReal: { cake: true } });
    const theirs = plan({ foodGot: { cake: true }, foodLocked: { cake: 11 }, foodReal: { cake: true } });
    const { plan: out, conflicts } = mergePlan(base, mine, theirs);
    expect(conflicts).toEqual([{ kind: 'paid', itemId: 'cake', amounts: [12.4, 11] }]);
    expect(out.paidConflicts).toEqual({ cake: { amounts: [12.4, 11] } });
    // The estimate keeps counting until she picks one.
    expect(out.foodLocked.cake).toBe(15);
    expect(out.foodReal.cake).toBe(false);
    expect(out.foodGot.cake).toBe(true);
  });

  test('two different Paid amounts with no estimate in the base: no figure is asserted', () => {
    const base = plan();
    const mine = plan({ foodLocked: { cake: 12.4 }, foodReal: { cake: true } });
    const theirs = plan({ foodLocked: { cake: 11 }, foodReal: { cake: true } });
    const { plan: out, conflicts } = mergePlan(base, mine, theirs);
    expect(conflicts).toHaveLength(1);
    expect('cake' in out.foodLocked).toBe(false);
    expect('cake' in out.foodReal).toBe(false);
    expect(out.paidConflicts.cake.amounts).toEqual([12.4, 11]);
  });

  test('the same Paid amount typed on both devices is no conflict', () => {
    const base = plan();
    const both = plan({ foodLocked: { cake: 12.4 }, foodReal: { cake: true } });
    const { plan: out, conflicts } = mergePlan(base, both, plan({ ...both, foodGot: { chips: true } }));
    expect(conflicts).toEqual([]);
    expect(out.foodLocked.cake).toBe(12.4);
    expect(out.paidConflicts).toBeUndefined();
  });

  test('a guest reply on one device and a name change on the other both stay', () => {
    const base = plan();
    const mine = plan({ guests: [{ ...base.guests[0], rsvp: 'yes', replied: '2026-12-05' }, base.guests[1]] });
    const theirs = plan({ guests: [{ ...base.guests[0], name: 'Avery Stone-Lee' }, base.guests[1]] });
    const { plan: out } = mergePlan(base, mine, theirs);
    expect(out.guests).toEqual([
      { id: 'g1', name: 'Avery Stone-Lee', email: 'avery@example.com', rsvp: 'yes', replied: '2026-12-05' },
      { id: 'g2', name: 'Blake Rivera', phone: '555-0101' },
    ]);
  });

  test('guests added on each device both arrive; a guest removed on one device and untouched on the other goes', () => {
    const base = plan();
    const mine = plan({ guests: [base.guests[0], { id: 'g3', name: 'Casey Moore' }] });          // removed g2, added g3
    const theirs = plan({ guests: [...base.guests, { id: 'g4', name: 'Drew Park' }] });            // added g4
    expect(mergePlan(base, mine, theirs).plan.guests.map((g) => g.id)).toEqual(['g1', 'g3', 'g4']);
  });

  test('a guest removed on one device but edited on the other is kept', () => {
    const base = plan();
    const mine = plan({ guests: [base.guests[0]] });
    const theirs = plan({ guests: [base.guests[0], { ...base.guests[1], rsvp: 'yes' }] });
    expect(mergePlan(base, mine, theirs).plan.guests.map((g) => g.id)).toEqual(['g1', 'g2']);
  });

  test('an offline queue of 4 checks merges with 2 remote checks', () => {
    const base = plan({ foodGot: { bread: true } });
    // Four checks made offline here, queued as one snapshot of the plan.
    const mine = plan({ foodGot: { bread: true, chips: true, salsa: true, limes: true, ice: true } });
    // Two made on the other device and already in the account.
    const theirs = plan({ foodGot: { bread: true, cake: true, candles: true } });
    const { plan: out, conflicts } = mergePlan(base, mine, theirs);
    expect(Object.keys(out.foodGot).sort()).toEqual(['bread', 'cake', 'candles', 'chips', 'ice', 'limes', 'salsa']);
    expect(Object.values(out.foodGot).every((v) => v === true)).toBe(true);
    expect(conflicts).toEqual([]);
  });

  test('scalars: the changed side is kept; two real changes go to the last writer (this device)', () => {
    const base = plan({ venue: 'The Old Room', guestCount: 20 });
    const mine = plan({ venue: 'The Old Room', guestCount: 24 });
    const theirs = plan({ venue: 'The New Terrace', guestCount: 20 });
    expect(mergePlan(base, mine, theirs).plan).toMatchObject({ venue: 'The New Terrace', guestCount: 24 });
    const both = mergePlan(base, plan({ venue: 'Here' }), plan({ venue: 'There' })).plan;
    expect(both.venue).toBe('Here');
  });

  test('a field both devices really changed is reported as a collision; checks, maps and recounts are not', () => {
    const base = plan({ guestCount: 6, checklistCount: { done: 1, total: 9 } });
    const mine = plan({ guestCount: 7, foodGot: { chips: true }, checklistCount: { done: 2, total: 9 } });
    const theirs = plan({ guestCount: 9, foodGot: { salsa: true }, checklistCount: { done: 3, total: 9 } });
    const { plan: out, collisions } = mergePlan(base, mine, theirs);
    expect(collisions).toEqual(['guestCount']);
    expect(out.guestCount).toBe(7);
    expect(mergePlan(plan(), plan({ foodGot: { chips: true } }), plan({ foodGot: { chips: false } })).collisions).toEqual([]);
  });

  test('idempotent: merge(base, x, x) is x', () => {
    const base = plan();
    const x = plan({ foodGot: { chips: true }, foodLocked: { cake: 11 }, foodReal: { cake: true }, venue: 'Here',
      guests: [{ id: 'g1', name: 'Avery Stone', rsvp: 'yes' }] });
    const { plan: out, conflicts, collisions } = mergePlan(base, x, x);
    expect(out).toEqual(x);
    expect(conflicts).toEqual([]);
    expect(collisions).toEqual([]);
    // …and merging the result again changes nothing.
    expect(mergePlan(base, out, x).plan).toEqual(x);
  });

  test('no field that exists on either side is dropped', () => {
    const base = plan();
    const mine = plan({ rainPlan: { tent: true }, timeline: ['6:00 Doors'], helperLinkIds: ['h1'] });
    const theirs = plan({ sponsors: [{ id: 's1', name: 'Corner Bakery' }], recapNote: 'Lovely', dietCounts: { vegan: 2 } });
    const { plan: out } = mergePlan(base, mine, theirs);
    for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) expect(out).toHaveProperty(k);
    expect(out.rainPlan).toEqual({ tent: true });
    expect(out.sponsors).toEqual([{ id: 's1', name: 'Corner Bakery' }]);
    expect(out.dietCounts).toEqual({ vegan: 2 });
  });

  test('a field deleted on one device and untouched on the other is deleted', () => {
    const base = plan({ recapNote: 'Lovely' });
    const mine = plan();
    expect('recapNote' in mergePlan(base, mine, base).plan).toBe(false);
  });

  test('a field deleted on one device but changed on the other is kept', () => {
    const base = plan({ recapNote: 'Lovely' });
    expect(mergePlan(base, plan(), plan({ recapNote: 'Lovely, again' })).plan.recapNote).toBe('Lovely, again');
  });

  test('the inputs are never changed', () => {
    const base = plan(); const mine = plan({ foodGot: { chips: true } }); const theirs = plan({ foodGot: { salsa: true } });
    const copies = JSON.stringify([base, mine, theirs]);
    mergePlan(base, mine, theirs);
    expect(JSON.stringify([base, mine, theirs])).toBe(copies);
  });

  test('anything but three plans is a merge error (the caller falls back to asking)', () => {
    expect(() => mergePlan(null, plan(), plan())).toThrow();
    expect(() => mergePlan(plan(), plan(), undefined)).toThrow();
    expect(() => mergePlan(plan(), plan(), plan({ id: 'another-plan' }))).toThrow();
  });
});
