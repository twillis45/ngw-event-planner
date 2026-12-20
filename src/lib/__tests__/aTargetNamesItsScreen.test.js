// A TARGET'S LABEL NAMES THE SCREEN ITS ROUTE LANDS ON. "Open the timeline" landed on the sheet titled "Your checklist"
// (routeResolver: tab 'Timeline' -> the tasks sheet), so a risk's "Plan for this" named one place and opened another.
const { targetFor, riskTargetFor } = require('../stepTarget');
const { resolveRoute } = require('../routeResolver');
const { ALL_PLAYBOOKS } = require('../playbooks');

const EV = { id: 'e1', name: 'x', type: 'Wedding', date: '2027-06-01', guests: [], vendors: [], budget: [], timeline: [] };

test('the timeline target says checklist and lands on the checklist sheet', () => {
  const t = targetFor('timeline', EV);
  expect(t.label).toBe('Open your checklist');
  expect(resolveRoute(t.route).kind).toBe('tasks');
});
test('the schedule target says The Day and lands on the Day', () => {
  const t = targetFor('schedule', EV);
  expect(t.label).toBe('Open The Day');
  expect(resolveRoute(t.route).kind).toBe('stage:day');
});
test('every risk that targets timeline or schedule has a label that names where it lands', () => {
  const bad = [];
  let n = 0;
  for (const pb of ALL_PLAYBOOKS) for (const r of pb.risks || []) {
    if (r.target !== 'timeline' && r.target !== 'schedule') continue;
    n++;
    const t = riskTargetFor({ ...EV, type: pb.type }, r);
    const kind = resolveRoute(t.route).kind;
    const ok = (r.target === 'timeline' && kind === 'tasks' && /checklist/i.test(t.label)) || (r.target === 'schedule' && kind === 'stage:day' && /The Day/.test(t.label));
    if (!ok) bad.push(`${pb.type}:${r.id} "${t.label}" -> ${kind}`);
  }
  expect(n).toBeGreaterThan(10);
  expect(bad).toEqual([]);
});
test('a risk about how the day itself runs opens The Day', () => {
  const ids = { Wedding: 'r_timeline', 'Baby Shower': 'r_overwhelm' };
  let seen = 0;
  for (const pb of ALL_PLAYBOOKS) {
    const r = (pb.risks || []).find((x) => x.id === ids[pb.type]);
    if (r) { seen++; expect(r.target).toBe('schedule'); }
  }
  expect(seen).toBe(2);
});
