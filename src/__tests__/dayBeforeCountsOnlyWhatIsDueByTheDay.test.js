// A STEP OWED AFTER THE DAY NEEDS NOBODY BEFORE IT (owner 12/30/2026: the Checklist tile said "Needs you" two days out for three
// steps due after the party). Made-up event.
import { buildDayBeforePlan } from '../lib/dayBefore';

const step = (id, leadDays) => ({ id, task: 'Step ' + id, done: false, leadDays, week: '' });
const event = (timeline) => ({ id: 'e2e-after', name: 'Test Cookout', type: 'Cookout', date: '2026-12-31', guestMode: 'count', guestEstimate: 12, vendors: [], budget: [], guests: [], createdAt: '2026-11-20', timeline });
const tasks = (now, timeline) => buildDayBeforePlan(event(timeline), new Date(now)).sections.find((s) => s.key === 'tasks');

describe.each(['2026-12-29T10:00:00', '2026-12-30T10:00:00', '2026-12-31T10:00:00'])('the day-before plan on %s', (now) => {
  test('counts no step that is due after the event', () => {
    const t = tasks(now, [step('a', 2), step('b', 3), step('c', 7)]);
    expect([t.open, t.items, t.route]).toEqual([0, [], null]);
  });
  test('still counts the steps due by the day', () => {
    const t = tasks(now, [step('before', -1), step('day', 0), step('after', 2)]);
    expect([t.open, t.items]).toEqual([2, ['Step before', 'Step day']]);
  });
});
