// Owner, 1/1/2027 ("hide them"): a called-off plan shows no lateness and no warnings. The records stay.
// Turned back on, all of it returns.
import { taskIsOverdue, taskDueLabel } from './taskLead';
import { openSteps } from './openSteps';
import { stepWhen } from './checklistPhases';
import { playbookRisks, playbookDecisionBoard } from './playbooks';
import { calendarItems, lateItems } from './planCalendar';
import { deriveVendorAccountability, deriveVendorNextAccountabilityAction } from './vendorAccountability/derive';
import { arrivalAsk } from './vendorAsks';
import { getVendorChallengeSummary, getVendorReadiness, getVendorNextAction } from './vendorIntelligence';
import { raiseAll } from './surfaceRegistry';
import { sectionGroups } from './sectionDirectory';
import { getVendorCOIState, coiNextAction, coiBundle, coiHoldsStep, getHostVendorReadiness } from './vendorIntelligence';
import { contactState, silentVendors } from './vendorContact';
import { workstreamsFor } from './workstreams';
import { deriveVendorPromiseConflicts } from './vendorAccountability/conflicts';
import { urgencyOf } from './urgency';
import { vendorObligations } from './vendorObligations';
import { vendorsPathState } from './partPaths';
import { guestsMoved } from './vendorChange';

const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vendor = { id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', cost: 400, depositAmt: 100, depositDueDate: iso(-9), payDueDate: iso(-3),
  promises: [{ key: 'p1', promiseKey: 'p1', promiseText: 'send the menu', dueDate: iso(-6), status: 'promised' }] };
const task = { id: 't1', task: 'Order the cake', done: false, leadDays: -30 };
const on = { id: 'e', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-01-01', date: iso(1), guests: [], timeline: [task], vendors: [vendor] };
const off = { ...on, calledOff: { at: '2027-01-01T00:00:00Z', words: '' } };
const backOn = { ...off, calledOff: null };
const lateCalls = (e) => playbookDecisionBoard(e).open.filter((r) => r.status === 'overdue' || /was due|ago/i.test(r.because || '')).length;
const late = (e) => { const today = iso(0); return lateItems(calendarItems(e).items, today).length; };

describe.each([['on', on, true], ['called off', off, false], ['back on', backOn, true]])('%s', (_n, e, shows) => {
  const some = (n) => (shows ? expect(n).toBeGreaterThan(0) : expect(n).toBe(0));
  test('steps', () => {
    expect(taskIsOverdue(task, e)).toBe(shows);
    some(openSteps(e).late.length);
    some(openSteps(e).past.length);
    expect(/late|past|due now/i.test(taskDueLabel(task, e))).toBe(shows);
  });
  test('calls to make', () => some(lateCalls(e)));
  test('risks', () => some((playbookRisks(e)?.items || []).length));
  test('calendar and money rows', () => {
    some(late(e));
    expect(calendarItems(e).items.some((i) => i.kind === 'money')).toBe(true);   // the records stay
  });
  test('people she is hiring', () => {
    const r = deriveVendorAccountability(vendor, e, vendor.promises);
    some(r.overdue);
    some(r.reasons.length);
    expect(r.tier === 'on_track').toBe(!shows);
    expect(/late|resolve/i.test(JSON.stringify(deriveVendorNextAccountabilityAction(vendor, e, vendor.promises)))).toBe(shows);
    expect(!!arrivalAsk(vendor, e)?.overdue).toBe(shows);
  });
  test('the vendor card', () => {
    some(Object.values(getVendorChallengeSummary(vendor, e)).filter((a) => a.level === 'critical' || a.level === 'attention').length);
    some((JSON.stringify([getVendorChallengeSummary(vendor, e), getVendorReadiness(vendor, e)]).match(/days? late/g) || []).length);
  });
  test('nothing is raised', () => {
    some(raiseAll(e).length);
    expect(/late|was due/i.test(JSON.stringify(getVendorNextAction(vendor, e)))).toBe(shows);
  });
  test('the door to the warnings', () => expect(sectionGroups({ event: e }).flatMap((g) => g.rows).some((r) => r.k === 'risks')).toBe(shows));
  test('a step’s due date stays', () => expect(stepWhen(task, e).due).not.toBeNull());
});

// Round 5: certificates, a contact date and a second open vendor. No good state is claimed that is not on file.
const signed = { ...vendor, contractSigned: true, coiStatus: 'requested' };
const certs = {
  requested: signed,
  expired: { ...signed, coiStatus: 'received', coiExpiryDate: iso(-1) },
  received: { ...signed, coiStatus: 'received' },
};
const verified = { ...signed, coiStatus: 'received', coiVerified: true };
const quiet = { id: 'v2', name: 'Sam’s photos', category: 'Photography', status: 'Quoted', lastContactedAt: iso(-25), lastContactSource: 'host-logged' };
const early = { ...signed, arrivalTime: '12:00' };

describe.each([['on', on, true], ['called off', off, false], ['back on', backOn, true]])('%s, with paperwork', (_n, base, shows) => {
  describe.each(Object.entries(certs))('certificate %s', (_s, v) => {
    const e = { ...base, vendors: [v, quiet] };
    test('no warning, and never verified', () => {
      const coi = getVendorCOIState(v, e);
      expect(['critical', 'attention'].includes(coi.level)).toBe(shows);
      expect(coi.level).not.toBe('safe');
      const docs = getVendorChallengeSummary(v, e).documents;
      expect(docs.note).not.toMatch(/verified valid\.$/);
      expect(docs.level).not.toBe('safe');
    });
    test('no step, no bundle, no blocked tile, no checklist row', () => {
      expect(!!coiNextAction(v, e, v.name)).toBe(shows);
      expect(coiHoldsStep(v, e)).toBe(shows);
      expect(vendorObligations(e).some((r) => r.id === 'd_coi_v1')).toBe(shows && _s !== 'received');
      expect(coiBundle(e.vendors, e).total > 0).toBe(shows);
      if (shows) expect(workstreamsFor(e).some((w) => w.blocked)).toBe(_s !== 'received');
      else expect(workstreamsFor(e).some((w) => w.blocked)).toBe(false);
      expect(workstreamsFor(e).every((w) => w.quiet === !shows)).toBe(true);
    });
  });
  test('a verified certificate still says so', () => expect(getVendorChallengeSummary(verified, { ...base, vendors: [verified] }).documents.note).toBe('Contract signed; COI verified valid.'));
  test('silent', () => {
    const e = { ...base, vendors: [quiet] };
    expect(contactState(quiet, new Date(), e).silent).toBe(shows);
    expect(silentVendors(e).length > 0).toBe(shows);
    expect(contactState(quiet, new Date(), e).daysSince).toBe(25);   // the record stays
  });
  test('between vendors', () => expect(deriveVendorPromiseConflicts({ ...base, venueAccessTime: '14:00', vendors: [early, quiet] }).length > 0).toBe(shows));
  test('time-sensitive', () => {
    const e = { ...base, createdAt: iso(0), date: iso(10) };
    expect(playbookDecisionBoard(e).open.some((r) => urgencyOf(r).timeSensitive)).toBe(shows);
  });
});

describe.each([['on', on, true], ['called off', off, false], ['back on', backOn, true]])('%s, no verdict over what was hidden', (_n, base, shows) => {
  test('the card never reads Safe', () => {
    const v = { ...certs.received, status: 'Booked' };
    const r = getHostVendorReadiness(v, { ...base, vendors: [v] });
    expect(r.level === 'attention' || r.level === 'critical').toBe(shows);
    expect(r.level).not.toBe('safe');
    expect(r.label === '').toBe(!shows);
  });
  test('the insurance step never reads All set', () => {
    const s = vendorsPathState({ ...base, vendors: [certs.received] });
    expect(s.coiDone).toBe(shows);
    expect(s.coi.length > 0).toBe(shows);
  });
});

// Round 6: the head count moved after the vendor was told. A called-off plan asks nobody to check a number.
describe.each([['on', on, true], ['called off', off, false], ['back on', backOn, true]])('%s, the guest count moved', (_n, base, shows) => {
  test('check with them', () => {
    const told = { ...vendor, toldWas: { guests: 40 } };
    const e = { ...base, guestMode: 'list', guests: [{ id: 'g1', name: 'Ana' }], vendors: [told] };
    expect(guestsMoved(e, told, null)).toBe(shows);
    expect(told.toldWas.guests).toBe(40);   // the record stays
  });
});
