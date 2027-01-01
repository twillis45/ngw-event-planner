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
