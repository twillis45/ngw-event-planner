// ─── WHERE "GUESTS BRING THE DRINKS" IS OFFERED (owner, 12/30/2026) ───────────
// The occasion rule lives in the playbook: no such answer, it is never offered.
import { ALL_PLAYBOOKS, getPlaybook, playbookDecisionOptions, playbookFoodPlan, servesAlcohol } from '../playbooks';

const OWN = 'Guests bring their own';
const FAMILY = 'Family brings the drinks';
const call = (type) => (getPlaybook(type).decisions || []).find((d) => d.drinksCall);
const event = (type, picks = {}) => ({ id: 'mo', type, date: '2026-12-12', guestEstimate: 30, guestMode: 'count', guestCountSource: 'host', foodChoices: picks });
const offered = (type, picks) => playbookDecisionOptions(event(type, picks), call(type).id).options;
const money = (ev) => playbookFoodPlan(ev).list.filter((l) => !l.skipped).reduce((t, l) => t + (Number(l.high) || 0), 0);

// [playbook, answer, the rows that become theirs, the answers that must come first]
const ADDED = [
  ['The Cookout', OWN, ['p_grown_folks'], {}],
  ['Fish Fry', OWN, ['p_grown'], {}],
  ['Crab Feast', OWN, ['p_beer'], {}],
  ['Card Party', OWN, ['p_brown', 'p_wine_beer'], {}],
  ['Game Night', OWN, ['p_beer_wine'], {}],
  ['Brunch', OWN, ['p_bubbly'], {}],
  ['Halloween Party', OWN, ['p_beer_wine'], { audience: 'Adults-only costume party' }],
  ['Holiday Party', OWN, ['p_beer', 'p_wine', 'p_spirits', 'p_signature'], { corporate_layer: 'No — social / friends' }],
  ['Engagement Party', OWN, ['p_wine', 'p_beer'], { food_style: 'Potluck spread' }],
  ['Retirement Party', OWN, ['p_wine', 'p_beer'], { food_style: 'Potluck' }],
  ['Vow Renewal', OWN, ['p_wine', 'p_beer'], { food_style: 'Potluck reception' }],
  ['New Year\'s Eve Party', OWN, ['p_bar'], {}],
  ['Bachelorette Party', OWN, ['p_spirits'], {}],
  ['Reunion', FAMILY, ['p_beer-wine'], {}],
  ['Sunday Dinner', FAMILY, ['p_wine'], {}],
];
const HAD_ONE = ['Bachelor Party', 'Birthday', 'Day Party', 'Dinner Party', 'Friendsgiving', 'Get-Together', 'Graduation', 'Housewarming', 'Juneteenth Cookout', 'Thanksgiving Hosting', 'Watch Party'];

test('these offer it, and no other playbook does', () => {
  const tagged = ALL_PLAYBOOKS.filter((pb) => (pb.decisions || []).some((d) => d.drinksCall && d.guestsBring)).map((pb) => pb.type);
  expect(tagged.sort()).toEqual([...HAD_ONE, ...ADDED.map((a) => a[0])].sort());
});

describe.each(ADDED)('%s', (type, answer, theirs, first) => {
  test('the answer is offered, and their rows are listed at $0', () => {
    expect(offered(type, first)).toContain(answer);
    const list = playbookFoodPlan(event(type, { ...first, [call(type).id]: answer })).list;
    for (const id of theirs) {
      const r = list.find((l) => l.id === id);
      expect([id, r && r.broughtByCommunity, r && r.high]).toEqual([id, true, 0]);
    }
    for (const r of list.filter((l) => /^p_ice$|water|^p_soda$/.test(l.id) && !l.partOf)) expect([r.id, !!r.broughtByCommunity]).toEqual([r.id, false]);
  });

  test('the total does not rise, and the rides-home row shows', () => {
    const ev = event(type, { ...first, [call(type).id]: answer });
    expect(money(ev)).toBeLessThanOrEqual(money(event(type, first)));
    expect(servesAlcohol(ev)).toBe(true);
  });
});

test.each([
  ['Halloween Party', {}], ['Holiday Party', {}], ['Engagement Party', {}], ['Retirement Party', {}], ['Vow Renewal', {}],
])('%s does not offer it until the condition is met', (type, picks) => {
  expect(offered(type, picks)).not.toContain(OWN);
});
