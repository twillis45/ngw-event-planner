// A headcount the app supplied ("typical") is never read back as one she gave, and is still asked (audit G5, owner-approved 12/29/2026).
import { guestQuestions } from '../guestPath';
import { answerPlanQuestion } from '../askPlan';
import { buildAssembleRevealStages } from '../assembleRevealEngines';
import { isDormant } from '../disclosure';
import { attendanceAdjustment } from '../hostIntel';
import { guestCountNotice } from '../guestCountFor';

const EV = (source, over = {}) => ({ id: 'e1', type: 'Birthday', date: '2028-06-01', guestEstimate: 40, guestCountSource: source, guests: [], vendors: [], budget: [], ...over });
const typical = EV('playbook-typical');
const hers = EV('host');
const legacy = EV(undefined);

test('the count question is still asked, until she answers it', () => {
  expect(guestQuestions(typical)).toContain('count');
  expect(guestQuestions(hers)).not.toContain('count');
  expect(guestQuestions(legacy)).not.toContain('count');   // no source recorded: hers, not asked again
  expect(guestQuestions({ ...typical, guestCount: 40 })).not.toContain('count');   // locked
});

test('"how many are coming" says it is typical', () => {
  const r = answerPlanQuestion('how many guests are coming?', { guests: 40, guestNotice: guestCountNotice(typical) });
  expect(r.answer).toBe(guestCountNotice(typical));
  expect([r.answer, ...r.basis].join(' ')).not.toMatch(/your entered|planning around/i);
  expect(r.basis).toEqual(['Typical for this kind of event, not a number you gave.']);
  expect(answerPlanQuestion('how many guests are coming?', { guests: 40, guestNotice: null }).answer).toMatch(/planning around 40/);
});

test('the reveal does not call it recorded', () => {
  const card = (e) => (buildAssembleRevealStages(e, null, null, {}) || []).find((s) => s && s.key === 'guests');
  expect(card(typical).what).toMatch(/\(typical\)/);
  expect(card(typical).why).toBe(guestCountNotice(typical));
  expect(card(typical).why).not.toMatch(/recorded/i);
  expect(card(hers).what).not.toMatch(/typical/);
  expect(card(hers).why).toMatch(/Headcount recorded/);
});

test('a typical count is not her having started', () => {
  expect(isDormant('planningHealth', typical)).toBe(true);
  expect(isDormant('planningHealth', hers)).toBe(false);
  expect(isDormant('planningHealth', EV('playbook-typical', { guests: [{ name: 'A' }] }))).toBe(false);
});

test('past turnout does not resize a number she never gave', () => {
  const obs = ['a', 'b', 'c', 'd', 'e'].map((eventId) => ({ eventId, date: new Date().toISOString().slice(0, 10), estimate: 40, actual: 34 }));
  const profile = { hostIntelligence: { version: 1, eventsObserved: 5, domains: { attendance: { observations: obs } } } };
  expect(attendanceAdjustment(profile, hers).applied).toBe(true);
  expect(attendanceAdjustment(profile, typical).applied).toBe(false);
  expect(attendanceAdjustment(profile, typical).because).toBeNull();
});
