// ─── NO RISK OR STEP ROUTES TO A PAGE THAT CANNOT DO ITS LABEL (NYE-25 #172, #178) ───
// The New Year's Eve safety risk "A guest who toasted drives home after midnight" carries
// target 'rides'; "Plan for this" opened Getting around, which on a local event says "nobody's
// coordinating travel" and offers nothing. `rides` names the destination ground-transport call;
// a local event's rides-home work is the day-of "Everyone has a sober way home" row.
// The fix is where targets resolve (lib/stepTarget.targetFor), so this walks EVERY playbook's
// risks and steps, on a local event, and asserts none resolves to a destination-only surface.
const pbm = require('../playbooks');
const { targetFor, riskTargetFor, stepTargetKey } = require('../stepTarget');
const { resolveRoute } = require('../routeResolver');
const { SHARED_SAFETY_RISKS } = require('../playbooks/sharedSafety');
const { buildTravelPlan } = require('../travelPlan');

// Ground is the surface the walkthrough hit. Air and lodging are the same shape but belong to the trip
// playbooks, whose events are destination events by construction (asked at intake), so they are not walked here.
const DEST_ONLY = new Set(['ground']);
const local = (type) => ({ id: 'e1', type, name: 'Local', date: '2027-06-10', guests: [], vendors: [], guestMode: 'count', guestCount: 20 });

describe('a local event is never sent to a destination-only page', () => {
  test('the NYE drive-home risk resolves to the day-of plan, not Getting around', () => {
    const ev = local('newYearsEveParty');
    const t = riskTargetFor(ev, { id: 'r_impaired_driving' });
    expect(t).not.toBeNull();
    const landing = resolveRoute(t.route);
    expect(landing).not.toBeNull();
    expect(DEST_ONLY.has(landing.kind)).toBe(false);
    expect(landing.kind).toBe('stage:day');
    expect(t.label).not.toMatch(/rides/i);
  });

  test('a destination event keeps Getting around for rides', () => {
    const ev = { ...local('newYearsEveParty'), isDestination: true };
    const t = targetFor('rides', ev);
    expect(resolveRoute(t.route).kind).toBe('ground');
    expect(t.label).toBe('Open rides');
  });

  test('travelPlan agrees: the flag is the only gate', () => {
    expect(buildTravelPlan(local('newYearsEveParty')).relevant).toBe(false);
  });

  test('every playbook risk and step, on a local event, lands off the destination-only pages', () => {
    const bad = [];
    for (const pb of pbm.ALL_PLAYBOOKS) {
      const ev = local(pb.type);
      const keys = [
        ...[...(pb.risks || []), ...SHARED_SAFETY_RISKS].map((r) => riskTargetFor(ev, r)),
        ...(pb.tasks || []).map((t) => targetFor(stepTargetKey(ev, t), ev)),
      ].filter((t) => t && t.route);
      for (const t of keys) {
        const l = resolveRoute(t.route);
        if (l && DEST_ONLY.has(l.kind)) bad.push(pb.type + ':' + t.key);
      }
    }
    expect(bad).toEqual([]);
  });
});
