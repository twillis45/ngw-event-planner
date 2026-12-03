// THE GUESTS PATH AUDIT'S PLAN (12/3/2026, F-09 / F-10), rebuilt: the audit
// kept the counts, not every reply, so this is a seed that reproduces them.
// The data is guestsAuditSeed.json, read by these tests and by the hostv2 e2e
// specs alike. Made-up people; @example.com addresses and 555-01XX numbers.
//
// 12 guests. Avery Chen said yes and brings Pat Chen (+1): 2 people coming.
// Jordan Lee said maybe. Six have not replied: Casey Morgan, Jamie Fox and Sam
// Ortiz can be reached; Taylor Brooks's email is malformed; Riley Park and Robin
// Hart have no contact. Four can't make it, Morgan Diaz (2 kids) among them.
// `plan` has invite records on some guests but no invitesSentAt (F-10: the
// invite page says it "went out", the path says "Not sent yet"); `allInvited`
// has the invite out to everyone (F-09's "every guest invited").
import SEED from './guestsAuditSeed.json';

const copy = (x) => JSON.parse(JSON.stringify(x));
export const auditPlan = (over = {}) => ({ ...copy(SEED.plan), ...over });
export const auditPlanAllInvited = () => copy(SEED.allInvited);
// What the plan holds, counted by hand: the numbers every surface must agree on.
export const AUDIT_TRUTH = SEED.truth;
