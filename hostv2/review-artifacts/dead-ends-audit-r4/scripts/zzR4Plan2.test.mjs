import { it, vi } from 'vitest';
import { eventPlan } from '../../src/CommandCenter';
import { buildExperienceContext } from '../../src/lib/experienceContext';
import { quiet, TODAY, addDays } from '../review-artifacts/dead-ends-audit-r4/scripts/zzR4Seeds.mjs';
it('dump', () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(TODAY + 'T10:00:00'));
  const v = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
  for (const type of ['Cookout', 'Conference', 'Team Retreat', 'Wedding', 'Birthday', 'Gala', 'Couples Trip', 'Reunion']) for (const lead of [3, 20]) {
    const ev = quiet({ type, name: type, vendors: [v('v1', 'Photography', 'Booked', { name: 'Test Photographer' })], date: addDays(TODAY, lead) });
    let acts = [];
    try { acts = (eventPlan(ev, buildExperienceContext(ev, null, 1)) || {}).nextActions || []; } catch (e) { console.log('ERR', type, String(e).slice(0, 120)); }
    console.log('PLAN2', type, lead, JSON.stringify(acts.slice(0, 4).map((a) => [a.askKind || '', a.title])));
  }
});
