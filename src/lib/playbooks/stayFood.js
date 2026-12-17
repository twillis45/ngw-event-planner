// ─── WHAT THE STAY MAKES THE HOST ASK ABOUT FOOD (owner 12/15/2026) ───────────────────────────────────────────────
// The stay type (src/lib/stayTypes.js, the one table) names the food questions a stay raises, in order. This is the one builder,
// registered in the playbook engine's DECISION_INJECTORS: each question is an ordinary optioned call (settled inline, with the
// door every call has), shown on the Food page and in Calls to make. A trip with no recorded stay raises none, as before.
import { stayTypeOf, STAY_ASKS } from '../stayTypes';

export const STAY_ASK_PREFIX = 'stay_';

export function stayFoodDecisionsFor(event) {
  const ev = event || {};
  if (ev.isDestination !== true) return [];
  const s = stayTypeOf(ev);
  if (!s) return [];
  return s.asks.filter((id) => STAY_ASKS[id]).map((id) => {
    const a = STAY_ASKS[id];
    return {
      id: STAY_ASK_PREFIX + id, ask: a.ask, label: a.label, options: a.options, default: null,
      when: 'T-60d', blocks: ['food'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
      priorityBasis: { rationale: 'What the stay covers decides what the food plan has to do.', tier: 'reasoned' },
      why: a.why,
    };
  });
}
