// ─── THE SHARED SAFETY RISKS — one copy each, attached by what the event involves
//
// Owner, 12/2/2026: "Go with your recommendations on all six" (the risk-tier
// safety audit, decisions 3 and 4, https://claude.ai/artifact/4bH31ENGs53pM9dTg5Pxsp).
// The audit found 33 playbooks serving drinks with no rides risk, 29 with food
// and no allergy risk, two cookouts with a grill and no fire risk, and no heat
// risk anywhere. Writing the same row into forty files is the defect cookLever
// already fixed once (the ninth copy drifts), so the ENGINE owns one copy of
// each and attaches it from the plan's own facts:
//
//   alcohol on the plan        → impaired driving (and over-serving)
//   food on the plan           → allergies; food at the wrong temperature,
//                                unless a restaurant is holding it
//   a grill the host is firing → fire and burns
//   outside, June–September    → heat
//
// A playbook that wrote its own risk for a hazard keeps it, and the shared copy
// stays away (one row per hazard). Water waits for a pool, beach or boat answer
// the plan does not ask yet (audit decision 4).
//
// The words follow the sources the incident card already cites: NHTSA's host
// rule (nhtsa-drunk-driving), USDA FSIS's two-hour rule (fsis-danger-zone), the
// FDA's nine allergens (fda-allergens), NFPA's grilling sheet (nfpa-grilling-
// tips: "well away", no number of feet), and the National Weather Service's
// heat-illness signs (nws-heat). PURE: no I/O, no clock, no storage.

// The two put-away lines (FSIS "Danger Zone": 2 hours, 1 above 90°F), written once: the
// playbooks read them here. PUT_AWAY_BY goes where the food goes out; TOSS_LATE on later rows.
export const PUT_AWAY_BY = 'Leftovers go in the refrigerator or on ice within 2 hours of the food going out (1 hour above 90°F); pack take-home plates by then';
export const TOSS_LATE = 'throw out anything perishable left out over 2 hours (1 hour above 90°F)';
export const TOSS_LATE_FIRST = TOSS_LATE[0].toUpperCase() + TOSS_LATE.slice(1);

export const SHARED_SAFETY_RISKS = Object.freeze([
  {
    id: 'r_shared_impaired_driving', hazard: 'impaired-driving', target: 'rides', severity: 'critical',
    trigger: 'A guest who has been drinking drives home',
    mitigation: 'Line up the way home before the first drink: a sober driver, a rideshare, or the couch, and take the keys if it comes to that. Stop pouring an hour before the end and put out water and food.',
  },
  {
    id: 'r_shared_allergy', hazard: 'allergy', target: 'diet', severity: 'critical',
    trigger: 'Food allergies not collected before the menu is set',
    mitigation: 'Ask every guest about food allergies when they reply, and tell whoever cooks before the menu is final. Label each dish so nobody has to guess.',
  },
  {
    id: 'r_shared_food_temp', hazard: 'food-poisoning', target: 'food', severity: 'critical',
    trigger: 'Food sits out too long at the wrong temperature',
    mitigation: 'Keep cold food cold and hot food hot, and put away anything perishable after 2 hours out (1 hour above 90°F). If a caterer is serving, ask how they keep it hot and cold.',
  },
  {
    id: 'r_shared_grill_fire', hazard: 'fire', target: 'day', severity: 'critical',
    trigger: 'The grill flares up or burns someone',
    mitigation: 'Set the grill well away from the house, deck railings and branches, with a 3-foot zone kids and pets stay out of. Someone stays with it while lit; a grease fire gets the lid, never water, and if it spreads call 911.',
  },
  {
    id: 'r_shared_heat', hazard: 'heat', target: 'day', severity: 'critical',
    trigger: 'A hot afternoon outside makes a guest sick',
    mitigation: 'Plan shade, cold water and a cool place to sit, and check the forecast the week of. Confusion, hot red skin or passing out is heat stroke: call 911.',
  },
]);

const BY_HAZARD = Object.freeze(Object.fromEntries(SHARED_SAFETY_RISKS.map((r) => [r.hazard, r])));

/** True for a date in June through September (the plan's own day, local). */
export function inWarmMonths(dateIso) {
  const m = /^\d{4}-(\d{2})-\d{2}/.exec(String(dateIso || ''));
  const mo = m ? Number(m[1]) : 0;
  return mo >= 6 && mo <= 9;
}

/**
 * The shared copies this event takes, from its facts, leaving out any hazard a
 * risk already on the plan covers.
 *   facts: { alcohol, food, foodHeld, grill, heat } — booleans read off the plan
 *   covered: the hazards the plan's own risks already carry
 */
export function sharedSafetyRisksFor(facts, covered) {
  const f = facts || {};
  const have = new Set(Array.isArray(covered) ? covered : []);
  const want = [
    f.alcohol && 'impaired-driving',
    f.food && 'allergy',
    f.food && !f.foodHeld && 'food-poisoning',
    f.grill && 'fire',
    f.heat && 'heat',
  ].filter(Boolean);
  return want.filter((h) => !have.has(h)).map((h) => BY_HAZARD[h]);
}
