// A SAFETY RISK IS FILED AS SAFETY (owner, 12/2/2026: "Go with your
// recommendations on all six"; the risk-tier safety audit,
// https://claude.ai/artifact/4bH31ENGs53pM9dTg5Pxsp).
//
// The tier says what is at stake, not who wrote the playbook. "Safety — plan
// this first" (severity 'critical') is for a risk where someone could be hurt,
// made ill or killed. A risk carries `hazard` naming how, and a risk with a
// hazard can never be filed below Safety. The audit's census of the 52
// life-safety risks (the 7 "review" rows included) must each carry its hazard,
// so none can lose its tier by an edit to its wording.
const { ALL_PLAYBOOKS } = require('../playbooks');
const { cookRisksFor } = require('../playbooks/cookLever');
const { normalizeRiskSeverity } = require('../riskSeverity');

const HAZARDS = ['impaired-driving', 'allergy', 'food-poisoning', 'fire', 'carbon-monoxide', 'children-traffic', 'heat', 'water'];

// [playbook type, risk id, hazard]; 'Shared' is cookLever's one copy for indoor playbooks.
const CENSUS = [
  ["Engagement Party", "r_overserved", "impaired-driving"],
  ["Holiday Party", "r_saferides", "impaired-driving"],
  ["Holiday Party", "r_overserve", "impaired-driving"],
  ["Retirement Party", "r_overserved", "impaired-driving"],
  ["Bachelorette Party", "r_riders", "impaired-driving"],
  ["Bachelor Party", "r_saferides", "impaired-driving"],
  ["Bachelor Party", "r_groomhome", "impaired-driving"],
  ["Day Party", "r_overserve", "impaired-driving"],
  ["Fundraiser / Gala", "r_overserve", "impaired-driving"],
  ["Halloween Party", "r_drunk_driving", "impaired-driving"],
  ["New Year's Eve Party", "r_impaired_driving", "impaired-driving"],
  ["Dinner Party", "r_dietary", "allergy"],
  ["Birthday", "r_allergy", "allergy"],
  ["Holiday Party", "r_dietary", "allergy"],
  ["Crab Feast", "r_seafood", "allergy"],
  ["Crawfish Boil", "r_allergy", "allergy"],
  ["Low Country Boil", "r_allergy", "allergy"],
  ["Team Retreat", "r_dietary", "allergy"],
  ["Thanksgiving Hosting", "r_dietary", "allergy"],
  ["Friendsgiving", "r_allergen", "allergy"],
  ["Halloween Party", "r_allergy", "allergy"],
  ["PTA / Booster Fundraiser", "r_allergy", "allergy"],
  ["Baby Shower", "r_dietary", "allergy"],
  ["Gender Reveal", "r_smoke_health", "allergy"],
  ["Shared", "r_cm_grill_indoors", "carbon-monoxide"],
  ["Gender Reveal", "r_reveal_stunt", "fire"],
  ["Gender Reveal", "r_powder_inhale", "fire"],
  ["Holiday Party", "r_candles", "fire"],
  ["Fish Fry", "r_hotoil", "fire"],
  ["Fish Fry", "r_oildisposal", "fire"],
  ["Crawfish Boil", "r_burner", "fire"],
  ["Low Country Boil", "r_burner", "fire"],
  ["Pupusa Gathering", "r_comal_burn", "fire"],
  ["Ethiopian Coffee Ceremony", "r_openflame", "fire"],
  ["Ethiopian Coffee Ceremony", "r_burn", "fire"],
  ["Kwanzaa Gathering", "r_candle_safety", "fire"],
  ["Thanksgiving Hosting", "r_fryer", "fire"],
  ["Halloween Party", "r_flame", "fire"],
  ["The Cookout", "r_foodsafe", "food-poisoning"],
  ["Sunday Dinner", "r-foodsafe", "food-poisoning"],
  ["Day Party", "r_food", "food-poisoning"],
  ["Juneteenth Cookout", "r_foodsafe", "food-poisoning"],
  ["Pupusa Gathering", "r_foodsafe", "food-poisoning"],
  ["Thanksgiving Hosting", "r_undercooked", "food-poisoning"],
  ["Thanksgiving Hosting", "r_frozen", "food-poisoning"],
  ["Friendsgiving", "r_frozen", "food-poisoning"],
  ["Friendsgiving", "r_transport", "food-poisoning"],
  ["Crawfish Boil", "r_deadcrawfish", "food-poisoning"],
  ["Halloween Party", "r_cars", "children-traffic"],
  ["Client Dinner", "r_dietary", "allergy"],
  ["Get-Together", "r_grillfire", "fire"],
  ["Get-Together", "r_foodsafe", "food-poisoning"]
];

const risksOf = (pb) => [...(pb.risks || []), ...cookRisksFor(pb)];
const everyRisk = () => ALL_PLAYBOOKS.flatMap((pb) => risksOf(pb).map((r) => ({ pb, r })));

describe('a safety risk is filed as Safety', () => {
  test('every hazard is one the rule names', () => {
    expect(everyRisk().filter(({ r }) => r.hazard && !HAZARDS.includes(r.hazard)).map(({ pb, r }) => pb.type + ' ' + r.id)).toEqual([]);
  });

  test('a risk with a hazard is never below Safety', () => {
    expect(everyRisk().filter(({ r }) => r.hazard && normalizeRiskSeverity(r.severity) !== 'critical').map(({ pb, r }) => pb.type + ' ' + r.id + ' (' + r.severity + ')')).toEqual([]);
  });

  test('each of the audit\'s 52 life-safety risks carries its hazard and is Safety', () => {
    const wrong = [];
    for (const [type, id, hazard] of CENSUS) {
      const pool = type === 'Shared'
        ? ALL_PLAYBOOKS.flatMap((pb) => cookRisksFor(pb))
        : risksOf(ALL_PLAYBOOKS.find((pb) => pb.type === type) || {});
      const r = pool.find((x) => x.id === id);
      if (!r) wrong.push(type + ' ' + id + ': not found');
      else if (r.hazard !== hazard) wrong.push(type + ' ' + id + ': hazard ' + r.hazard + ', not ' + hazard);
      else if (normalizeRiskSeverity(r.severity) !== 'critical') wrong.push(type + ' ' + id + ': ' + r.severity);
    }
    expect(CENSUS).toHaveLength(52);
    expect(wrong).toEqual([]);
  });
});
