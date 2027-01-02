// Batch 2 item 21 (owner 12/29, "Always approve opus recommendations"): insurance the host waived, and insurance that is
// only recommended, hold no step open. Three readers tested coiStatus === 'required' and ignored the waiver; the solver
// never counted a waived vendor as handled; the Insurance step counted a recommendation as "to get".
import { buildDayBeforePlan } from '../dayBefore';
import { firstUndoneVendorRoute } from '../stepTarget';
import { playbookDecisionBoard } from '../playbooks';
import { GRAPHS, familyFor, completionFromEvent } from '../eventSolveAdapter';
import { vendorsPathState, VENDORS_PART } from '../partPaths';
import { vendorObligations } from '../vendorObligations';
import { getVendorCOIState, coiHoldsStep } from '../vendorIntelligence';

const booked = (over) => ({ id: 'v1', name: 'Rosa', category: 'Catering', status: 'Confirmed', arrivalTime: '3:00 PM', reconfirmed72: true, contractSigned: true, ...over });
const event = (v, over) => ({ id: 'e1', type: 'Wedding', date: '2027-06-12', guestCount: 50, vendors: [v], ...over });
const waived = booked({ coiStatus: 'required', coiWaived: true });
// Working on site, nobody has said it is required: a recommendation.
const recommended = booked({ name: 'Rosa Servers', category: 'Staffing', notes: 'serving on-site' });
const asked = booked({ coiStatus: 'required' });

test('the three kinds are what they claim to be', () => {
  expect(getVendorCOIState(recommended, event(recommended)).need).toBe('recommended');
  expect([waived, recommended, asked].map((v) => coiHoldsStep(v, event(v)))).toEqual([false, false, true]);
});

test('a waived certificate is no day-before gap', () => {
  const open = (v) => {
    const plan = buildDayBeforePlan(event(v), new Date('2027-06-11T09:00:00'));
    return JSON.stringify(plan).includes('All 1 locked in.') ? 0 : 1;
  };
  expect(open(asked)).toBe(1);
  expect(open(waived)).toBe(0);
});

test('a waived certificate is no step target', () => {
  const other = { id: 'v2', name: 'Zed', category: 'DJ', status: 'Confirmed' };
  const target = (v) => firstUndoneVendorRoute({ vendors: [other, { ...v, id: 'v1' }] }).vendorId;
  expect(target(asked)).toBe('v1');
  expect(target(waived)).toBe('v2');
});

test('a waived certificate is not where a vendor call sends her', () => {
  const other = { id: 'v2', name: 'Zed', category: 'DJ', status: 'Confirmed' };
  const routes = (v) => {
    const b = playbookDecisionBoard({ ...event(v), vendors: [other, v] }) || {};
    // Wedding's style call, the one that routes to a vendor here, is a note since 1/2/2027.
    return [...(b.open || []), ...(b.deferred || []), ...(b.notes || [])].map((r) => r.route && r.route.vendorId).filter(Boolean);
  };
  expect(routes(asked)).toContain('v1');
  expect(routes(waived)).not.toContain('v1');
});

test('the solver counts a waived or merely recommended certificate as handled', () => {
  const coi = (v) => {
    const ev = event(v, { type: 'Conference' });
    const graph = GRAPHS[familyFor(ev)];
    // A day long before the date, so no milestone is "done" by the calendar.
    const done = completionFromEvent(ev, graph, new Date('2026-01-01T12:00:00'));
    const ids = graph.filter((m) => /coi/.test(m.id)).map((m) => m.id);
    expect(ids.length).toBeGreaterThan(0);
    return ids.every((id) => done.has(id));
  };
  expect(coi(asked)).toBe(false);
  expect(coi(waived)).toBe(true);
  expect(coi(recommended)).toBe(true);
});

test('the Insurance step does not count a recommendation or a waiver', () => {
  const step = VENDORS_PART.steps.find((s) => s.k === 'paperwork');
  const state = (v) => vendorsPathState(event(v));
  expect(state(asked).coi).toHaveLength(1);
  for (const v of [waived, recommended]) {
    expect(state(v).coi).toEqual([]);
    expect(step.done(state(v))).toBe(true);
  }
});

test('no checklist row asks for a certificate that is only recommended', () => {
  const rows = (v) => vendorObligations(event(v)).filter((r) => r.id.startsWith('d_coi_'));
  expect(rows(asked)).toHaveLength(1);
  expect(rows(recommended)).toEqual([]);
  expect(rows(waived)).toEqual([]);
});
