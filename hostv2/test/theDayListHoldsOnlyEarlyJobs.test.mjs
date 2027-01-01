// 3.7 (audit batch 9, CHECKS-batch9.md): "Before guests arrive" holds only jobs due before
// the start; later jobs sit under During or After; each job once.
import { describe, it, expect } from 'vitest';
import { ALL_PLAYBOOKS } from '../../src/lib/playbooks';
import { dayOfList, dayOfGroups } from '../../src/lib/dayOfEdits';

// An ordinary id, as a saved plan has one: the first version matched `pbt-x-` and passed only because the id was "x".
const ID = 'ev-k3j9q2';
const plan = (p) => ({ id: ID, type: p.type, date: '2027-03-06', startTime: '15:00', guestCount: 30, venueKind: 'home', timeline: [],
  ...(/trip/i.test(p.type) ? { isDestination: true, endDate: '2027-03-09' } : {}) });
const AFTER_THE_START = /T0\s*\+/;
const BEFORE_THE_START = /T0\s*-/;

describe('the day-of list', () => {
  it('no playbook puts a job due after the start, or a clean-up, before guests arrive', () => {
    const wrong = [];
    for (const p of ALL_PLAYBOOKS) {
      const l = dayOfList(plan(p));
      if (!l) continue;
      for (const i of l.items.filter((x) => (x.slot || 'before') === 'before')) {
        const t = (p.tasks || []).find((x) => i.key === `pbt-${ID}-${x.id}`);
        if (t && (AFTER_THE_START.test(String(t.when)) || (t.phase === 'cleanup' && !BEFORE_THE_START.test(String(t.when))))) wrong.push(`${p.type}: ${i.label}`);
        if (new RegExp(`^pb-ros-${ID}-(program|arrival|cleanup)`).test(i.key)) wrong.push(`${p.type}: ${i.label}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('the repast: leftovers are After, the to-go plates are During, every job once', () => {
    const l = dayOfList(plan(ALL_PLAYBOOKS.find((p) => p.type === 'Repast')));
    const slot = (key) => l.items.find((i) => i.key === `pbt-${ID}-${key}`).slot;
    expect(slot('t_reset')).toBe('after');
    expect(slot('t_plates')).toBe('during');
    const shown = dayOfGroups(l.items).flatMap((g) => g.rows.map((r) => r.key));
    expect([...shown].sort()).toEqual(l.items.map((i) => i.key).sort());
    expect(dayOfGroups(l.items).map((g) => g.label)).toEqual([null, 'During', 'After']);
  });

  it('a job due at the party with no offset in its step is During, set-up stays before', () => {
    const wedding = dayOfList(plan(ALL_PLAYBOOKS.find((p) => p.type === 'Wedding')));
    expect(wedding.items.find((i) => i.key === `pbt-${ID}-t_dayof`).slot).toBe('during');
    const feast = dayOfList(plan(ALL_PLAYBOOKS.find((p) => p.type === 'Sunday Dinner')));
    const slot = (key) => feast.items.find((i) => i.key === `pbt-${ID}-${key}`).slot;
    expect([slot('t-cook-day'), slot('t-grace'), slot('t-wrap-plates')]).toEqual([undefined, 'during', 'after']);   // no slot: before
  });

  it('a pre-clean timed before the start stays before guests arrive, never After', () => {
    for (const type of ['Housewarming', 'Engagement Party', 'Anniversary', 'Retirement Party', 'Vow Renewal']) {
      const l = dayOfList(plan(ALL_PLAYBOOKS.find((p) => p.type === type)));
      const pre = l.items.find((i) => i.key === `pbt-${ID}-t_clean_pre`);
      expect([type, pre && (pre.slot || 'before')]).toEqual([type, 'before']);
    }
  });

  it('a real plan splits: at least as many plans have a later group as the probe counted', () => {
    const split = ALL_PLAYBOOKS.filter((p) => dayOfGroups((dayOfList(plan(p)) || { items: [] }).items).length > 1);
    expect(split.length).toBeGreaterThanOrEqual(33);
  });
});
