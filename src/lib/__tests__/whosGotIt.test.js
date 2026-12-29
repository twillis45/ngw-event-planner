// "Who's got it" (owner approved 12/28/2026, WHO-GOT-IT.md items 1 and 2): the jobs a new person can take are the real dish, item or step,
// and changing who has a job clears the old confirmation, whichever writer changed it.
import { dropStaleConfirmations } from '../helperResponsibility';
import { openJobs, giveJobPatch } from '../openJobs';
import { playbookCapacity, playbookFoodPlan } from '../playbooks';

const base = {
  type: 'Cookout', date: '2027-07-04', guestMode: 'count', guestEstimate: 20, venueKind: 'home', guests: [{ id: 'g1', name: 'Ben Cole' }],
  timeline: [
    { id: 't1', task: 'Name the grill master', leadDays: 20 },
    { id: 't2', task: 'Buy the ice', leadDays: 1 },
    { id: 't3', task: 'Run the grill', owner: 'Sam Okafor', leadDays: 1 },
    { id: 't4', task: 'Old one', leadDays: 30, done: true },
    { id: 't5', task: 'Gone', leadDays: 30, retired: true },
  ],
};
const jobs = (ev) => openJobs(ev, { foodPlan: playbookFoodPlan(ev), capacity: playbookCapacity(ev) });

describe('openJobs: only things in the plan with nobody on them', () => {
  test('food nobody has, gear still to get with how many, then her own steps soonest first', () => {
    const j = jobs(base);
    expect(j.food.map((x) => x.label)).toContain('Cornbread');
    expect(j.food.map((x) => x.label)).toContain('Potato salad');
    expect(j.gear.length).toBeGreaterThan(0);
    expect(j.gear.every((x) => x.count > 0)).toBe(true);
    expect(j.steps.map((x) => x.label)).toEqual(['Name the grill master', 'Buy the ice']);
  });
  test('a job someone has leaves the list', () => {
    const j = jobs(base);
    const dish = j.food[0]; const item = j.gear[0];
    const after = jobs({ ...base, ...giveJobPatch(base, { kind: 'food', id: dish.id }, 'Ben Cole'), ...giveJobPatch(base, { kind: 'gear', id: item.id }, 'Ben Cole') });
    expect(after.food.map((x) => x.id)).not.toContain(dish.id);
    expect(after.gear.map((x) => x.id)).not.toContain(item.id);
  });
  test('each kind is written where it already lives', () => {
    expect(giveJobPatch(base, { kind: 'food', id: 'p_cornbread' }, 'Ben Cole')).toEqual({ foodOwner: { p_cornbread: 'Ben Cole' } });
    expect(giveJobPatch(base, { kind: 'gear', id: 'canopies' }, 'Ben Cole')).toEqual({ capacityHelpers: { canopies: 'Ben Cole' } });
    expect(giveJobPatch(base, { kind: 'step', id: 't2' }, 'Ben Cole', 'g1').timeline[1]).toMatchObject({ id: 't2', owner: 'Ben Cole', guestId: 'g1' });
  });
});

describe('dropStaleConfirmations: a new person always starts at Not confirmed', () => {
  const ev = { ...base, foodOwner: { p_cornbread: 'Jordan Ellis' }, capacityHelpers: {}, helperConfirmed: { p_cornbread: true, t3: true } };
  test('a dish handed to someone else loses the old yes; the other yes stays', () => {
    const out = dropStaleConfirmations(ev, { foodOwner: { p_cornbread: 'Ben Cole' } });
    expect(out.helperConfirmed).toEqual({ t3: true });
  });
  test('a step handed to someone else, and a step taken off a person', () => {
    const to = (owner) => ({ timeline: ev.timeline.map((t) => (t.id === 't3' ? { ...t, owner } : t)) });
    expect(dropStaleConfirmations(ev, to('Ben Cole')).helperConfirmed).toEqual({ p_cornbread: true });
    expect(dropStaleConfirmations(ev, to('')).helperConfirmed).toEqual({ p_cornbread: true });
  });
  test('the same person, a tick, or a write that names nobody leaves the yes alone', () => {
    const same = { timeline: ev.timeline.map((t) => (t.id === 't3' ? { ...t, done: true } : t)) };
    expect(dropStaleConfirmations(ev, same)).toBe(same);
    const name = { name: 'x' };
    expect(dropStaleConfirmations(ev, name)).toBe(name);
  });
  test('a write that sets the confirmations itself is left as written', () => {
    const own = { foodOwner: { p_cornbread: 'Ben Cole' }, helperConfirmed: { p_cornbread: true } };
    expect(dropStaleConfirmations(ev, own)).toBe(own);
  });
});
