// Owner 12/30/2026, "trim late list": on the event day the Late list holds only what can still be done today, under short names.
import { dayLate, DAY_LATE_REACH } from '../dayLate';
import { calendarItems } from '../planCalendar';
import { playbookChecklist } from '../playbooks';
import { shortStepName } from '../dayOfEdits';

const TODAY = '2026-12-30';
const NOW = new Date(TODAY + 'T13:21:00');
beforeEach(() => jest.useFakeTimers().setSystemTime(NOW));
afterEach(() => jest.useRealTimers());

const base = { id: 'd', type: 'Birthday', name: 'Day', date: TODAY, startTime: '13:00', createdAt: '2026-11-01T12:00:00Z', guestMode: 'count', guestCount: 8, guests: [],
  vendors: [{ id: 'v1', name: 'Test Florist', category: 'Florist', status: 'Booked' }] };
const event = () => ({ ...base, timeline: [...playbookChecklist(base, new Date('2026-11-01T12:00:00Z')), { id: 'mine', task: 'Press the tablecloths', leadDays: -30, done: false }] });
const run = () => { const e = event(); return dayLate(e, calendarItems(e).items, TODAY); };

test('it keeps what can be done today and says what it hides', () => {
  const { rows, hidden } = run();
  const kept = rows.map((r) => r.name);
  expect(kept).toEqual(expect.arrayContaining(['Press the tablecloths', 'Decor, balloons, drinks, paper goods, favors run', 'Food + pick up the cake']));
  for (const gone of [/^Send invites/, /^Chase non-responders/, /renting a room/]) {
    expect(kept.filter((n) => gone.test(n))).toEqual([]);
    expect(hidden.filter((h) => gone.test(h.label))).toHaveLength(1);
  }
  // The theme is a note (owner 1/2/2027): never late, so it is in neither list.
  expect([...kept, ...hidden.map((h) => h.label)].filter((n) => /pick a theme/i.test(n))).toEqual([]);
  expect(DAY_LATE_REACH).toBe(7);
});

test('a short name only cuts what is there', () => {
  expect(shortStepName('Serve food throughout, especially foods high in protein and healthy fat. Keep drinks out')).toEqual({ name: 'Serve food throughout', short: true });
  expect(shortStepName('Keep an A-list and a B-list, and do not count on a share of guests declining').name).toBe('Keep an A-list and a B-list');
  // A list and an opening "If" are not cut into something that says less than the step.
  for (const whole of ['Check the place for level or ramp access, adequate parking, and enough restrooms', 'If you are renting a room, and it seats fewer, ask for its seated capacity first']) {
    expect(shortStepName(whole)).toEqual({ name: whole, short: false });
  }
});

// Owner 12/31/2026: the short name keeps the safety words (alcohol cutoff, safe ride) even if it runs long. Every playbook step.
const SAID = /stop (serving|pouring)|last call|cut[- ]?off|over-?serv|ride-?shar|safe[- ]rides?|rides check|check rides|line up a ride|rides home|designated[- ]driver|\bDD\b|\bsober\b|\bimpaired\b|anyone (who )?(drank|has been drinking)/gi;
const said = (s) => (String(s).match(SAID) || []).map((w) => w.toLowerCase());
const playbookSteps = () => {
  const fs = require('fs'); const path = require('path'); const dir = path.join(__dirname, '../playbooks/data');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => Object.values(require(path.join(dir, f))))
    .flatMap((pb) => (pb && pb.tasks) || []);
};

test('no short name drops a safety word, on any playbook step', () => {
  const steps = playbookSteps().filter((t) => said(t.label).length);
  expect(steps.length).toBeGreaterThanOrEqual(12);
  const dropped = steps.filter((t) => said(shortStepName(t.label).name).join() !== said(t.label).join()).map((t) => `${t.id}: ${shortStepName(t.label).name}`);
  expect(dropped).toEqual([]);
});

test('a safety step keeps its own words through the last safety sentence, and is shown whole', () => {
  const rules = playbookSteps().find((t) => t.id === 't_host_rules');
  const s = shortStepName(rules.label);
  expect(s.safety).toBe(true);
  expect(s.name).toContain('Stop serving alcohol at least an hour before the end. Check your state\'s rules. Line up safe rides home with ride-sharing, taxis or non-drinking designated drivers');
  expect(rules.label.startsWith(s.name)).toBe(true);           // only cut, never reworded
  // Owner 12/31/2026: the guidance's own attribution stays with it.
  expect(run().rows.find((r) => r.name === s.name).safety).toBe(true);
});

// Owner 12/31/2026: a safe-ride step is on the day's Late list past the 7-day and phase rules, on every playbook.
test.each([
  ['Bachelor Party', ['t_rides']],
  ['Holiday Party', ['t_rides_plan']],
  ['Day Party', ['t_rsvp']],
  ['Bachelorette Party', ['t_book', 't_safety']],
])('%s: the safe-ride steps are on the day’s Late list', (type, ids) => {
  const e0 = { ...base, type, vendors: [] };
  const e = { ...e0, timeline: playbookChecklist(e0, new Date('2026-11-01T12:00:00Z')) };
  const listed = dayLate(e, calendarItems(e).items, TODAY).rows.map((r) => r.stepId);
  expect(listed).toEqual(expect.arrayContaining(ids.map((id) => 'pbt-' + base.id + '-' + id)));
});
