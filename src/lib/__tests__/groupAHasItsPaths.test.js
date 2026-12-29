// ─── WAVE 2 GROUP A: PEOPLE YOU'RE HIRING + CALLS TO MAKE HAVE THEIR PATHS ───
// (Wave 2 spec, frozen 11/30/2026, §2–3.) The same page shape as Food, Venue and
// Money (#367): each step's state and value, the one button for the lit step,
// and the engine leading when its next action is about this part. Every value
// reads the lib the old sheet already reads (lib/workstreams' one vendor count,
// the board's own playbookDecisionBoard). Made-up plans and people only.
import { partPath } from '../partPath';
import { VENDORS_PART, vendorsPathState, CALLS_PART, callsPathState, engineStepFor } from '../partPaths';
import { coiNextAction } from '../vendorIntelligence';
import { playbookDecisionBoard, playbookDecisionOptions } from '../playbooks';
import { settleChoicePatch } from '../choiceProvenance';
import { SURFACES } from '../surfaceRegistry';
import { localISO } from '../dates';

const states = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.state]));
const vals = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.val]));
const PARTY = { id: 'E2E_TEST_groupA', type: 'Birthday Party', name: 'Avery turns 40', guestEstimate: 30, date: '2027-03-06' };
const v = (id, name, status, more) => ({ id, name, category: 'DJ', status, ...(more || {}) });

// ONE SOURCE FOR "WHO YOU STILL NEED" (live check, 11/30/2026: a wedding with
// one booked caterer read "1 of 1 · All booked" over the engine's "5 key vendors
// are still not booked"). The page counts against the roles the engine itself
// says are still open (surfaceRegistry 'vendor-unbooked'), not only her list.
describe('people you’re hiring counts the key roles the engine says are open', () => {
  const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); };
  const WED = { id: 'E2E_TEST_kv', type: 'Wedding', name: 'Rosa & Lee', date: inDays(120), guestCount: 120, guestMode: 'count',
    vendors: [{ id: 'cat', name: 'Harbor Table Catering', category: 'Caterer', status: 'Booked' }] };
  const open = (ev) => SURFACES.find((x) => x.id === 'vendor-unbooked').raise(ev).filter((r) => !(r.route && r.route.vendorId));
  test('(premise) the engine says five key roles have no one yet', () => {
    expect(open(WED).length).toBe(5);
  });
  test('the figure, the who step and the booked step all count them', () => {
    const s = vendorsPathState(WED);
    expect(s.toBook).toEqual(open(WED).map((r) => r.key.replace('vendor-unbooked:', '')));
    const p = partPath(VENDORS_PART, s);
    expect(states(p).who).not.toBe('done');
    expect(p.current).toBe('who');
    expect(vals(p).booked).toBe('1 of 6 booked');
  });
  test('before any role’s booking window, nothing changes', () => {
    expect(vendorsPathState({ ...WED, date: inDays(900) }).toBook).toEqual([]);
  });
});

describe('people you’re hiring', () => {
  test('no one yet: one step, and the button adds who you need', () => {
    const p = partPath(VENDORS_PART, vendorsPathState(PARTY));
    expect(p.steps.map((s) => s.k)).toEqual(['who']);
    expect(p.current).toBe('who');
    expect(p.action).toEqual({ step: 'who', kind: 'who', label: 'Add who you’re hiring' });
  });

  test('the first vendor not booked is the button, by name; a friend helping is not counted', () => {
    const ev = { ...PARTY, vendors: [
      v('a', 'Sam’s Sound', 'Inquired'),
      v('b', 'Lena Photo', 'Deposit Paid', { category: 'Photographer' }),
      { id: 'c', name: 'Uncle Ray', category: 'Grill', status: 'Confirmed', isInformal: true },
    ] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(p.current).toBe('booked');
    expect(vals(p).booked).toBe('1 of 2 booked');
    expect(states(p).who).toBe('done');
    expect(vals(p).who).toBe('2 on your list');
    expect(p.action).toEqual({ step: 'booked', kind: 'booked', label: 'Book Sam’s Sound', id: 'a', section: null });
  });

  test('everyone booked with a deposit owed: the deposit is the button, and it opens the payment', () => {
    const ev = { ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Booked', { depositAmt: 200 }), v('b', 'Lena Photo', 'Confirmed')] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(states(p).booked).toBe('done');
    expect(p.current).toBe('paid');
    expect(vals(p).paid).toBe('1 owed');
    expect(p.action).toEqual({ step: 'paid', kind: 'paid', label: 'Pay Sam’s Sound’s deposit', id: 'a', section: 'payment' });
  });

  test('a deposit step only where a deposit is recorded; paid in full settles it', () => {
    const none = partPath(VENDORS_PART, vendorsPathState({ ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Booked')] }));
    expect(none.steps.map((s) => s.k)).not.toContain('paid');
    const paid = partPath(VENDORS_PART, vendorsPathState({ ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Booked', { depositAmt: 200, balancePaid: true })] }));
    expect(states(paid).paid).toBe('done');
  });

  test('“They have the details” counts only the shared details link, never assumed', () => {
    const ev = { ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Booked'), v('b', 'Lena Photo', 'Booked')], briefSharedVendorIds: ['b'] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(vals(p).details).toBe('1 of 2 sent');
    expect(states(p).details).not.toBe('done');
  });

  test('insurance is a step only when a booked vendor has an insurance action, and names them', () => {
    const cats = ['Catering', 'Bartender', 'Rentals', 'Tent', 'Bounce house', 'DJ', 'Photographer', 'Florist'];
    const ev0 = { ...PARTY, venue: 'The Grange Hall', vendors: [] };
    const cat = cats.find((c) => coiNextAction({ id: 'z', name: 'Z', category: c, status: 'Booked' }, ev0, 'Z'));
    expect(cat).toBeTruthy();
    const ev = { ...ev0, vendors: [{ id: 'k', name: 'Hearth Kitchen', category: cat, status: 'Booked', coiStatus: 'required' }], briefSharedVendorIds: ['k'] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(p.current).toBe('paperwork');
    expect(p.action).toEqual({ step: 'paperwork', kind: 'paperwork', label: 'Get Hearth Kitchen’s insurance', id: 'k', section: 'coi' });
    // Only recommended (nothing recorded): no step is held on it (batch 2 item 21).
    const only = partPath(VENDORS_PART, vendorsPathState({ ...ev, vendors: [{ id: 'k', name: 'Hearth Kitchen', category: cat, status: 'Booked' }] }));
    expect(only.current).not.toBe('paperwork');
    expect(only.action && only.action.kind).not.toBe('paperwork');
  });

  test('all locked in, paid, insured and sent: every step done and no button', () => {
    const ev = { ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Confirmed', { coiStatus: 'not_required' })], briefSharedVendorIds: ['a'] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(Object.values(states(p)).every((x) => x === 'done')).toBe(true);
    expect(p.current).toBe(null);
    expect(p.action).toBe(null);
  });

  test('booked but not confirmed: “Confirm {name}” opens their card', () => {
    const ev = { ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Deposit Paid', { coiStatus: 'not_required' })], briefSharedVendorIds: ['a'] };
    const p = partPath(VENDORS_PART, vendorsPathState(ev));
    expect(p.current).toBe('confirmed');
    expect(p.action).toEqual({ step: 'confirmed', kind: 'confirmed', label: 'Confirm Sam’s Sound', id: 'a', section: null });
  });
});

describe('calls to make', () => {
  const row = (id, label) => ({ id, label });
  test('open calls: “Open now” is lit and the button goes with our pick', () => {
    const s = callsPathState({ open: [row('music', 'Music'), row('help', 'Help')], deferred: [row('toast', 'Toast')], locked: [row('theme', 'Theme')] }, { pick: 'Hire a DJ' });
    const p = partPath(CALLS_PART, s);
    expect(p.current).toBe('now');
    expect(states(p)).toEqual({ now: 'now', soon: 'later', settled: 'later' });
    expect(vals(p)).toEqual({ now: '2 to settle', soon: '1', settled: '1 of 4' });
    expect(p.action).toEqual({ step: 'now', kind: 'call', label: 'Go with a DJ' });
  });
  test('no pick for the call: the button says to make it', () => {
    const p = partPath(CALLS_PART, callsPathState({ open: [row('music', 'Music')], deferred: [], locked: [] }, {}));
    expect(p.action).toEqual({ step: 'now', kind: 'call', label: 'Make the call' });
    expect(p.steps.map((x) => x.k)).toEqual(['now', 'settled']);
  });
  test('everything decided: done, with nothing lit and no button', () => {
    const p = partPath(CALLS_PART, callsPathState({ open: [], deferred: [], locked: [row('a', 'A'), row('b', 'B')] }, {}));
    expect(states(p)).toEqual({ now: 'done', settled: 'done' });
    expect(p.action).toBe(null);
  });
  test('a real plan reads the board’s own counts', () => {
    const board = playbookDecisionBoard(PARTY);
    const p = partPath(CALLS_PART, callsPathState(board, {}));
    expect(vals(p).now).toBe(board.open.length ? board.open.length + ' to settle' : 'None');
  });
});

describe('the engine leads groups A', () => {
  const ev = { ...PARTY, vendors: [v('a', 'Sam’s Sound', 'Inquired'), v('b', 'Lena Photo', 'Deposit Paid')] };
  test('vendor actions map by their declared route, never their title', () => {
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'b', vendorSection: 'payment' } }, ev)).toBe('paid');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'b', vendorSection: 'coi' } }, ev)).toBe('paperwork');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'b', vendorSection: 'documents' } }, ev)).toBe('paperwork');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'b', section: 'promises' } }, ev)).toBe('confirmed');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'a' } }, ev)).toBe('booked');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors', vendorId: 'b' } }, ev)).toBe('confirmed');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Vendors' } }, PARTY)).toBe('who');
    expect(engineStepFor('vendors', { id: 'x', route: { tab: 'Budget' } }, ev)).toBe(null);
    expect(engineStepFor('vendors', { id: 'decision:music' }, ev)).toBe(null);
  });
  test('a call on the board lights “Open now”; a blocker or another part’s route does not', () => {
    expect(engineStepFor('calls', { id: 'decision:music' }, PARTY)).toBe('now');
    expect(engineStepFor('calls', { id: 'x', route: { tab: 'Planning', focusField: 'host-decisions' } }, PARTY)).toBe('now');
    expect(engineStepFor('calls', { id: 'blocker:venue', blockerType: 'venue-selection' }, PARTY)).toBe(null);
    expect(engineStepFor('calls', { id: 'x', route: { tab: 'Vendors', vendorId: 'a' } }, PARTY)).toBe(null);
  });
  test('the lit step is the button when the engine leads', () => {
    const p = partPath(VENDORS_PART, vendorsPathState(ev), { engine: { step: 'paid', label: 'Pay Lena Photo' } });
    // 'paid' is not a step on this plan (no deposit recorded), so the engine is ignored…
    expect(p.current).toBe('booked');
    const ev2 = { ...ev, vendors: [...ev.vendors, v('d', 'Bloom & Co', 'Booked', { depositAmt: 100 })] };
    const led = partPath(VENDORS_PART, vendorsPathState(ev2), { engine: { step: 'paid', label: 'Pay Bloom & Co' } });
    // …and on a plan that has it, it is the one step lit and the button is the engine's.
    expect(led.current).toBe('paid');
    expect(Object.values(states(led)).filter((x) => x === 'now')).toHaveLength(1);
    expect(led.action).toEqual({ step: 'paid', kind: 'engine', label: 'Pay Bloom & Co' });
  });
});

// The spec left one claim unverified (§3): does settling a call that names a
// hire add that vendor? MEASURED here, 11/30/2026: it does not. A pick writes
// the answer and its source (and indoors/outside for a place call), nothing on
// the vendor list. So "Who you need" never reads calls; the host adds the
// vendor on People you're hiring.
describe('a call that names a hire', () => {
  const RETIRE = { id: 'E2E_TEST_retire', type: 'Retirement Party', name: 'Dana’s send-off', guestEstimate: 40, vendors: [] };
  test('settling “Hire a DJ” records the pick and adds no vendor', () => {
    const opts = playbookDecisionOptions(RETIRE, 'music');
    const hire = opts.options.find((o) => /hire a dj/i.test(o));
    expect(hire).toBeTruthy();
    const patch = settleChoicePatch(RETIRE, 'music', hire, 'host');
    expect(patch.foodChoices.music).toBe(hire);
    expect(Object.keys(patch)).not.toContain('vendors');
    const after = { ...RETIRE, ...patch };
    expect(after.vendors).toEqual([]);
    expect(partPath(VENDORS_PART, vendorsPathState(after)).current).toBe('who');
  });
});
