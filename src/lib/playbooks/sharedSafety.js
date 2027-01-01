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

// ONE copy of the time limit and of the put-away step (FSIS, fsis-danger-zone):
// every playbook that states either reads it here.
export const TIME_OUT_LIMIT = '2 hours, 1 hour above 90°F';
export const PUT_FOOD_AWAY = 'Leftovers in the fridge or on ice within 2 hours of the food going out (1 hour above 90°F). Pack to-go plates by then.';
// A restaurant or hotel that runs the room puts its own food away.
export const PUT_AWAY_AT = { notAt: ['restaurant', 'hotel'] };
export const putAwayStep = (when, extra) => ({
  id: 't_food_away', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', sources: ['fsis-danger-zone'], label: 'Put the food away within 2 hours (1 hour above 90°F)', when, whenChoice: PUT_AWAY_AT, ...extra,
});

// Dessert and whatever else comes out after that step gets its own (review G1).
export const TOSS_LATE = 'toss anything perishable left out over 2 hours (1 hour above 90°F)';
export const PUT_REST_AWAY = `Put away dessert and later dishes: ${TOSS_LATE}.`;
export const putRestAwayStep = (when) => putAwayStep(when, { id: 't_food_away_late', label: 'Put away dessert and later dishes (2 hours; 1 above 90°F)' });

// The put-away row on the day sheet is built from the step, so the two cannot differ.
// A hall or a park has no fridge of hers: the same line without it.
const NO_FRIDGE_AT = ['hall', 'park'];
export const putAwayLine = (placeKind) => (NO_FRIDGE_AT.includes(placeKind) ? PUT_FOOD_AWAY.replace('in the fridge or ', '') : PUT_FOOD_AWAY);
export const putAwayRows = (pb, placeKind) => ((pb && pb.tasks) || []).filter((t) => /^t_food_away/.test(t.id))
  .map((t) => ({ when: t.when, whenChoice: t.whenChoice, atPlace: t.atPlace, what: t.id === 't_food_away' ? putAwayLine(placeKind) : PUT_REST_AWAY }));

// Said on every fryer, burner and grill fire risk (CPSC, NFPA cooking page).
export const FIRE_CALL_LINE = 'If it catches fire, get everyone away and call 911 now.';
// A risk whose own words already make the call keeps them, once.
const CALLS_911 = /get everyone away and call 911/i;
export const withFireLine = (r) => (r.hazard === 'fire' && /fryer|burner|grill/i.test(`${r.id} ${r.trigger}`)
  ? { ...r, mitigation: CALLS_911.test(r.mitigation) ? r.mitigation : `${r.mitigation} ${FIRE_CALL_LINE}`, sources: [...(r.sources || []), /grill/i.test(r.id) ? 'nfpa-cooking-tips' : 'cpsc-turkey-fryer-2003'] } : r);

// Said on every food-allergy risk, the shared one and a playbook's own (FARE, fare-reaction).
export const ALLERGY_REACTION_LINE = 'At the first sign of a severe reaction, use their epinephrine and call 911.';

// The other lines said in more than one place (owner's approved words, 12/31/2026).
export const KEEP_COLD = 'keep it cold until guests arrive';
export const NO_ROOF = 'under any roof, canopy, carport, pavilion, deck or garage';
export const CHARCOAL_LINE = "Never burn charcoal indoors, in a garage or near a doorway: it gives off carbon monoxide you can't smell.";
export const BURN_LINE = 'Cool a burn under running water and get care.';
export const COFFEE_LINE = "Coffee won't sober anyone up; only time does.";
export const ALLERGY_CHECK = "Ask what they can't eat and check dishes and labels together.";
export const ALLERGY_SEALED = 'Not sure? Offer sealed food with a label they can read.';
// Crawfish and Low Country boils: one line for both (ALLERGY-TIPS, 12/31/2026).
export const BOIL_ALLERGY_TIP = 'Ask ahead about shellfish, cook their food in a separate clean pot, seat them away from the steam, and keep any epinephrine pen close.';
export const withReactionLine = (r) => (r.hazard === 'allergy' && !r.notFoodAllergy ? { ...r, mitigation: `${r.mitigation} ${ALLERGY_REACTION_LINE}`, sources: [...(r.sources || []), 'fare-reaction'] } : r);

// A TENT IS NOT SHELTER FROM LIGHTNING (NWS; r_shared_lightning cites it). A weather line that sends people under cover says so.
export const THUNDER_NOT_TENT = 'If you hear thunder, go into a solid building or a closed car, never a tent.';
const COVER = /\b(tents?|canopy|canopies|garage|carport|pavilion|under cover)\b/i;
const WEATHER = /\b(rain\w*|weather|storms?|thunder|wet|washout)\b/i;
export function withThunderLine(text, weathery = false) {
  const t = String(text || '');
  if (!COVER.test(t) || !(weathery || WEATHER.test(t)) || /solid building/i.test(t)) return t;
  return `${t.replace(/([^.!?])$/, '$1.')} ${THUNDER_NOT_TENT}`;
}

export const SHARED_SAFETY_RISKS = Object.freeze([
  {
    id: 'r_shared_impaired_driving', hazard: 'impaired-driving', target: 'rides', severity: 'critical',
    trigger: 'A guest who has been drinking drives home',
    mitigation: 'Line up the way home before the first drink: a sober driver, a rideshare, or the couch, and take the keys if it comes to that. Stop pouring an hour before the end and put out water and food.',
  },
  {
    id: 'r_shared_allergy', hazard: 'allergy', target: 'allergy', severity: 'critical',
    trigger: 'Food allergies not collected before the menu is set',
    mitigation: 'Ask every guest about food allergies when they reply, tell whoever cooks before the menu is final, and label each dish.',
  },
  {
    id: 'r_shared_food_temp', hazard: 'food-poisoning', target: 'food', severity: 'critical',
    trigger: 'Food sits out too long at the wrong temperature',
    mitigation: 'Keep cold food cold and hot food hot, and put away anything perishable after 2 hours out (1 hour above 90°F). If a caterer is serving, ask how they keep it hot and cold.',
  },
  {
    id: 'r_shared_grill_fire', hazard: 'fire', target: 'day', severity: 'critical',
    trigger: 'The grill flares up or burns someone',
    mitigation: 'Set the grill well away from the house, deck railings and branches, kids and pets 3 feet back. Stay with it while lit; lid on a grease fire, never water, and if it spreads, get everyone away and call 911 now.',
  },
  {
    id: 'r_shared_heat', hazard: 'heat', target: 'day', severity: 'critical',
    trigger: 'A hot afternoon outside makes a guest sick',
    mitigation: 'Plan shade, cold water and a cool place to sit, and check the forecast the week of. Confusion, hot red skin or passing out is heat stroke: call 911.', // said through emergencyNumber (playbooks/index.js)
  },
  // Every outdoor plan (owner's words, 12/31/2026; NWS lightning safety pages).
  {
    id: 'r_shared_lightning', hazard: 'lightning', target: 'day', severity: 'critical',
    trigger: 'If you hear thunder, get everyone inside.',
    mitigation: 'Go into a solid building or a closed car; a tent, canopy or picnic shelter is not safe. Wait 30 minutes after the last thunder.', sources: ['nws-lightning-tips', 'nws-lightning-outdoors'],
  },
  // Outdoors in a cold month (owner's words, 12/31/2026; Ready.gov).
  {
    id: 'r_shared_cold', hazard: 'cold', target: 'day', severity: 'critical',
    trigger: 'Shivering, confusion or slurred speech can mean someone is too cold.',
    mitigation: 'Get them to a warm room. If their temperature is below 95°F, call 911.', sources: ['ready-winter'],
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
 *   facts: { alcohol, food, foodHeld, grill, heat, outdoors } — booleans read off the plan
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
    f.outdoors && 'lightning',
    f.cold && 'cold',
  ].filter(Boolean);
  return want.filter((h) => !have.has(h)).map((h) => BY_HAZARD[h]);
}
