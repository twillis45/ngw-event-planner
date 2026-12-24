// ─── A SINGLE-CHOICE CALL THE HOST HAS NOT ANSWERED ALWAYS LIGHTS ONE KEY ────
//
// Owner rulings 12/24/2026:
//  (1) "App is supposed to make a pick, so next should show lit on choices."
//  (3) "Yes" to: when the host does not know a fact yet, the lit key is the SAFE
//      PLAN for now ("Plan on a caterer"), or "Not sure yet" when no plan is
//      safe — and the question stays open. ("Ask The Hall" was rejected.)
//
// Before this, a call with no proposed pick rendered as equal rows and no lit
// key: the wedding hero ("Is The Hall full-service?"), who pays, how many are
// adults, the kind of place, ceremony timing, the generic food trio under 40
// guests and Repast's headcount. Every one is a host-facing choices hero.
//
// ONE reader says what the lit key is: lib/litPick.litPickFor. The hold a tap
// on "Plan on a caterer" / "Not sure yet" writes is NOT an answer: it lives in
// event.callHolds, never foodChoices (decisionAnswered treats anything stored
// in foodChoices as answered — red-proof: store it there and these fail).
import { ALL_PLAYBOOKS, playbookDecisionBoard, choicePickFor, decisionAnswered, getPlaybook } from '../playbooks';
import { boardDecisionND, foodDecisionND, blockerDecisionND } from '../decisionND';
import { litPickFor, holdPatch, isHeld, heldUntil, NOT_SURE_YET, HELD_RECEIPT, HELD_IN_FOOD, HELD_LATER, unheldActions, NOT_ANSWERED_YET } from '../litPick';
import { localISO, getToday } from '../dates';
import { buildVendorPlan } from '../vendorPlan';
import { normalizeCategory } from '../vendorAccountability/playbooks';
import { isMultiDecision } from '../decisionType';
import { eventPlan } from '../../CommandCenter';

const AS_OF = new Date('2026-12-24T12:00:00');
const base = (type, extra = {}) => ({ id: 'ev-pick', type, date: '2027-09-18', guestMode: 'count', guestCount: 30, vendors: [], guests: [], budget: [], ...extra });
const rowsOf = (ev) => { const b = playbookDecisionBoard(ev, AS_OF); return [...b.open, ...b.locked, ...b.deferred]; };
const ndOf = (ev, id) => boardDecisionND(ev, rowsOf(ev).find((r) => r.id === id));
const catering = (ev) => (buildVendorPlan(ev).categories || []).map((c) => normalizeCategory(String(c.category || ''))).includes('catering');
// every action the Next step could speak, bundles unfolded
const nextIds = (ev) => {
  const out = [];
  const walk = (a) => { if (!a) return; if (a.id) out.push(a.id); (a.items || []).forEach(walk); };
  (eventPlan(ev).nextActions || []).forEach(walk);
  return out;
};

const wedding = base('Wedding', { guestCount: 150, venue: 'The Hall', totalBudget: 40000 });

describe('the six census cases each light exactly one key', () => {
  test('wedding hall: the safe plan, not a question to a stranger', () => {
    const lit = litPickFor(ndOf(wedding, 'venue'));
    expect(lit.kind).toBe('meanwhile');
    expect(lit.label).toBe('Plan on a caterer');
    expect(lit.why).toBeTruthy();
  });
  test('kind of place: Not sure yet', () => {
    const ev = base('Engagement Party', { venue: 'Magnolia' });
    expect(litPickFor(ndOf(ev, 'venue'))).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
  test('who pays: Not sure yet', () => {
    expect(litPickFor(ndOf(wedding, 'budget'))).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
  test('adults: Not sure yet', () => {
    const ev = base('Sweet 16', { venue: 'Magnolia', guestCount: 30 });
    expect(litPickFor(ndOf(ev, 'guest_count'))).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
  test('ceremony timing: Not sure yet', () => {
    const nd = blockerDecisionND({ fieldKey: 'ceremonyTiming', options: [{ value: 'before', label: 'Before' }, { value: 'during', label: 'During' }, { value: 'after', label: 'After' }] });
    expect(litPickFor(nd)).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
  test('the food trio under 40 guests: Not sure yet (the "We\u2019ll cook it" pick is a new rule, not made here)', () => {
    const nd = foodDecisionND(base('Get-Together', { guestCount: 20 }), 20, [], null);
    expect(nd.proposed).toBeNull();
    expect(litPickFor(nd)).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
  test('Repast headcount: Not sure yet', () => {
    expect(litPickFor(ndOf(base('Repast', { venue: 'Magnolia' }), 'headcount'))).toMatchObject({ kind: 'hold', label: NOT_SURE_YET });
  });
});

describe('every single-choice call on every playbook lights exactly one key', () => {
  const KINDS = ['pick', 'meanwhile', 'hold'];
  test('measured across all playbooks (venue named, no kind; a budget typed)', () => {
    let seen = 0;
    const bad = [];
    for (const pb of ALL_PLAYBOOKS) {
      const ev = base(pb.type, { venue: 'Magnolia', totalBudget: 20000 });
      let rows; try { rows = rowsOf(ev); } catch (_e) { continue; }
      for (const r of rows) {
        if (/^(f-|phase)/.test(String(r.id))) continue;
        const d = ((getPlaybook(pb.type) || {}).decisions || []).find((x) => x && x.id === r.id);
        if (d && isMultiDecision(d)) continue;
        const nd = boardDecisionND(ev, r);
        if (!nd || nd.options.length < 2) continue;
        seen += 1;
        const lit = litPickFor(nd);
        if (!lit || !KINDS.includes(lit.kind) || !lit.label) bad.push(`${pb.type}:${r.id}`);
        // a pick is the proposed option; a hold or a plan is never both
        if (lit && lit.kind === 'pick' && !(nd.proposed && lit.value === nd.proposed.value)) bad.push(`${pb.type}:${r.id} pick is not the proposal`);
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
});

describe('ONE reader for the assumption: the plan and the hero agree on the hall', () => {
  test('the unanswered hall call is NOT read as a full-service venue', () => {
    const pick = choicePickFor(wedding, 'venue');
    expect(pick).not.toMatch(/in-house catering|full-service/i);
    // …and the vendor plan, which already assumed so, still keeps the caterer
    expect(catering(wedding)).toBe(true);
  });
  test('the pick the plan runs on is the one the lit key names', () => {
    expect(choicePickFor(wedding, 'venue')).toBe(litPickFor(ndOf(wedding, 'venue')).runsOn);
  });
  test('her own answer still outranks it', () => {
    const yes = { ...wedding, foodChoices: { venue: 'Full-service venue (in-house catering)' } };
    expect(choicePickFor(yes, 'venue')).toBe('Full-service venue (in-house catering)');
    expect(catering(yes)).toBe(false);
  });
});

describe('after the tap: held is not answered', () => {
  const held = { ...wedding, ...holdPatch(wedding, 'venue', true) };
  test('the hold is not an answer, and it is not stored where answers live', () => {
    expect(isHeld(held, 'venue')).toBe(true);
    expect(decisionAnswered(held, 'venue')).toBe(false);
    expect((held.foodChoices || {}).venue).toBeUndefined();
  });
  test('the caterer stays listed', () => {
    expect(catering(held)).toBe(true);
  });
  test('the call leaves Next step but is still on the board (Your plan)', () => {
    expect(nextIds(wedding)).toContain('decision:venue');
    expect(nextIds(held)).not.toContain('decision:venue');
    expect(rowsOf(held).map((r) => r.id)).toContain('venue');
    expect((eventPlan(held).held || []).map((a) => a.id)).toContain('decision:venue');
  });
  test('the caterer step keeps the question open: check with the venue first', () => {
    const row = (ev) => (buildVendorPlan(ev).categories || []).find((c) => normalizeCategory(String(c.category || '')) === 'catering');
    expect(row(held).checkFirst).toBe('Check with The Hall before you book.');
    expect(row(wedding).checkFirst).toBeNull();
  });
  test('a held food call (the id the hero speaks as phase:food) leaves Next step too', () => {
    const ev = { ...wedding, foodChoices: { venue: 'Raw / blank-canvas venue (bring everything)' } };
    expect(nextIds(ev)).toContain('phase:food');
    expect(nextIds({ ...ev, ...holdPatch(ev, 'phase:food', true) })).not.toContain('phase:food');
  });
  test('…also where the call is time-sensitive and would be raised to the head (the date 200 days out, as the render seed)', () => {
    const near = { ...wedding, createdAt: '2026-11-01', date: '2027-07-12', startTime: '16:00', guestEstimate: 150, guestCountSource: 'host', timeline: [] };
    expect(eventPlan(near).nextActions[0].id).toBe('decision:venue');
    expect(nextIds({ ...near, ...holdPatch(near, 'venue', true) })).not.toContain('decision:venue');
  });
  test('a hold COMES BACK: it stores a comeback day in the future and lapses on it (not a bare flag)', () => {
    const until = heldUntil(held, 'venue');
    expect(until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(until > localISO(getToday())).toBe(true);
    expect(until < wedding.date).toBe(true);
    expect(isHeld(held, 'venue', new Date(until + 'T12:00:00'))).toBe(false);
  });
  test('an event with no date, or one a day away, still comes back (tomorrow), never never', () => {
    for (const ev of [{ ...wedding, date: '' }, { ...wedding, date: localISO(getToday(Date.now() + 86400000)) }]) {
      const u = heldUntil({ ...ev, ...holdPatch(ev, 'venue', true) }, 'venue');
      expect(u > localISO(getToday())).toBe(true);
    }
  });
  test('an older bare `true` carries no day and hides nothing', () => {
    expect(isHeld({ ...wedding, callHolds: { venue: true } }, 'venue')).toBe(false);
  });
  test('the hall answers are said in short words; the stored values keep their authored names', () => {
    const nd = ndOf(wedding, 'venue');
    expect(nd.options.map((o) => o.label)).toEqual(['Yes, they cater', 'No, we bring everything']);
    expect(nd.options.map((o) => o.value).join(' ')).toMatch(/in-house catering.*blank-canvas/);
  });
  test('Opus final wording', () => {
    expect(litPickFor(ndOf(wedding, 'venue')).done).toBe('Planning on a caterer for now');
    expect(HELD_RECEIPT).toBe('Still open in Calls to make');
    expect(NOT_ANSWERED_YET).toBe('You weren\u2019t sure yet.');
  });
  test('F1: a call already late comes back tomorrow; an open one comes back before its window closes', () => {
    const board = playbookDecisionBoard(wedding) || {};
    const rows = (board.open || []).filter((r) => r && Number.isFinite(r.daysOut));
    const late = rows.filter((r) => r.daysOut < 0); const open = rows.filter((r) => r.daysOut > 2);
    expect(late.length).toBeGreaterThan(0); expect(open.length).toBeGreaterThan(0);
    const tomorrow = localISO(getToday(Date.now() + 86400000));
    for (const r of late) {
      const nd = boardDecisionND(wedding, r);
      if (!nd) continue;
      expect(Number.isFinite(nd.leadDays)).toBe(true);
      expect(heldUntil({ ...wedding, ...holdPatch(wedding, nd.id, true, nd.leadDays) }, nd.id)).toBe(tomorrow);
    }
    for (const r of open) {
      const nd = boardDecisionND(wedding, r);
      if (!nd) continue;
      const until = heldUntil({ ...wedding, ...holdPatch(wedding, nd.id, true, nd.leadDays) }, nd.id);
      const dueDay = localISO(getToday(Date.now() + r.daysOut * 86400000));
      expect(until < dueDay).toBe(true);
      expect(until > localISO(getToday())).toBe(true);
    }
  });
  test('F2: the generic food question says where it is kept (it has no row in Calls to make)', () => {
    expect(litPickFor({ id: 'phase:food', options: [{ value: 'a', label: 'a' }, { value: 'b', label: 'b' }] }).done).toBe(HELD_IN_FOOD);
    expect(HELD_IN_FOOD).toBe('Still open in Food');
    expect(litPickFor({ id: 'who_pays', options: [{ value: 'a', label: 'a' }, { value: 'b', label: 'b' }] }).done).toBe(HELD_RECEIPT);
  });
  test('a held foundational blocker (Ceremony Timing) leaves the queue, says where it goes, and comes back', () => {
    const nd = blockerDecisionND({ fieldKey: 'ceremonyTiming', options: [{ value: 'a', label: 'Before' }, { value: 'b', label: 'After' }] });
    const lit = litPickFor(nd);
    expect(lit.kind).toBe('hold');
    expect(lit.done).toBe(HELD_LATER);
    expect(HELD_LATER).toBe('We\u2019ll ask again later');
    expect(lit.done).not.toBe(HELD_RECEIPT); // a blocker is not in Calls to make
    const queue = [{ id: 'blocker:ceremonyTiming' }, { id: 'other' }];
    expect(unheldActions(queue, wedding).map((a) => a.id)).toEqual(['blocker:ceremonyTiming', 'other']);
    const held = { ...wedding, ...holdPatch(wedding, nd.id, true, nd.leadDays) };
    expect(unheldActions(queue, held).map((a) => a.id)).toEqual(['other']);
    const back = { ...wedding, callHolds: { [nd.id]: '2000-01-01' } }; // its comeback day has passed
    expect(unheldActions(queue, back).map((a) => a.id)).toEqual(['blocker:ceremonyTiming', 'other']);
  });
  test('Undo restores it', () => {
    const undone = { ...held, ...holdPatch(held, 'venue', false) };
    expect(isHeld(undone, 'venue')).toBe(false);
    expect(nextIds(undone)).toContain('decision:venue');
  });
  test('answering it later clears the hold in effect: an answer outranks a hold', () => {
    const answered = { ...held, foodChoices: { venue: 'Full-service venue (in-house catering)' } };
    expect(decisionAnswered(answered, 'venue')).toBe(true);
    expect(isHeld(answered, 'venue')).toBe(false);
  });
});
