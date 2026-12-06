// ─── A STEP THE PLAN HANDLED READS DONE, ONE PREDICATE (12/6/2026) ───────────
//
// Found fixing #502: the checklist's "All N done" and its "N of M" read
// checklistProgress, which counts a step the plan already handled (a trip step,
// "your plan did this") as done. But on a PARTLY finished list the shell drew
// those same steps as open rows, unchecked, so the count said done while the
// row looked open. Owner rule 11/24/2026, FINISHED WORK COLLAPSES, and the
// truthfulness rule: one source for done.
//
// One predicate, lib/taskEngine checklistStepDone (ticked, or handled by the
// plan; never a retired step), and one split of the list, checklistRows, that
// the shell's open rows, its done shelf and every count read. This sweeps every
// playbook's drafted checklist and every sample, as drafted and with the first
// open step ticked: the rows drawn done are exactly the steps counted done.
jest.mock('@app/lib/failureTelemetry', () => require('../failureTelemetry'), { virtual: true });
jest.mock('@app/lib/playbooks', () => require('../playbooks'), { virtual: true });
jest.mock('@app/lib/artworkMarks', () => require('../artworkMarks'), { virtual: true });
jest.mock('@app/lib/welcomeGate', () => require('../welcomeGate'), { virtual: true });
jest.mock('@app/lib/eventDates', () => require('../eventDates'), { virtual: true });
jest.mock('@app/lib/customEventStore', () => require('../customEventStore'), { virtual: true });
jest.mock('@app/lib/eventIds', () => require('../eventIds'), { virtual: true });
jest.mock('@app/lib/inviteTone', () => require('../inviteTone'), { virtual: true });
jest.mock('@app/theme/palette', () => require('../../theme/palette'), { virtual: true });
jest.mock('@app/data/sampleEventsExtra', () => require('../../data/sampleEventsExtra'), { virtual: true });
jest.mock('@app/data/sampleEventsDMV', () => require('../../data/sampleEventsDMV'), { virtual: true });
jest.mock('@app/data/wandaGoldEvent', () => require('../../data/wandaGoldEvent'), { virtual: true });
jest.mock('@app/data/repastSampleEvent', () => require('../../data/repastSampleEvent'), { virtual: true });

const { ALL_SAMPLES } = require('../../../hostv2/src/eventPool.js');
const pbm = require('../playbooks');
const te = require('../taskEngine');

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOut = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(12, 0, 0, 0); return iso(d); };

// Every playbook's drafted checklist (the shell's draftTimeline shape) on a
// plan with a date, a venue and a head count, and every sample as it ships.
const drafted = () => {
  const out = [];
  for (const pb of pbm.ALL_PLAYBOOKS) {
    const ev = { id: `ev-${pb.type}`, type: pb.type, name: 'N', date: dayOut(60), startTime: '15:00', startTimeSource: 'host',
      venue: 'Elm Court Hall', venueKind: 'venue', venueCity: 'Springfield, VA', guestMode: 'count', guestCount: 40,
      guests: [], vendors: [], budget: [], timeline: [] };
    let rows = [];
    try { rows = pbm.playbookChecklist(ev) || []; } catch (_e) { rows = []; }
    ev.timeline = rows.map((r) => ({ id: r.id, week: r.week || '', leadDays: r.leadDays != null ? r.leadDays : null, task: r.task || '', done: false, owner: '', category: r.category || '' }));
    out.push(ev);
  }
  return out.concat(ALL_SAMPLES.map((e) => ({ ...e })));
};
// Each plan as drafted, and again with its first open step ticked by the host.
const states = () => drafted().flatMap((ev) => {
  const tl = ev.timeline || [];
  const k = tl.findIndex((t) => t && !t.retired && !t.done && !te.timelineStepResolved(ev, t));
  if (k < 0) return [ev];
  return [ev, { ...ev, id: ev.id + '+1', timeline: tl.map((t, i) => (i === k ? { ...t, done: true } : t)) }];
});

test('the predicate: ticked, or handled by the plan; never a retired step', () => {
  const ev = { id: 'c', type: 'Birthday', timeline: [] };
  expect(te.checklistStepDone(ev, { id: 'a', task: 'Hang the lights', done: true })).toBe(true);
  expect(te.checklistStepDone(ev, { id: 'b', task: 'Hang the lights' })).toBe(false);
  expect(te.checklistStepDone(ev, { id: 'r', task: 'Book a sitter', done: true, retired: true })).toBe(false);
  expect(te.checklistStepDone(ev, null)).toBe(false);
  expect(te.checklistRows(null)).toEqual({ open: [], done: [] });
});

test('every playbook and sample: the rows drawn done are exactly the steps counted done', () => {
  const bad = [];
  let partlyHandled = 0; let checked = 0;
  for (const ev of states()) {
    const live = (ev.timeline || []).map((t, i) => ({ t, i })).filter((x) => x.t && !x.t.retired);
    if (!live.length) continue;
    checked += 1;
    const { open, done } = te.checklistRows(ev);
    const p = te.checklistProgress(ev);
    // The split covers the live list once, keeping each row's stored index.
    if (open.length + done.length !== live.length) bad.push(`${ev.id}: rows ${open.length}+${done.length} ≠ ${live.length} live`);
    if (done.length !== p.done || open.length !== p.open || live.length !== p.total) bad.push(`${ev.id}: drawn ${done.length} done / ${open.length} open, counted ${p.done} / ${p.open}`);
    for (const x of done) {
      if (ev.timeline[x.i] !== x.t) bad.push(`${ev.id}: done row ${x.t.id} lost its index`);
      if (!te.checklistStepDone(ev, x.t)) bad.push(`${ev.id}: ${x.t.id} drawn done, predicate says open`);
    }
    for (const x of open) if (te.checklistStepDone(ev, x.t)) bad.push(`${ev.id}: ${x.t.id} drawn open, predicate says done`);
    // The case the bug lived in: a partly finished list holding a step the plan
    // handled that she never ticked. It must sit with the done rows.
    const handled = live.filter((x) => !x.t.done && te.timelineStepResolved(ev, x.t));
    if (handled.length && p.open > 0) {
      partlyHandled += 1;
      for (const x of handled) if (!done.some((d) => d.t === x.t)) bad.push(`${ev.id}: plan-handled ${x.t.id} drawn open`);
    }
  }
  expect(bad).toEqual([]);
  // Floors: the sweep reached every playbook, and the partly-handled case is real.
  expect(checked).toBeGreaterThanOrEqual(pbm.ALL_PLAYBOOKS.length);
  expect(partlyHandled).toBeGreaterThan(0);
});
