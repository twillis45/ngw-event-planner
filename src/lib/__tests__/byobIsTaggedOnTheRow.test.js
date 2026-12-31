// ─── GUESTS BRING THE DRINKS: SAID ONCE, TAGGED ON THE ROW (owner, 12/30/2026) ─
// The engine guessed BYOB from an answer's wording and dropped every drink but
// ice: water and soda went with the beer. Now the drinks call names its
// guests-bring answer (`guestsBring`), each row that becomes the guests' says so
// (`friendsBringWhen`), and the rows stay listed at $0. Hosts still buy water
// and soda.
import { ALL_PLAYBOOKS, getPlaybook, playbookFoodPlan, servesAlcohol } from '../playbooks';
import { byobPickFor } from '../heardFacts';
import { bringingRows } from '../foodBringing';
import { canBeNamed, namedRows, nameFoodPatch } from '../whoBrings';

// [playbook, the answer, rows that become the guests', rows the host still buys, extra answers]
const HOST_PROVIDES = { potluck: 'Host provides all' };
const CASES = [
  ['Birthday', 'BYOB', ['p_alcohol'], ['p_softdrinks', 'p_softdrinks_water', 'p_ice'], {}, true],
  ['Day Party', 'BYOB + host provides mixers/ice', ['p_liquor', 'p_beerwine', 'p_beerwine_wine'], ['p_mixers', 'p_water', 'p_ice'], {}, true],
  ['Dinner Party', 'BYOB', ['p_wine'], ['p_nonalc', 'p_water', 'p_coffee', 'p_ice'], {}, true],
  ['Get-Together', 'BYOB', ['p_drinks'], ['p_drinks_soda', 'p_drinks_water', 'p_ice'], HOST_PROVIDES, true],
  ['Graduation', 'BYOB', ['p_alcohol'], ['p_drinks', 'p_drinks_water', 'p_ice'], {}, true],
  ['Housewarming', 'BYOB + host provides mixers/soda', ['p_beer', 'p_wine'], ['p_soda', 'p_water', 'p_ice'], {}, true],
  ['Watch Party', 'BYOB', ['p_drinks'], ['p_drinks_soda', 'p_drinks_water', 'p_ice'], HOST_PROVIDES, true],
  ['Juneteenth Cookout', 'Potluck — guests bring drinks', ['p_reddrink'], ['p_water_tea', 'p_ice'], {}, false],
  ['Thanksgiving Hosting', 'Guests bring the wine; host provides cider and water', ['p_wine_cider', 'p_wine_cider_white'], ['p_cider', 'p_coffee'], {}, false],
  ['Friendsgiving', 'Friends bring a bottle; host covers ice, water, and something alcohol-free', [], ['p_drinks', 'p_ice'], {}, false],
];

const eventOf = (type, pick, extra, more = {}) => {
  const call = getPlaybook(type).decisions.find((d) => d.drinksCall);
  return {
    id: 'by', type, date: '2026-12-12', guestEstimate: 30, guestMode: 'count', guestCountSource: 'host',
    foodChoices: { ...(type === 'Birthday' ? { age_band: 'A 21st birthday' } : {}), ...extra, [call.id]: pick }, ...more,
  };
};

describe.each(CASES)('%s, "%s"', (type, pick, theirs, hers, extra, everyone) => {
  const ev = eventOf(type, pick, extra);
  const list = playbookFoodPlan(ev).list;
  const row = (id) => list.find((l) => l.id === id);

  test('their rows stay listed at $0; hers are still bought', () => {
    for (const id of theirs) expect([id, row(id) && row(id).broughtByCommunity, row(id) && row(id).high]).toEqual([id, true, 0]);
    for (const id of hers) expect([id, !!row(id), !!(row(id) && row(id).broughtByCommunity)]).toEqual([id, true, false]);
    expect(row('p_ice') ? row('p_ice').high > 0 : true).toBe(true);
  });

  test('"everyone brings their own" never waits for a name', () => {
    if (!everyone) return;
    const named = { ...ev, ...nameFoodPatch(ev, theirs[0], 'Lee') };
    const plan = playbookFoodPlan(named);
    const r = plan.list.find((l) => l.id === theirs[0]);
    expect([r.broughtByLabel, r.broughtBy, canBeNamed(named, r)]).toEqual(['Everyone brings their own', '', false]);
    expect(bringingRows(plan).filter((x) => theirs.includes(x.id))).toEqual([]);
    expect(namedRows(named, plan).filter((x) => theirs.includes(x.id))).toEqual([]);
  });

  test('typing "BYOB" picks this answer, and the night still serves alcohol', () => {
    const call = getPlaybook(type).decisions.find((d) => d.drinksCall);
    expect(byobPickFor(getPlaybook(type).decisions, 'a party, BYOB')).toEqual({ id: call.id, pick });
    expect(servesAlcohol(ev)).toBe(true);
  });
});

test('Bachelor hears "BYOB" too; its one answer names the beer she buys, so the beer stays hers', () => {
  const pick = 'Beer only / BYOB';
  expect(byobPickFor(getPlaybook('Bachelor Party').decisions, 'BYOB')).toEqual({ id: 'bar', pick });
  const beer = playbookFoodPlan(eventOf('Bachelor Party', pick, {})).list.find((l) => l.id === 'p_beer');
  expect(beer.broughtByCommunity || false).toBe(false);
});

test('every answer worded as guests bringing is tagged, and every tag names a real answer', () => {
  const worded = /\b(byob|bring your own|guests bring|friends bring|family brings|everyone brings|bring a bottle|their own)\b/i;
  for (const pb of ALL_PLAYBOOKS) {
    const call = (pb.decisions || []).find((d) => d.drinksCall);
    if (!call) continue;
    const said = call.options.filter((o) => worded.test(o));
    const tag = call.guestsBring ? [call.guestsBring.option] : [];
    expect([pb.type, tag]).toEqual([pb.type, said]);
  }
});
