// A SAFETY RISK COMES WITH THE THING (owner, 12/2/2026: "Go with your
// recommendations on all six"; the risk-tier safety audit, decision 3 and 4,
// https://claude.ai/artifact/4bH31ENGs53pM9dTg5Pxsp).
//
// One shared copy of each safety risk, attached by what the event involves,
// never by its type's name: alcohol brings impaired driving, food brings
// allergies and food left at the wrong temperature, a grill brings fire, and an
// outdoor event in the warm months brings heat. A playbook that wrote its own
// risk for the same hazard keeps its own, and the shared copy stays away. Each
// shared copy is filed as Safety and says its fix in two sentences at most.
const { playbookRisks, ALL_PLAYBOOKS } = require('../playbooks');
const { SHARED_SAFETY_RISKS } = require('../playbooks/sharedSafety');
const { riskTargetFor } = require('../stepTarget');

const SUMMER = '2027-07-10';
const WINTER = '2027-12-11';
const ev = (type, extra = {}) => ({ id: 'ss-' + type, type, date: SUMMER, guestCount: 30, ...extra });
const ids = (e) => ((playbookRisks(e) || {}).items || []).map((r) => r.id);
const row = (e, id) => ((playbookRisks(e) || {}).items || []).find((r) => r.id === id) || null;
const shared = (hazard) => SHARED_SAFETY_RISKS.find((r) => r.hazard === hazard).id;

describe('one shared copy per hazard, filed as Safety', () => {
  test('each shared risk names its hazard, is Safety, has a page, and a fix of two sentences at most', () => {
    expect(SHARED_SAFETY_RISKS.map((r) => r.hazard).sort()).toEqual(['allergy', 'cold', 'fire', 'food-poisoning', 'heat', 'impaired-driving', 'lightning']);
    for (const r of SHARED_SAFETY_RISKS) {
      expect(r.severity).toBe('critical');
      expect(r.id).toMatch(/^r_shared_/);
      const sentences = r.mitigation.split(/(?<=[.!?])\s+(?=[A-Z])/).length;
      expect(sentences).toBeLessThanOrEqual(2);
      // Its "Plan for this" goes somewhere, not nowhere.
      expect(r.target).not.toBe('none');
      expect(riskTargetFor({ type: 'Wedding' }, { id: r.id })).not.toBeNull();
    }
  });
});

describe('alcohol brings impaired driving', () => {
  test('a wedding that serves drinks and wrote no rides risk gets the shared one, as Safety', () => {
    const r = row(ev('Wedding'), shared('impaired-driving'));
    expect(r).not.toBeNull();
    expect(r.severity).toBe('critical');
    expect(r.hazard).toBe('impaired-driving');
  });
  test('a playbook with its own rides risk keeps its own, and no second copy', () => {
    const got = ids(ev('Bachelor Party'));
    expect(got).toContain('r_saferides');
    expect(got).not.toContain(shared('impaired-driving'));
  });
  test('a plan with no alcohol gets none', () => {
    expect(ids(ev('Sweet 16'))).not.toContain(shared('impaired-driving'));
  });
});

describe('food brings allergies and the wrong temperature', () => {
  test('a reunion with food gets both', () => {
    const got = ids(ev('Reunion'));
    expect(got).toContain(shared('allergy'));
    expect(got).toContain(shared('food-poisoning'));
  });
  test('allergies retire once she has noted them, the same rule as an authored allergy risk', () => {
    expect(ids(ev('Reunion', { dietaryNoted: true }))).toContain(shared('allergy'));   // the diets' word is not the allergies' (12/22/2026)
    expect(ids(ev('Reunion', { dietaryNoted: true, allergiesNoted: true }))).not.toContain(shared('allergy'));
  });
  test('a playbook with its own allergy or food-safety risk keeps its own', () => {
    expect(ids(ev('Dinner Party'))).not.toContain(shared('allergy'));
    expect(ids(ev('Sunday Dinner'))).not.toContain(shared('food-poisoning'));
  });
  test('a trip with no food plan gets neither', () => {
    const got = ids(ev('Group Trip'));
    expect(got).not.toContain(shared('allergy'));
    expect(got).not.toContain(shared('food-poisoning'));
  });
  test('a restaurant holds its own food: no wrong-temperature risk there, allergies still', () => {
    const got = ids(ev('Anniversary', { venue: 'Café Lumen', venueKind: 'restaurant' }));
    expect(got).not.toContain(shared('food-poisoning'));
    expect(got).toContain(shared('allergy'));
  });
});

describe('a grill brings fire', () => {
  test('a cookout that wrote no fire risk gets the shared one', () => {
    expect(ids(ev('The Cookout'))).toContain(shared('fire'));
  });
  test('a cookout with its own fire risk keeps its own', () => {
    expect(ids(ev('Get-Together'))).not.toContain(shared('fire'));
  });
  test('an indoor party gets it only when the host grills', () => {
    expect(ids(ev('Birthday'))).not.toContain(shared('fire'));
    const grilling = ev('Birthday', { foodChoices: { food_style: 'Cook/grill yourself', cook_method: 'Grill or smoker outside' } });
    expect(ids(grilling)).toContain(shared('fire'));
  });
});

describe('outside in the warm months brings heat', () => {
  test('an outdoor cookout in July gets heat', () => {
    expect(ids(ev('The Cookout', { indoorOutdoor: 'outdoor' }))).toContain(shared('heat'));
  });
  test('the same cookout in December, or indoors in July, does not', () => {
    expect(ids(ev('The Cookout', { indoorOutdoor: 'outdoor', date: WINTER }))).not.toContain(shared('heat'));
    expect(ids(ev('The Cookout', { indoorOutdoor: 'indoor' }))).not.toContain(shared('heat'));
  });
});

describe('across every playbook', () => {
  test('no plan ever shows two risks for the same hazard from the shared set', () => {
    for (const pb of ALL_PLAYBOOKS) {
      const items = (playbookRisks(ev(pb.type, { indoorOutdoor: 'outdoor' })) || {}).items || [];
      const sharedHere = items.filter((r) => /^r_shared_/.test(r.id));
      for (const s of sharedHere) {
        // A smoke or pregnancy row filed under allergy is a different risk, not a twin.
        const twins = items.filter((r) => r.hazard === s.hazard && !r.notFoodAllergy);
        expect([pb.type, twins.map((r) => r.id)]).toEqual([pb.type, [s.id]]);
      }
    }
  });
});
