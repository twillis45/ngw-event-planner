// Birthday's headcount lock was T-3d, inside the 7-14 days a caterer needs
// (registered `theknot-headcount`). Pin the milestone, its task and the
// decision to that source so the offset cannot drift back unsourced.
import birthday from '../data/birthday';
import { TIMING_SOURCES } from '../../knowledge/timingProvenance';

const days = (w) => Number(/T-(\d+)d/.exec(w)[1]);

describe('Birthday headcount lock is pinned to its registered source', () => {
  const dec = birthday.decisions.find((d) => d.id === 'headcount');

  test('the decision cites registered sources', () => {
    expect(dec.timingProvenance.sources).toEqual(['theknot-headcount', 'paperlesspost-invites']);
    dec.timingProvenance.sources.forEach((id) => expect(TIMING_SOURCES[id]).toBeTruthy());
  });

  test('the milestone, the chase task and the decision agree, inside 7-14 days', () => {
    const task = birthday.tasks.find((t) => t.id === 't_rsvp');
    const offset = birthday.milestones.find((m) => m.id === 'bd_rsvp_close').offsetDays;
    expect(offset).toBe(7);
    expect(days(task.when)).toBe(offset);
    expect(days(dec.when)).toBe(offset);
    expect(offset).toBeGreaterThanOrEqual(7);
    expect(offset).toBeLessThanOrEqual(14);
  });

  test('shopping still follows the lock', () => {
    const chain = birthday.milestones;
    const lock = chain.find((m) => m.id === 'bd_rsvp_close').offsetDays;
    chain.filter((m) => (m.dependsOn || []).includes('bd_rsvp_close'))
      .forEach((m) => expect(m.offsetDays).toBeLessThan(lock));
  });
});
