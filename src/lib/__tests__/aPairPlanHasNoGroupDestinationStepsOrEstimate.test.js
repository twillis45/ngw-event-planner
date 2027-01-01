// ─── A PLAN FOR TWO HAS NO GROUP DESTINATION STEPS AND NO ESTIMATE (owner 12/10/2026) ─
// Two findings from the first 390px look at a Couples Trip:
//   1. the shared destination steps (a visitors bureau's room-block options and
//      group planning kit, welcome bags, the arrivals grid) came up first, written
//      for a group;
//   2. the budget screen showed "$800 · $400 a head · est." with Lean / Mid-range /
//      All-out, the travel family's fallback band, after the owner said no cost band
//      and no per-person cost for this type.
// Both are one declaration on the playbook (`meta.audience: 'pair'`,
// `meta.noCostEstimate: true`), read by shared code that names no type. This file
// holds the two effects, and that no other type changed.
import { isSolemnEvent } from '../solemn';
import { ALL_PLAYBOOKS, DESTINATION_TASKS, playbookChecklist } from '../playbooks';
import { estimateTotalRange } from '../budgetEstimator/totalEstimate';
import { budgetChoices } from '../budgetChoices';

const ev = (type, extra = {}) => ({ id: 'x', type, date: '2027-10-10', endDate: '2027-10-13', guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', venueCity: 'Napa, CA', isDestination: true, ...extra });
const ids = (type) => (playbookChecklist(ev(type), '2026-12-10') || []).map((r) => r.id);
const has = (list, taskId) => list.some((i) => String(i).endsWith(`-${taskId}`) || i === taskId);
const GROUP_STEPS = ['dest_t_cvb', 'dest_t_lodging', 'dest_t_access', 'dest_t_grid', 'dest_t_health', 'dest_t_info', 'dest_t_kidsjob', 'dest_t_welcome'];

describe('the group destination steps', () => {
  test('are tagged on the steps whose words are about a group', () => {
    expect(DESTINATION_TASKS.filter((t) => t.forGroup).map((t) => t.id).sort()).toEqual([...GROUP_STEPS].sort());
    // the one that fits two people is not tagged
    expect(DESTINATION_TASKS.find((t) => t.id === 'dest_t_transport').forGroup).toBeUndefined();
  });
  test('a Couples Trip to a destination gets none of them', () => {
    const list = ids('Couples Trip');
    for (const s of GROUP_STEPS) expect(has(list, s)).toBe(false);
    expect(list.join(' ')).not.toMatch(/room-block|planning kit|welcome bags/i);
  });
  test('Group Trip, and every type that does not declare, gets every one of them, unless the day is one of mourning', () => {
    for (const pb of ALL_PLAYBOOKS) {
      if (pb.meta && pb.meta.audience === 'pair') continue;
      const list = ids(pb.type);
      for (const s of GROUP_STEPS.filter((x) => x === 'dest_t_cvb' || x === 'dest_t_welcome')) expect([pb.type, has(list, s)]).toEqual([pb.type, !isSolemnEvent({ type: pb.type })]);
    }
  });
  test('the declaration is Couples Trip\'s alone', () => {
    expect(ALL_PLAYBOOKS.filter((pb) => pb.meta && pb.meta.audience).map((pb) => `${pb.type}:${pb.meta.audience}`)).toEqual(['Couples Trip:pair']);
  });
});

describe('the cost estimate', () => {
  test('a Couples Trip has none: no band, no per-head figure, no tiers', () => {
    expect(estimateTotalRange({ type: 'Couples Trip', guestCount: 2, date: '2027-10-10', isDestination: true, nights: 3 })).toBeNull();
    expect(budgetChoices(ev('Couples Trip', { guestEstimate: 2 }), {})).toBeNull();
  });
  test('Group Trip and every other type are still estimated from their own band or family', () => {
    for (const pb of ALL_PLAYBOOKS) {
      if (pb.meta && pb.meta.noCostEstimate) continue;
      const est = estimateTotalRange({ type: pb.type, guestCount: 12, date: '2027-10-10', isDestination: false, nights: 0 });
      expect([pb.type, !!(est && est.highTotal > 0)]).toEqual([pb.type, true]);
    }
    const g = estimateTotalRange({ type: 'Group Trip', guestCount: 8, date: '2027-03-06', isDestination: true, nights: 3 });
    expect(g.highTotal).toBeGreaterThan(0);
  });
  test('the declaration is Couples Trip\'s alone', () => {
    expect(ALL_PLAYBOOKS.filter((pb) => pb.meta && pb.meta.noCostEstimate).map((pb) => pb.type)).toEqual(['Couples Trip']);
  });
});
