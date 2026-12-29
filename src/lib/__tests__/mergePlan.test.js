// ─── TWO DEVICES, ONE PLAN: CHANGES COMBINE PER ITEM (owner decision 7, 12/5/2026) ─
// A refused save asked "Keep mine" / "Use the newer version" for the whole
// plan, and foodGot is one map, so either choice dropped one person's checks.
// lib/mergePlan is the one three-way merge: base (the account's version this
// device's edit was made on), mine (this device's copy), theirs (the account's
// copy now). Made-up plans only.
import { mergePlan, resolvePaidConflict, keepMyReplies, settlePaidConflicts } from '../mergePlan';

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

// ─── Review of #492 (12/5/2026): every case below lost data or overwrote silently ─
describe('mergePlan: the review of #492', () => {
  test('F1 an estimate pick on one device and a Paid amount on the other: Paid wins, the estimate never becomes Paid', () => {
    const base = plan();
    const mine = plan({ foodLocked: { chips: 15 }, foodReal: { chips: false } });
    const theirs = plan({ foodLocked: { chips: 11 }, foodReal: { chips: true } });
    for (const [a, b] of [[mine, theirs], [theirs, mine]]) {
      const { plan: out, conflicts, collisions } = mergePlan(base, a, b);
      expect(out.foodLocked.chips).toBe(11);
      expect(out.foodReal.chips).toBe(true);
      expect(conflicts).toEqual([]);
      expect(collisions).toEqual([]);
    }
  });

  test('F1b a Paid amount cleared here is not revived; the same Paid there stays cleared', () => {
    const base = plan({ foodLocked: { chips: 11 }, foodReal: { chips: true } });
    const out = mergePlan(base, plan(), plan({ ...base, foodGot: { salsa: true } })).plan;
    expect('chips' in out.foodLocked).toBe(false);
    expect('chips' in out.foodReal).toBe(false);
  });

  test('8c two Paid amounts over an older Paid figure: the item counts at its estimate, not the old figure', () => {
    const base = plan({ foodLocked: { cake: 10 }, foodReal: { cake: true } });
    const { plan: out, conflicts } = mergePlan(base,
      plan({ foodLocked: { cake: 12.4 }, foodReal: { cake: true } }),
      plan({ foodLocked: { cake: 11 }, foodReal: { cake: true } }));
    expect(conflicts).toEqual([{ kind: 'paid', itemId: 'cake', amounts: [12.4, 11] }]);
    expect('cake' in out.foodLocked).toBe(false);
    expect('cake' in out.foodReal).toBe(false);
  });

  test('F2 one guest row without an id: the rows with ids still merge per guest, and the row is kept once', () => {
    const g = [{ id: 'g1', name: 'Avery' }, { name: 'Legacy Row' }];
    const base = plan({ guests: g });
    const mine = plan({ guests: [{ id: 'g1', name: 'Avery Stone' }, { name: 'Legacy Row' }] });
    const theirs = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Yes', meal: 'Fish' }, { name: 'Legacy Row' }] });
    const { plan: out, collisions } = mergePlan(base, mine, theirs);
    expect(out.guests).toEqual([{ id: 'g1', name: 'Avery Stone', rsvp: 'Yes', meal: 'Fish' }, { name: 'Legacy Row' }]);
    expect(collisions).toEqual([]);
  });

  test('F2 rows without ids added on each device are both kept; one removed on one device and kept on the other goes', () => {
    const base = plan({ guests: [{ name: 'Old Row' }] });
    const mine = plan({ guests: [{ name: 'Mine Row' }] });                       // removed Old Row, added Mine Row
    const theirs = plan({ guests: [{ name: 'Old Row' }, { name: 'Their Row' }] });
    expect(mergePlan(base, mine, theirs).plan.guests).toEqual([{ name: 'Mine Row' }, { name: 'Their Row' }]);
  });

  test('F2b a repeated id on one device: no row of either side is lost', () => {
    const base = plan();
    const mine = plan({ guests: [{ id: 'g1', name: 'Avery' }, { id: 'g2', name: 'New' }] });
    const theirs = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Yes' }, { id: 'g-rsvp-x', name: 'Kim', rsvp: 'Yes' }, { id: 'g-rsvp-x', name: 'Kim', rsvp: 'Yes' }] });
    const out = mergePlan(base, mine, theirs).plan.guests;
    expect(out.find((x) => x.id === 'g1')).toEqual({ id: 'g1', name: 'Avery', rsvp: 'Yes' });
    expect(out.filter((x) => x.name === 'Kim')).toHaveLength(2);
    expect(out.some((x) => x.id === 'g2')).toBe(true);
  });

  test('F3 lists of plain values: additions from both devices are kept; a removal applies when the other still has it', () => {
    const base = plan({ helperLinkIds: ['a', 'x'], briefSharedVendorIds: ['v1'], dateOptions: ['2027-05-01'] });
    const mine = plan({ helperLinkIds: ['a', 'b'], briefSharedVendorIds: ['v1', 'v2'], dateOptions: ['2027-05-01', '2027-05-08'] });
    const theirs = plan({ helperLinkIds: ['a', 'x', 'c'], briefSharedVendorIds: [], dateOptions: ['2027-05-01', '2027-05-15'] });
    const { plan: out, collisions } = mergePlan(base, mine, theirs);
    expect(out.helperLinkIds).toEqual(['a', 'b', 'c']);
    expect(out.briefSharedVendorIds).toEqual(['v2']);
    expect(out.dateOptions).toEqual(['2027-05-01', '2027-05-08', '2027-05-15']);
    expect(collisions).toEqual([]);
  });

  test('F4 a guest reply changed on both devices takes the other device\'s value, and is reported with both values', () => {
    const base = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: '' }] });
    const r = mergePlan(base, plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Maybe' }] }), plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'No' }] }));
    expect(r.plan.guests[0].rsvp).toBe('No');
    expect(r.replies).toEqual([{ guestId: 'g1', name: 'Avery', field: 'rsvp', mine: 'Maybe', theirs: 'No' }]);
    expect(r.collisions).toEqual([]);
  });

  test('F5 only real check maps keep true: plusOne is a reply, not a check', () => {
    const base = plan({ guests: [{ id: 'g1', name: 'Avery', plusOne: null }] });
    const r = mergePlan(base, plan({ guests: [{ id: 'g1', name: 'Avery', plusOne: true }] }), plan({ guests: [{ id: 'g1', name: 'Avery', plusOne: false }] }));
    expect(r.plan.guests[0].plusOne).toBe(false);
    expect(r.replies).toEqual([{ guestId: 'g1', name: 'Avery', field: 'plusOne', mine: true, theirs: false }]);
  });

  test('F5b any other yes/no both devices set differently is a collision (this device kept), not a check', () => {
    const base = plan({ vendors: [{ id: 'v1', name: 'DJ' }] });
    const r = mergePlan(base, plan({ vendors: [{ id: 'v1', name: 'DJ', depositPaid: false }], foodSkip: { ice: true } }),
      plan({ vendors: [{ id: 'v1', name: 'DJ', depositPaid: true }], foodSkip: { ice: false } }));
    expect(r.plan.vendors[0].depositPaid).toBe(false);
    expect(r.plan.foodSkip.ice).toBe(true);
    expect(r.collisions.sort()).toEqual(['foodSkip.ice', 'vendors.v1.depositPaid']);
    expect(r.replies).toEqual([]);
  });

  test('a checklist step ticked on one device and reopened on the other, neither in the base: the tick stays', () => {
    const base = plan({ timeline: [{ id: 'pbt-1', task: 'Order the cake' }] });
    const r = mergePlan(base, plan({ timeline: [{ id: 'pbt-1', task: 'Order the cake', done: true }] }), plan({ timeline: [{ id: 'pbt-1', task: 'Order the cake', done: false }] }));
    expect(r.plan.timeline[0].done).toBe(true);
    expect(r.collisions).toEqual([]);
  });

  test('F7 an entry deleted on one device and changed on the other is kept, and said (a collision)', () => {
    const base = plan({ vendors: [{ id: 'v1', name: 'DJ' }, { id: 'v2', name: 'Cake' }] });
    const mine = plan({ vendors: [{ id: 'v2', name: 'Cake' }] });
    const theirs = plan({ vendors: [{ id: 'v1', name: 'DJ', status: 'contacted' }, { id: 'v2', name: 'Cake' }] });
    const r = mergePlan(base, mine, theirs);
    expect(r.plan.vendors.map((v) => v.id)).toEqual(['v1', 'v2']);
    expect(r.collisions).toEqual(['vendors.v1']);
  });

  test('a list of plain values that is not a named set (a position) is one value, and a collision', () => {
    const base = plan({ doorPos: [1, 2] });
    const r = mergePlan(base, plan({ doorPos: [3, 4] }), plan({ doorPos: [5, 6] }));
    expect(r.plan.doorPos).toEqual([3, 4]);
    expect(r.collisions).toEqual(['doorPos']);
  });

  test('"Keep $X" clears the conflict and records what she paid', () => {
    const ev = plan({ foodLocked: {}, foodReal: {}, foodPaidFrom: { cake: 'receipt-1' }, paidConflicts: { cake: { amounts: [12.4, 11] }, pie: { amounts: [3, 4] } } });
    expect(resolvePaidConflict(ev, 'cake', 11)).toEqual({
      foodLocked: { cake: 11 }, foodReal: { cake: true }, foodPaidFrom: {}, foodGot: { cake: true }, paidConflicts: { pie: { amounts: [3, 4] } },
      statusBasis: { 'shopLocked:cake': expect.objectContaining({ basis: 'host_claim' }), 'shopGot:cake': expect.objectContaining({ basis: 'host_claim' }) },
    });
  });
});

describe('mergePlan: the second review of #492', () => {
  test('N1 a repeated id is matched by id and position: a rename here and a doubled row there do not multiply, and it is said', () => {
    const base = plan({ guests: [{ id: 'g1', name: 'Avery' }] });
    const mine = plan({ guests: [{ id: 'g1', name: 'Avery Stone' }] });
    const theirs = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Yes' }, { id: 'g1', name: 'Avery', rsvp: 'Yes' }] });
    const r = mergePlan(base, mine, theirs);
    expect(r.plan.guests).toHaveLength(2);
    expect(r.plan.guests[0]).toEqual({ id: 'g1', name: 'Avery Stone', rsvp: 'Yes' });
    expect(r.collisions).toContain('guests.g1');
  });

  test('N1b rows sharing a repeated id pair by position within that id', () => {
    const base = plan({ guests: [{ id: 'g1', name: 'A' }, { id: 'g1', name: 'B' }] });
    const mine = plan({ guests: [{ id: 'g1', name: 'A' }, { id: 'g1', name: 'B', rsvp: 'Yes' }] });
    const theirs = plan({ guests: [{ id: 'g1', name: 'A', meal: 'Fish' }, { id: 'g1', name: 'B' }] });
    const r = mergePlan(base, mine, theirs);
    expect(r.plan.guests).toEqual([{ id: 'g1', name: 'A', meal: 'Fish' }, { id: 'g1', name: 'B', rsvp: 'Yes' }]);
    expect(r.collisions).toEqual(['guests']);   // matched by order, a guess: said
  });

  test('N2 a row without an id edited on both devices stays one row, merged field by field', () => {
    const base = plan({ timeline: [{ text: 'Buy ice', done: false }] });
    const r = mergePlan(base, plan({ timeline: [{ text: 'Buy ice', done: true }] }), plan({ timeline: [{ text: 'Buy 2 bags ice', done: false }] }));
    expect(r.plan.timeline).toEqual([{ text: 'Buy 2 bags ice', done: true }]);
    expect(r.collisions).toEqual(['timeline']);   // paired by order and changed on both sides: said (R2)
  });

  test('N2 the same field of a row without an id changed on both devices: one row, and a collision', () => {
    const base = plan({ timeline: [{ text: 'Buy ice' }, { text: 'Chill wine' }] });
    const r = mergePlan(base, plan({ timeline: [{ text: 'Buy ice' }, { text: 'Chill the wine' }] }), plan({ timeline: [{ text: 'Buy ice' }, { text: 'Chill white wine' }] }));
    expect(r.plan.timeline).toEqual([{ text: 'Buy ice' }, { text: 'Chill the wine' }]);
    expect(r.collisions.sort()).toEqual(['timeline', 'timeline.1.text']);
  });

  test('N2b a row without an id edited here and removed there is kept, and said', () => {
    const r = mergePlan(plan({ timeline: [{ text: 'x' }] }), plan({ timeline: [{ text: 'x', done: true }] }), plan({ timeline: [] }));
    expect(r.plan.timeline).toEqual([{ text: 'x', done: true }]);
    expect(r.collisions).toEqual(['timeline.0']);
  });

  test('N8 rows without ids reordered here, one of two copies removed there', () => {
    const A = { t: 'a' }; const B = { t: 'b' };
    expect(mergePlan(plan({ timeline: [A, A, B] }), plan({ timeline: [B, A, A] }), plan({ timeline: [A, B] })).plan.timeline).toEqual([B, A]);
  });

  test('N3 a Paid amount changed here and cleared there: this device kept, and said', () => {
    const base = plan({ foodLocked: { c: 10 }, foodReal: { c: true } });
    const r = mergePlan(base, plan({ foodLocked: { c: 12 }, foodReal: { c: true } }), plan());
    expect(r.plan.foodLocked.c).toBe(12);
    expect(r.collisions).toEqual(['foodLocked.c']);
  });

  test('N5 an item back at its estimate after two Paid amounts keeps no receipt mark', () => {
    const base = plan({ foodLocked: { c: 9 }, foodReal: { c: false } });
    const r = mergePlan(base, plan({ foodLocked: { c: 12 }, foodReal: { c: true } }), plan({ foodLocked: { c: 11 }, foodReal: { c: true }, foodPaidFrom: { c: 'receipt' } }));
    expect(r.plan.foodLocked.c).toBe(9);
    expect('c' in r.plan.foodPaidFrom).toBe(false);
  });

  test('N6 any price entered on the item settles its two-price ask; other items keep theirs', () => {
    const ev = plan({ foodLocked: {}, foodReal: {}, paidConflicts: { c: { amounts: [12, 11] }, d: { amounts: [3, 4] } } });
    expect(settlePaidConflicts(ev, { foodLocked: { c: 13 }, foodReal: { c: true } }).paidConflicts).toEqual({ d: { amounts: [3, 4] } });
    expect(settlePaidConflicts(ev, { foodLocked: { c: 8 }, foodReal: { c: false } }).paidConflicts).toEqual({ d: { amounts: [3, 4] } });
    expect(settlePaidConflicts(ev, { name: 'x' })).toEqual({ name: 'x' });
    expect(settlePaidConflicts(ev, { foodLocked: { e: 1 } }).paidConflicts).toBeUndefined();
  });

  test('N7 two devices answering one two-price ask differently ask again', () => {
    const base = plan({ paidConflicts: { c: { amounts: [12, 11] } } });
    const a = { ...base, ...resolvePaidConflict(base, 'c', 12) };
    const b = { ...base, ...resolvePaidConflict(base, 'c', 11) };
    const r = mergePlan(base, a, b);
    expect(r.conflicts).toEqual([{ kind: 'paid', itemId: 'c', amounts: [12, 11] }]);
    expect(r.plan.paidConflicts).toEqual({ c: { amounts: [12, 11] } });
  });

  test('"Use mine" puts back her values for the replies both devices changed', () => {
    const ev = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'No', meal: 'Fish' }, { id: 'g2', name: 'Blake' }] });
    const r = keepMyReplies(ev, [{ guestId: 'g1', field: 'rsvp', mine: 'Maybe', theirs: 'No' }, { guestId: 'g1', field: 'meal', mine: null, theirs: 'Fish' }]);
    expect(r.patch).toEqual({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Maybe' }, { id: 'g2', name: 'Blake' }] });
    expect(r.skipped).toEqual([]);
  });
});

describe('mergePlan: the third review of #492', () => {
  test('R5 "Use mine" never overwrites a reply that landed after the notice', () => {
    const replies = [{ guestId: 'g1', name: 'Avery', field: 'rsvp', mine: 'Maybe', theirs: 'No' }];
    const later = plan({ guests: [{ id: 'g1', name: 'Avery', rsvp: 'Yes' }] });
    const r = keepMyReplies(later, replies);
    expect(r.patch.guests[0].rsvp).toBe('Yes');
    expect(r.skipped).toEqual(replies);
  });

  test('R1 rows without ids edited and reordered: paired by order, kept, and said', () => {
    const A = { text: 'Ice', done: false }; const B = { text: 'Cake', done: false };
    const r = mergePlan(plan({ timeline: [A, B] }),
      plan({ timeline: [{ text: 'Cake!', done: false }, { text: 'Ice', done: true, who: 'Sam' }] }),
      plan({ timeline: [{ text: 'Ice', done: false, who: 'Jo' }, B] }));
    expect(r.plan.timeline).toHaveLength(2);
    expect(r.collisions).toContain('timeline');
  });

  test('R2 one row without an id paired by order and changed on both sides: kept, and said', () => {
    const r = mergePlan(plan({ timeline: [{ text: 'Ice' }] }), plan({ timeline: [{ text: 'Balloons' }] }), plan({ timeline: [{ text: 'Ice', done: true }] }));
    expect(r.plan.timeline).toEqual([{ text: 'Balloons', done: true }]);
    expect(r.collisions).toEqual(['timeline']);
  });

  test('R2b one row without an id paired by order and changed on one side only: silent', () => {
    const r = mergePlan(plan({ timeline: [{ text: 'Ice' }, { text: 'Cake' }] }), plan({ timeline: [{ text: 'Balloons' }, { text: 'Cake' }] }),
      plan({ timeline: [{ text: 'Ice' }, { text: 'Cake' }, { text: 'Plates' }] }));
    expect(r.plan.timeline).toEqual([{ text: 'Balloons' }, { text: 'Cake' }, { text: 'Plates' }]);
    expect(r.collisions).toEqual([]);
  });

  test('R4 rows sharing a repeated id, the same count, reordered and edited: kept, and said', () => {
    const r = mergePlan(plan({ guests: [{ id: 'g', name: 'A' }, { id: 'g', name: 'B' }] }),
      plan({ guests: [{ id: 'g', name: 'B2' }, { id: 'g', name: 'A' }] }),
      plan({ guests: [{ id: 'g', name: 'A', rsvp: 'Yes' }, { id: 'g', name: 'B' }] }));
    expect(r.plan.guests).toHaveLength(2);
    expect(r.collisions).toContain('guests');
  });
});
