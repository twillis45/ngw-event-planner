// TRUTH BUG (owner, 12/25/2026): a brunch timeline showed "Shop the groceries and drinks on your list" with a green dot and
// "Done · Mon, Dec 28" while the shopping page said "21 left" (Food 0 of 5, Drinks 0 of 8, Supplies 0 of 8). `done` is a stored tick
// and the list was never asked again. ONE reader answers it (taskEngine.stepIsDone, over shopTaskItems.shopTickContradicted); nothing
// is written and nothing is reopened by an effect. The surfaces that read `row.done` themselves read the shell's one derived view
// (taskEngine.withDerivedDone); the e2e aShopStepIsDoneOnlyWhenItsLinesAreBought drives it in a browser.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playbookChecklist, playbookFoodPlan, getPlaybook } from '@app/lib/playbooks';
import { stepToggleEdit } from '@app/lib/stepToggle';
import { stepIsDone, effectiveDone, checklistProgress } from '@app/lib/taskEngine';
import { withDerivedDone } from '@app/lib/taskEngine';
import { shopTickContradicted, restoreTicks } from '@app/lib/shopTaskItems';
import { taskIsOpenPastWindow } from '@app/lib/taskLead';
import { itemsBoughtByTask } from '@app/lib/shopTaskItems';
import { hostBuysLine } from '@app/lib/playbooks';
import { hostSpending } from '@app/lib/hostSpending';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';

const NOW = new Date('2026-12-25T12:00:00');
const planOf = (type, extra = {}) => {
  const ev = { id: 'e1', type, date: '2026-12-30', guestMode: 'count', guestCount: 10, guestEstimate: 10, vendors: [], guests: [], budget: [], foodGot: {}, ...extra };
  return { ...ev, timeline: playbookChecklist(ev, NOW).map((r) => ({ ...r, done: false })) };
};
const brunch = () => planOf('Brunch');
const ixOf = (ev, re) => ev.timeline.findIndex((r) => re.test(r.task));
const tick = (ev, i) => ({ ...ev, timeline: ev.timeline.map((r, k) => (k === i ? { ...r, done: true } : r)) });

describe('a ticked shop step is done only while the lines its tick buys are bought', () => {
  it('the live report: ticked done, nothing bought → not done, everywhere the engines ask', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const d = tick(ev, i);
    expect(d.timeline[i].done).toBe(true);
    expect(shopTickContradicted(d, d.timeline[i])).toBe(true);
    expect(stepIsDone(d, d.timeline[i])).toBe(false);
    expect(effectiveDone(d, d.timeline[i])).toBe(false);
    expect(checklistProgress(d).open).toBe(checklistProgress(ev).open);
    expect(taskIsOpenPastWindow(d.timeline[i], d, new Date('2026-12-29T12:00:00'))).toBe(taskIsOpenPastWindow(ev.timeline[i], ev, new Date('2026-12-29T12:00:00')));
  });
  it('the real tick marks its lines in the same patch, so it stays done', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const after = { ...ev, ...stepToggleEdit(ev, i, playbookFoodPlan(ev).list).patch };
    expect(stepIsDone(after, after.timeline[i])).toBe(true);
    expect(checklistProgress(after).open).toBe(checklistProgress(ev).open - 1);
  });
  it('a line put back makes it open again; an open step is open', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const after = { ...ev, ...stepToggleEdit(ev, i, playbookFoodPlan(ev).list).patch };
    const back = { ...after, foodGot: { ...after.foodGot, [Object.keys(after.foodGot)[0]]: false } };
    expect(stepIsDone(back, back.timeline[i])).toBe(false);
    expect(stepIsDone(ev, ev.timeline[i])).toBe(false);
  });
  it('a retired step is not reopened (no loop: nothing is written)', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const r = { ...ev, timeline: ev.timeline.map((t, k) => (k === i ? { ...t, done: true, retired: true } : t)) };
    expect(shopTickContradicted(r, r.timeline[i])).toBe(false);
  });
  it('the shell read marks the tick kept and a write puts it back untouched', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const d = tick(ev, i);
    const seen = withDerivedDone(d);
    expect(seen.timeline[i].done).toBe(false);
    expect(restoreTicks(seen.timeline)[i]).toEqual(d.timeline[i]);
    expect(withDerivedDone(ev)).toBe(ev);
  });
});

describe('a step that names its lines is checked; a step that names none keeps the host\'s tick and buys nothing', () => {
  const spent = (ev) => hostSpending(ev, 1).spent;
  it('Birthday: ticking the unnamed decor run writes no purchase and the spend stays $0', () => {
    const ev = planOf('Birthday', { guestCount: 20, guestEstimate: 20 });
    const i = ev.timeline.findIndex((r) => r.provenance && r.provenance.taskId === 't_decor_shop');
    const ed = stepToggleEdit(ev, i, playbookFoodPlan(ev).list);
    expect(ed.patch.foodGot, 'no line is marked bought').toBeUndefined();
    const after = { ...ev, ...ed.patch };
    expect(after.timeline[i].done).toBe(true);
    expect(spent(after)).toBe(spent(ev));
    expect(spent(ev)).toBe(0);
  });
  it('a finished-early run reads done: lines unbought, step names none, the host\'s tick wins', () => {
    const ev = planOf('Birthday', { guestCount: 20, guestEstimate: 20 });
    const i = ev.timeline.findIndex((r) => r.provenance && r.provenance.taskId === 't_decor_shop');
    const list = playbookFoodPlan(ev).list;
    const some = Object.fromEntries(list.filter((l) => l.group === 'Supplies').map((l) => [l.id, true]));
    const d = { ...tick({ ...ev, foodGot: some }, i) };
    expect(list.some((l) => !some[l.id]), 'lines are still unbought').toBe(true);
    expect(stepIsDone(d, d.timeline[i])).toBe(true);
    expect(withDerivedDone(d)).toBe(d);
  });
  it('a line added after shopping reopens the step (the line really is on the list)', () => {
    const ev = brunch(); const i = ixOf(ev, /Shop the groceries/);
    const after = { ...ev, ...stepToggleEdit(ev, i, playbookFoodPlan(ev).list).patch };
    expect(stepIsDone(after, after.timeline[i])).toBe(true);
    const added = { ...after, foodAdd: [{ id: 'add-x', name: 'Extra juice', group: 'Drinks' }] };
    const line = playbookFoodPlan(added).list.find((l) => l.id === 'add-x');
    expect(line, 'the added line is on the list').toBeTruthy();
    expect(Boolean(added.foodGot['add-x'])).toBe(false);
    expect(stepIsDone(added, added.timeline[i])).toBe(false);
  });
  it('a general step covers the WHOLE current list: an added line that shares a word does not shrink it to that line', () => {
    const ev = { ...brunch(), foodAdd: [{ id: 'add-sd', name: 'Soft drinks', group: 'Drinks' }] };
    const i = ixOf(ev, /Shop the groceries/);
    const list = playbookFoodPlan(ev).list;
    const buys = list.filter((l) => l && !l.skipped && hostBuysLine(l)).length;
    expect(buys, 'the list has more than the added line').toBeGreaterThan(1);
    const covers = itemsBoughtByTask(ev.timeline[i].task, list);
    expect(covers.scope).toBe('all');
    expect(covers.ids.length).toBe(buys);
    const bare = tick(ev, i);
    expect(stepIsDone(bare, bare.timeline[i]), 'ticked with nothing bought reads open').toBe(false);
    const real = { ...ev, ...stepToggleEdit(ev, i, list).patch };
    expect(Object.values(real.foodGot).filter(Boolean).length, 'the tick marks every line').toBe(buys);
    expect(stepIsDone(real, real.timeline[i])).toBe(true);
  });
  it('across every playbook: an unnamed shop run never marks a line, a named or general one is checked both ways', () => {
    const bad = []; let named = 0; let unnamed = 0; let steps = 0; let noList = 0; let gated = 0;
    for (const { type } of ALL_PLAYBOOKS) {
      const ev0 = planOf(type); const list = (playbookFoodPlan(ev0) || {}).list || [];
      for (const t of (getPlaybook(type).tasks || []).filter((x) => x.shopClock === true)) {
        const i = ev0.timeline.findIndex((r) => r.provenance && r.provenance.taskId === t.id);
        steps += 1;
        // A step with no row is one the plan's own gate keeps off this plan (whenChoice / whenMode / ...); anything else is a miss.
        if (i < 0) { if (Object.keys(t).some((k) => /^when[A-Z]/.test(k))) gated += 1; else bad.push(type + ':' + t.id + ' has no timeline row and no gate'); continue; }
        if (!list.length) { noList += 1; continue; }
        const covers = itemsBoughtByTask(ev0.timeline[i].task, list);
        const real = { ...ev0, ...stepToggleEdit(ev0, i, list).patch };
        if (covers.scope === 'none') {
          unnamed += 1;
          if (real.foodGot && Object.keys(real.foodGot).length) bad.push(type + ':' + t.id + ' unnamed tick marked lines');
          if (!stepIsDone(tick(ev0, i), tick(ev0, i).timeline[i])) bad.push(type + ':' + t.id + ' unnamed tick reads open');
        } else if (covers.ids.length) {
          named += 1;
          if (stepIsDone(tick(ev0, i), tick(ev0, i).timeline[i])) bad.push(type + ':' + t.id + ' named bare tick reads done');
          if (!stepIsDone(real, real.timeline[i])) bad.push(type + ':' + t.id + ' named real tick reads open');
        }
      }
    }
    expect(bad).toEqual([]);
    expect(named + unnamed + noList + gated, 'every shop step was judged, none skipped silently').toBe(steps);
    expect(named + unnamed).toBeGreaterThan(0);
  });
});

// THE TICK'S WRITE PATH IS THE BASE'S, EXCEPT TWO DIFFERENCES THAT ARE THE OWNER'S TO DECIDE (12/25/2026). This change decides what is
// DISPLAYED done. For every shop step of every playbook one tick marks the lines it marked at 627b980cb and spends the same, EXCEPT:
//   OWNER DECISION 1: a general step on a plan where the host added a line sharing a word ("Soft drinks") marks the whole list ($360, 22
//     lines); the base marked only that line ($12, 1 line). Pinned below. Recommended: keep (the step says the whole list).
//   OWNER DECISION 2: pressing "Check it off" on a stale-ticked step that reads open buys its lines like any open step ($348, 21 lines);
//     the base un-ticked it ($0, nothing bought). Pinned below. Recommended: yes (what reads open does what an open step does).
// The table below was MEASURED on 627b980cb (20 guests, event 12/30/2026, now 12/25/2026, default picks, $0 before) with stepToggleEdit +
// hostSpending(ev, 1).spent; it is a census: change it only on purpose, with the new provenance.
// CHANGED ON PURPOSE (owner ruling 1, 12/16/2026, built 12/26): a tick is not a price she paid, so the same dollar figures are now read as
// unpricedPlanned and spent stays $0 (a line she added with its own cost is paid). Line counts and ids are unchanged.
// CHANGED ON PURPOSE (SP review, 12/26/2026, under ruling 1 of 12/16): a part priced with its dish (the hot dogs with the burgers, cups with the
// tableware) is bought with it and has no price of its own, so it is not one of the prices to add. `asks` is that count.
describe('a tick buys exactly what it bought at 627b980cb', () => {
  const BASE = [
    ['Birthday', 't_decor_shop', 0, 0, []],
    ['Birthday', 't_food_shop', 0, 0, []],
    ['Cookout', 't_meat_shop', 6, 194, ['p_ribs', 'p_chicken', 'p_burgers_dogs', 'p_burgers_dogs_hotdogs', 'p_burgers_dogs_links', 'p_buns'], 4],
    ['Cookout', 't_nonperish_shop', 0, 0, []],
    ['Friendsgiving', 't_shop', 3, 19, ['p_apps', 'p_labels', 'p_cleanup_soap'], 3],
    ['Brunch', 't_shop', 21, 348, null, 13],
    ['Watch Party', 't_nonperish_shop', 0, 0, []],
    ['Game Night', 't_shop', 0, 0, []],
  ];
  const at20 = (type) => planOf(type, { guestCount: 20, guestEstimate: 20 });
  for (const [type, id, lines, spend, ids, asks = 0] of BASE) {
    it(type + ' ' + id + ': ' + lines + ' lines, $' + spend, () => {
      const ev = at20(type);
      const i = ev.timeline.findIndex((r) => r.provenance && r.provenance.taskId === id);
      expect(i, 'the step is on the plan').toBeGreaterThanOrEqual(0);
      const list = playbookFoodPlan(ev).list;
      const ed = stepToggleEdit(ev, i, list);
      const got = Object.keys((ed.patch.foodGot) || {}).filter((k) => ed.patch.foodGot[k]);
      expect(got.length).toBe(lines);
      // A general step (ids null) buys the whole list the host buys; a named step buys exactly the lines the base marked.
      const whole = list.filter((l) => l && !l.skipped && hostBuysLine(l)).map((l) => l.id);
      expect(got.sort()).toEqual([...(ids || whole)].sort());
      expect(hostSpending({ ...ev, ...ed.patch }, 1)).toMatchObject({ spent: 0, unpricedPlanned: spend, unpricedItems: asks });
      expect(hostSpending(ev, 1)).toMatchObject({ spent: 0, unpricedPlanned: 0 });
    });
  }
  it('OWNER DECISION 1: a general step with a host-added line that shares a word marks the whole list, 22 lines and $360 (base: 1 line, $12)', () => {
    const ev = { ...at20('Brunch'), foodAdd: [{ id: 'add-sd', name: 'Soft drinks', group: 'Drinks', cost: 12 }] };
    const i = ixOf(ev, /Shop the groceries/);
    const list = playbookFoodPlan(ev).list;
    const buys = list.filter((l) => l && !l.skipped && hostBuysLine(l)).length;
    const ed = stepToggleEdit(ev, i, list);
    expect(Object.values(ed.patch.foodGot).filter(Boolean).length).toBe(buys);
    expect(buys).toBe(22);
    // $360 marked: the $12 line she added is paid; 13 of the other 21 have a price to add.
    expect(hostSpending({ ...ev, ...ed.patch }, 1)).toMatchObject({ spent: 12, unpricedPlanned: 348, unpricedItems: 13 });
  });
  it('OWNER DECISION 2: pressing a stale-ticked step that reads open buys its lines, 21 lines and $348 (base: un-ticked it, $0)', () => {
    const ev = tick(at20('Brunch'), ixOf(at20('Brunch'), /Shop the groceries/));
    const i = ixOf(ev, /Shop the groceries/);
    expect(stepIsDone(ev, ev.timeline[i]), 'it reads open').toBe(false);
    const ed = stepToggleEdit(ev, i, playbookFoodPlan(ev).list);
    const after = { ...ev, ...ed.patch };
    expect(after.timeline[i].done, 'the press ticks it, it does not un-tick it').toBe(true);
    expect(Object.values(after.foodGot).filter(Boolean).length).toBe(21);
    expect(hostSpending(after, 1)).toMatchObject({ spent: 0, unpricedPlanned: 348, unpricedItems: 13 });
    expect(hostSpending(ev, 1)).toMatchObject({ spent: 0, unpricedPlanned: 0 });
  });
});

describe('no surface reads a timeline step done on its own', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const root = path.resolve(here, '../..');
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  it('the shell reads its event through the one derived view, and writes restore the stored tick', () => {
    const shell = read('hostv2/src/HostShellV2.jsx');
    expect(shell).toMatch(/const event = useMemo\(\(\) => withDerivedDone\(/);
    expect(shell).toMatch(/restoreTicks\(obj\.timeline\)/);
    expect(shell, 'a copy saved from the derived event keeps the stored ticks').toMatch(/restoreTicks\(event\.timeline\)/);
    expect(shell).not.toMatch(/contradictedShopSteps|reopened — /);
  });
  it('engines that decide open/done ask stepIsDone; the raw-read list only shrinks', () => {
    // Raw `t.done` readers in lib engines, as of 12/25/2026. Every one is listed with its file so a NEW one fails. taskEngine owns the reader.
    // checklistPhases reads the rows of the shell's derived event; openSteps' catch fallback and shopTaskItems' own reader are the reader's.
    const RAW_OK = { 'tripFood.js': 1, 'partOwners.js': 1, 'vendorIntelligence.js': 1, 'decisionMemory.js': 1, 'checklistPhases.js': 1, 'openSteps.js': 2, 'shopTaskItems.js': 2 };
    const libDir = path.join(root, 'src/lib');
    const found = {};
    for (const f of fs.readdirSync(libDir).filter((x) => /\.js$/.test(x) && x !== 'taskEngine.js')) {
      const n = read('src/lib/' + f).split('\n').filter((l) => !/^\s*\/\//.test(l) && /\b(t|task|step)\.done\b/.test(l) && !/stepIsDone/.test(l)).length;
      if (n) found[f] = n;
    }
    const over = Object.entries(found).filter(([f, n]) => n > (RAW_OK[f] || 0)).map(([f, n]) => f + ' ' + n);
    expect(over).toEqual([]);
  });
});
