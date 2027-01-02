// A STEP TICKS ONLY THE LINES IT NAMES (rule gap 3, 1/2/2027).
// "Set up a repeatable shopping list" (Watch Party) ticked the whole list off the word "shopping", and other playbook steps ticked lines off
// a shared word ("red" in red drink ticked red velvet cake). A playbook step now declares what its tick buys, by line id (`buys`, with
// `buysByAnswer` beside `copyByAnswer`; 'all' for a whole shop). Words are read only for a step the host wrote, which declares nothing.
import { describe, it, expect } from 'vitest';
import { ALL_PLAYBOOKS, getPlaybook, playbookChecklist, playbookFoodPlan, hostBuysLine } from '@app/lib/playbooks';
import { everyDeclaredStep } from '@app/lib/stepTarget';
import { stepToggleEdit } from '@app/lib/stepToggle';
import { buysFor } from '@app/lib/shopTaskItems';

const NOW = new Date('2026-12-25T12:00:00');
const BUY_WORD = /\b(buy|shop|shopping|groceries|grocery)\b/i; // shopTaskItems' own gate: only such a lead can tick
const variants = (t) => [t.label, t.labelWithoutCaterer, t.smallLabel, t.tooLate, t.whenBudgetAndCountSet,
  ...Object.values(t.copyByAnswer || {}).flatMap((m) => Object.values(m)),
  ...Object.values(t.labelByMode || {})].filter((x) => typeof x === 'string');
const couldTick = (t) => variants(t).some((l) => BUY_WORD.test(l.split(/[:.;—]/)[0]));
const declared = (t) => [t.buys, ...Object.values(t.buysByAnswer || {}).flatMap((m) => Object.values(m))].filter((x) => x !== undefined);
const planOf = (type, foodChoices = {}) => {
  const ev = { id: 'e1', type, date: '2026-12-30', guestMode: 'count', guestCount: 20, guestEstimate: 20, vendors: [], guests: [], budget: [], foodGot: {}, foodChoices };
  return { ...ev, timeline: playbookChecklist(ev, NOW).map((r) => ({ ...r, done: false })) };
};
// Each call answered each way, one at a time, plus no answer at all.
const choicesFor = (pb) => [{}, ...(pb.decisions || []).flatMap((d) => (d.options || []).map((o) => ({ [d.id]: typeof o === 'string' ? o : o.label || o.id })))];
const markedBy = (ev, i, list = playbookFoodPlan(ev).list) => Object.keys((stepToggleEdit(ev, i, list).patch || {}).foodGot || {}).sort();

describe('a step ticks only the lines it names', () => {
  it('the Watch Party repeatable list is a list to set up: ticking it buys nothing', () => {
    const ev = planOf('Watch Party', { tourney_span: 'Following the whole run' });
    const i = ev.timeline.findIndex((r) => r.provenance && r.provenance.taskId === 't_repeatable_list');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(playbookFoodPlan(ev).list.filter(hostBuysLine).length).toBeGreaterThan(5);
    expect(markedBy(ev, i)).toEqual([]);
  });

  it('every playbook step whose words could tick a line declares what it buys', () => {
    const missing = []; let judged = 0;
    for (const { type } of ALL_PLAYBOOKS) {
      for (const t of everyDeclaredStep(getPlaybook(type))) {
        if (!couldTick(t)) continue;
        judged += 1;
        if (t.buys === undefined) missing.push(`${type}:${t.id}`);
        if (declared(t).some((b) => b !== 'all' && !Array.isArray(b))) missing.push(`${type}:${t.id} buys is neither a list of line ids nor 'all'`);
      }
    }
    expect(missing).toEqual([]);
    expect(judged).toBeGreaterThan(20);
  });

  it('every declared id is a line some playbook writes', () => {
    const bad = [];
    const everywhere = new Set(ALL_PLAYBOOKS.flatMap(({ type }) => (getPlaybook(type).purchases || []).map((p) => p.id)));
    for (const { type } of ALL_PLAYBOOKS) {
      const pb = getPlaybook(type);
      const own = new Set((pb.purchases || []).map((p) => p.id));
      const authored = new Set((pb.tasks || []).map((t) => t.id));
      for (const t of everyDeclaredStep(pb)) {
        // A step the playbook writes names its own lines; a shared step (cook lever) names a line another playbook has.
        const ids = authored.has(t.id) ? own : everywhere;
        for (const id of declared(t).filter(Array.isArray).flat()) if (!ids.has(id)) bad.push(`${type}:${t.id} → ${id}`);
      }
    }
    expect(bad).toEqual([]);
  });

  // One case per playbook, so no case outgrows the time limit; the floor is counted over all of them.
  let ticks = 0;
  it.each(ALL_PLAYBOOKS.map((p) => p.type))('%s: on every answer, a tick marks no line its step did not declare', (type) => {
    const bad = [];
    const pb = getPlaybook(type);
    const steps = new Set(everyDeclaredStep(pb).map((t) => t.id));
    for (const choice of choicesFor(pb)) {
      const ev = planOf(type, choice);
      let list; // the plan's list, built once and only when a step on it could tick
      ev.timeline.forEach((row, i) => {
        const id = row.provenance && row.provenance.taskId;
        if (!steps.has(id) || !BUY_WORD.test(String(row.task).split(/[:.;—]/)[0])) return;
        list = list || playbookFoodPlan(ev).list;
        const got = markedBy(ev, i, list);
        if (!got.length) return;
        ticks += 1;
        const names = buysFor(ev, row); // what the step declares for THIS answer
        if (names === 'all') return;
        const extra = got.filter((line) => !(names || []).includes(line));
        if (extra.length) bad.push(`${type}:${id} ${JSON.stringify(choice)} ticked ${extra.join(' ')}`);
      });
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });
  it('the sweep above saw the ticks it is there to judge', () => {
    expect(ticks).toBeGreaterThan(100);
  });

  it('a named-lines step does not tick a line she added that only shares a word', () => {
    const ev = { ...planOf('Friendsgiving'), foodAdd: [{ id: 'add-tp', name: 'Turkey platter', group: 'Supplies' }] };
    const i = ev.timeline.findIndex((r) => r.provenance && r.provenance.taskId === 't_buy_bird');
    expect(markedBy(ev, i)).toEqual(['p_turkey']);
  });

  it('a step the host wrote declares nothing, so its words are still read', () => {
    const ev = { ...planOf('Friendsgiving'), timeline: [{ id: 'mine', task: 'Buy the turkey', done: false }] };
    expect(markedBy(ev, 0)).toContain('p_turkey');
  });
});
