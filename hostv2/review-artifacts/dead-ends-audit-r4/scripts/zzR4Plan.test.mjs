import { it, vi } from 'vitest';
import { eventPlan } from '../../src/CommandCenter';
import { buildExperienceContext } from '../../src/lib/experienceContext';
import { SEEDS, TODAY, addDays } from '../review-artifacts/dead-ends-audit-r4/scripts/zzR4Seeds.mjs';
it('dump', () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(TODAY + 'T10:00:00'));
  const names = (process.env.R4_SEEDS || 'r4-catering-count').split(',');
  for (const n of names) for (const lead of (process.env.R4_LEADS || '20').split(',').map(Number)) {
    const ev = SEEDS[n].ev(); ev.date = addDays(TODAY, lead);
    let acts = [];
    try { const ctx = buildExperienceContext(ev, null, 1); acts = (eventPlan(ev, ctx) || {}).nextActions || []; } catch (e) { console.log('ERR', n, String(e).slice(0, 200)); }
    console.log('PLAN', n, lead, JSON.stringify(acts.slice(0, 6).map((a) => [a.askKind || '', a.title, a.level, a.category, a.dueInDays])));
  }
});
