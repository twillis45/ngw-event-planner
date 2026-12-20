// "I've covered this" on a risk: the ONE way a risk is marked covered (plan P0-2, slice S1).
// The value (riskStatus[id] = 'dismissed') and what it rests on travel in one patch through settleClaim, so a risk is
// never cleared without a stated basis. A tap is the host's own word: a counted `host_claim`, never green. The app
// has no evidence a risk is handled, so no other basis is offered here.
import { settleClaim } from './statusBasis';

export const coverRiskPatch = (event, id, opts) => {
  if (id == null || String(id) === '') throw new Error('coverRiskPatch: a risk needs an id');
  return settleClaim(event, `risk:${id}`, 'dismissed', 'host_claim', undefined, opts);
};
