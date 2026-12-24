// DAYBEFORE-DIFM-1 — compression contract: honest counts of OPEN work, calm
// permission for settled work, first-undone deep links, no guest copy.

import { buildDayBeforePlan } from '../dayBefore';
import { playbookFoodPlan } from '../playbooks';
// LOCAL calendar dates, never toISOString() — that is UTC and slides a day
// wherever the two calendars disagree. Measured at TZ=Pacific/Kiritimati
// (UTC+14) on 2026-09-26; the engines were right, this fixture was a day off.
import { localISO } from '../dates';

// LOCAL date parts — toISOString() is UTC and drifts a day ahead of local
// between 8 PM and midnight Eastern, making the window tests time-of-day flaky.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

const ev = (over = {}) => ({
  id: 'e-db', recordKind: 'host_event', name: 'DB Crab Feast', type: 'Crab Feast',
  date: inDays(1), venueKind: 'home', venueCity: 'Annapolis', guestMode: 'count', guestCount: 20,
  guests: [], budget: [], timeline: [], vendors: [], ...over,
});

test('time gate: applies only from two days out through the day', () => {
  expect(buildDayBeforePlan(ev({ date: inDays(5) })).applicable).toBe(false);
  expect(buildDayBeforePlan(ev({ date: inDays(2) })).applicable).toBe(true);
  expect(buildDayBeforePlan(ev({ date: inDays(1) })).applicable).toBe(true);
  expect(buildDayBeforePlan(ev({ date: inDays(-1) })).applicable).toBe(false);
});

test('open tasks counted honestly; nothing open reads as permission to stop', () => {
  const busy = buildDayBeforePlan(ev({ timeline: [
    { id: 't1', task: 'Pick up crabs', done: false }, { id: 't2', task: 'Ice run', done: false }, { id: 't3', task: 'Done thing', done: true },
  ] }));
  const tasks = busy.sections.find(s => s.key === 'tasks');
  expect(tasks.open).toBe(2);
  expect(tasks.route).toEqual({ tab: 'Planning Tasks', taskId: '__compressed__' });
  const calm = buildDayBeforePlan(ev()).sections.find(s => s.key === 'tasks');
  expect(calm.open).toBe(0);
  expect(calm.detail).toMatch(/Stop worrying/);
  expect(calm.route).toBeNull();
});

test('vendor section: suppressed when vendorless; first-undone row when gaps', () => {
  const none = buildDayBeforePlan(ev());
  expect(none.sections.find(s => s.key === 'vendors')).toBeUndefined();
  const gaps = buildDayBeforePlan(ev({ vendors: [
    { id: 'v1', name: 'Anacostia Frame & Film', status: 'Confirmed', arrivalTime: '12:00', reconfirmed72: true },
    { id: 'v2', name: 'Beltway Sound Collective', status: 'Quoted' },
  ] }));
  const vsec = gaps.sections.find(s => s.key === 'vendors');
  expect(vsec.open).toBe(1);
  expect(vsec.route).toEqual({ tab: 'Vendors', vendorId: 'v2' });
});

// SSOT #1 — this row's copy is "N to lock in" / "Everyone you hired is locked in",
// so a booked-but-not-CONFIRMED vendor must still count as open. The bar here is
// isVendorConfirmed, not isVendorBooked: a 'Deposit Paid' vendor with nothing else
// outstanding (deposit settled, COI clear, arrival time set) used to produce zero
// gaps and green "Everyone you hired is locked in" while a Confirm action was still
// live on the vendor sheet — the two surfaces contradicted each other.
test('vendor section: booked-but-not-confirmed still counts as open (no false "locked in")', () => {
  // f149f1c89 (12/11): the day before sits inside the 72-hour reconfirm window, so "locked in" also
  // needs `reconfirmed72: true` (the field the sweep card counts).
  const clean = { depositAmt: 0, depositPaid: true, coiStatus: 'ok', arrivalTime: '12:00', reconfirmed72: true };
  const plan = buildDayBeforePlan(ev({ vendors: [
    { id: 'v1', name: 'Anacostia Frame & Film', status: 'Confirmed', ...clean },
    // nothing left EXCEPT the confirm itself — the exact over-claim state
    { id: 'v2', name: 'Beltway Sound Collective', status: 'Deposit Paid', ...clean },
  ] }));
  const vsec = plan.sections.find(s => s.key === 'vendors');
  expect(vsec.open).toBe(1);
  expect(vsec.route).toEqual({ tab: 'Vendors', vendorId: 'v2' });

  // and when every vendor IS fully locked in, the row goes quiet — the calm state
  // stays reachable, so this is a truthfulness bar, not a permanently-open nag.
  const done = buildDayBeforePlan(ev({ vendors: [
    { id: 'v1', name: 'Anacostia Frame & Film', status: 'Confirmed', ...clean },
    { id: 'v2', name: 'Beltway Sound Collective', status: 'Confirmed', ...clean },
  ] }));
  expect(done.sections.find(s => s.key === 'vendors').open).toBe(0);
});

// f149f1c89 (12/11): a Confirmed vendor with everything else clear is still open until the
// 72-hour reconfirm is answered, so the row never says "locked in" over an unreconfirmed vendor.
test('vendor section: a confirmed vendor who has not reconfirmed is open', () => {
  const clean = { depositAmt: 0, depositPaid: true, coiStatus: 'ok', arrivalTime: '12:00', status: 'Confirmed' };
  const plan = buildDayBeforePlan(ev({ vendors: [
    { id: 'v1', name: 'Anacostia Frame & Film', ...clean, reconfirmed72: true },
    { id: 'v2', name: 'Beltway Sound Collective', ...clean },
  ] }));
  const vsec = plan.sections.find(s => s.key === 'vendors');
  expect(vsec.open).toBe(1);
  expect(vsec.route).toEqual({ tab: 'Vendors', vendorId: 'v2' });
});

test('rain: saved plan is stop-worrying; missing routes to the shared rain target', () => {
  const dry = buildDayBeforePlan(ev({ rainPlan: 'Garage.' })).sections.find(s => s.key === 'rain');
  expect(dry.open).toBe(0);
  expect(dry.route).toBeNull();
  const wet = buildDayBeforePlan(ev()).sections.find(s => s.key === 'rain');
  expect(wet.route).toEqual({ tab: 'Event Details', focusField: 'rain-plan' });
});

test('guest note is a LINK, never embedded copy', () => {
  const plan = buildDayBeforePlan(ev());
  const g = plan.sections.find(s => s.key === 'guests');
  expect(g.route.tab).toBe('Guests');
  expect(g.route.focusField).toBe('guests-invites-e-db');
  const all = JSON.stringify(plan);
  // Ban actual guest-message markers (the drafted note starts "Hi everyone");
  // descriptive words like "bring" are fine — the plan may DESCRIBE the note.
  expect(all).not.toMatch(/Hi everyone|rsvpUrl|Please reply/);
});

test('deep-link doctrine: every routed section carries an anchor or row id', () => {
  const plan = buildDayBeforePlan(ev({ timeline: [{ id: 't1', task: 'x', done: false }], vendors: [{ id: 'v1', name: 'X', status: 'Quoted' }] }));
  plan.sections.filter(s => s.route).forEach(s => {
    // ROW-LEVEL CTA RULE (2026-07-07): foodFocus is a first-class row id —
    // the shopping/helper rows land on the exact food line, not a section top.
    expect(s.route.focusField || s.route.vendorId || s.route.taskId || s.route.foodFocus).toBeTruthy();
  });
});

// RECON-I5 lock: the day-before shopping row's FOOD scope is playbookFoodPlan's
// own remainder (itemCount − boughtCount, which excludes the Supplies group) —
// the list's Supplies lines count with the capacity gear instead, and the split
// always reassembles the row's total. Same fact, one number, everywhere.
test('shopping food scope equals playbookFoodPlan itemCount − boughtCount; split reassembles', () => {
  const base = ev();
  const plan = playbookFoodPlan(base);
  expect(plan && plan.itemCount).toBeGreaterThan(0); // the fixture really has a food plan
  const shopping = buildDayBeforePlan(base).sections.find(s => s.key === 'shopping');
  expect(shopping.openFood).toBe(plan.itemCount - plan.boughtCount);
  // Rule 12 (cohesion audit #4): the rentals are their own part (openGear), so
  // "still to get" (listLeft) is the list's remainder; the three reassemble open.
  expect(shopping.openFood + shopping.openSupplies).toBe(shopping.listLeft);
  expect(shopping.listLeft + shopping.openGear).toBe(shopping.open);

  // buying one FOOD line moves exactly the food part, and stays reconciled
  const firstFood = plan.list.find(i => i && !i.skipped && i.group !== 'Supplies');
  const bought = ev({ foodGot: { [firstFood.id]: true } });
  const plan2 = playbookFoodPlan(bought);
  const shopping2 = buildDayBeforePlan(bought).sections.find(s => s.key === 'shopping');
  expect(shopping2.openFood).toBe(plan2.itemCount - plan2.boughtCount);
  expect(shopping2.openFood).toBe(shopping.openFood - 1);
  expect(shopping2.openSupplies).toBe(shopping.openSupplies);
});

test('never marks anything done; headline reflects real open count', () => {
  const busy = buildDayBeforePlan(ev({ timeline: [{ id: 't1', task: 'x', done: false }] }));
  expect(busy.openCount).toBeGreaterThan(0);
  expect(busy.headline).toMatch(/still matter/);
  expect(JSON.stringify(busy)).not.toMatch(/all done|completed|✓/i);
});

describe('the copy tells the truth about WHICH day it is', () => {
  // Found by looking at a marketing screenshot of the day-of surface, which is
  // the most important screen in the product: it read "TODAY · YOUR DAY-BEFORE
  // PLAN" over a module headed "How tomorrow starts". The window runs T-2
  // through T-0 and only the headline was ever day-aware, so at T-0 the app
  // told a host how tomorrow starts while they were standing in today.
  const at = (daysOut) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + daysOut);
    return localISO(d);
  };
  const cuesLabelFor = (daysOut) => {
    const plan = buildDayBeforePlan({
      id: 'ev-copy', type: 'Cookout', date: at(daysOut), guestCount: 20,
      startTime: '16:00',
      ros: [{ time: '15:00', segment: 'Light the grill' }, { time: '16:00', segment: 'Doors' }],
    });
    if (!plan || !plan.applicable) return null;
    const cues = (plan.sections || []).find((s) => s.key === 'cues');
    return cues ? cues.label : null;
  };

  test('PREMISE — the cues section exists across the window', () => {
    // Without this the assertions below pass on a section that never renders,
    // which is the same green for a completely different reason.
    for (const d of [0, 1, 2]) expect(cuesLabelFor(d)).toBeTruthy();
  });

  test('on the day it says TODAY, not tomorrow', () => {
    expect(cuesLabelFor(0)).toMatch(/today/i);
    expect(cuesLabelFor(0)).not.toMatch(/tomorrow/i);
  });

  test('the day before, it still says tomorrow', () => {
    // Red-proofs the fix: hardcoding "today" would pass the test above and be
    // wrong on the day that copy was actually written for.
    expect(cuesLabelFor(1)).toMatch(/tomorrow/i);
  });

  test('two days out it commits to neither', () => {
    const l = cuesLabelFor(2);
    expect(l).not.toMatch(/today/i);
    expect(l).not.toMatch(/tomorrow/i);
  });
});

// ── ONE VENDOR COUNT (cohesion audit #21, rule 12, 11/24/2026) ───────────────
// The board read "Vendors 1 of 7 confirmed · 3 booked" and the sheet "Booked
// so far 3 of 7", both from vendorCounts (hired vendors only, Wanda audit
// P0-9), while The Day read "6 of 9 still need a confirm": its denominator
// still counted the two friends helping out, who have no booking to confirm.
test('the people-you’re-counting-on row counts the hired vendors the board and the sheet count', () => {
  const { vendorCounts } = require('../workstreams');
  const vendors = [
    { id: 'v1', name: 'Elm Court Catering', category: 'Catering', status: 'Confirmed', arrivalTime: '15:00', reconfirmed72: true },
    { id: 'v2', name: 'Springfield Sound', category: 'DJ', status: 'Deposit Paid', arrivalTime: '16:00' },
    { id: 'v3', name: 'Maple Rentals', category: 'Rentals', status: 'Quoted' },
    { id: 'h1', name: 'Cousin Dana — folding tables', category: 'Rentals', isInformal: true },
    { id: 'h2', name: 'Pastor Lee — the blessing', category: 'Other', isInformal: true },
  ];
  const row = buildDayBeforePlan(ev({ vendors })).sections.find((s) => s.key === 'vendors');
  expect(vendorCounts({ vendors }).total).toBe(3);
  expect(row.detail).toBe('2 of 3 still need a confirm, reconfirm, arrival time, or paperwork.');
  expect(row.open).toBe(2);
  expect(row.route).toEqual({ tab: 'Vendors', vendorId: 'v2' });
});

test('a plan with only friends helping has no hired-vendor row', () => {
  const plan = buildDayBeforePlan(ev({ vendors: [
    { id: 'h1', name: 'Cousin Dana — folding tables', category: 'Rentals', isInformal: true },
  ] }));
  expect(plan.sections.find((s) => s.key === 'vendors')).toBeUndefined();
});
