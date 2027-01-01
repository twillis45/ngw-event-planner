// ─── EVERY DRINKS PICK MOVES THE BILL, OR SAYS WHY NOT (11/21/2026) ──────────
//
// The census behind A1, A5 and A7. Every option of every playbook's drinks call
// is priced at 30 guests. Options that buy exactly the same drinks form a
// group, and every group is listed here as the same tier, with the reason. A
// new option that silently prices like its neighbor, or a listed group whose
// picks start pricing apart, fails this file.
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';

// Picks that hold the drinks somewhere else, set so the drinks call is the
// thing being measured (their own defaults hand the drinks to the guests).
const CONTEXT = {
  'Watch Party': { potluck: 'Host provides all' },
  'Get-Together': { potluck: 'Host provides all' },
};

// FULL_BAR_IS_BASELINE (11/21/2026) is retired. Owner, 12/1/2026: "Add liquor
// but make sure change is systematic and has complete coverage." A full, open or
// cooler bar now buys the shared bar lines (playbooks/barSpirits.js: liquor,
// mixers, garnish), so eleven of its groups left this list: Dinner Party,
// Birthday, Get-Together, Watch Party, Engagement Party, Anniversary,
// Retirement Party, Bachelor Party, Vow Renewal, Card Party and Fundraiser /
// Gala. Game Night's full bar and Holiday Party's one-cocktail pick left their
// groups. Wedding stays, as an owner call with its own reason.
// everyDrinksPromiseIsBought.test.js is the census behind it.
// The cash-bar follow-up (bar_cover, 11/21/2026) now prices every cash pick on
// the drinks call by what the host still covers, so those picks left the full
// bar's groups. Gala's "Two drink tickets, then cash" raises it too (#220
// Open, 11/22/2026), and prices its two tickets a guest, apart from both.

// [type, the picks that price the same, why]
const SAME_TIER = [
  // Owner 12/30/2026: "Guests bring their own" leaves the host buying what a dry party buys.
  ['Brunch', ['Guests bring their own', 'No alcohol (coffee, tea and juice)'], 'Either way the host buys no alcohol.'],
  ['Crab Feast', ['Dry / family-friendly', 'Guests bring their own'], 'Either way the host buys no alcohol.'],
  ['Halloween Party', ['Guests bring their own', 'Zero-proof only'], 'Either way the host buys no alcohol.'],
  ['The Cookout', ['Guests bring their own', 'Red drink + soda + water (family-friendly)'], 'Either way the host buys no alcohol.'],
  // Owner 12/30/2026: on BYOB everyone brings their own, so the host buys what a dry party buys.
  ['Birthday', ['BYOB', 'No alcohol'], 'Guests bring their own drinks on BYOB, so the host buys no alcohol at either pick.'],
  ['Graduation', ['BYOB', 'No alcohol'], 'Guests bring their own drinks on BYOB, so the host buys no alcohol at either pick.'],
  ['Dinner Party', ['BYOB', 'Zero-proof / dry'], 'Guests bring their own wine on BYOB, so the host buys no alcohol at either pick.'],
  ['Graduation', ['Beer + wine for adults', 'Separate adult area'], 'Where the adults drink, not what is bought.'],
  ['Game Night', ['Add one batch cocktail', 'Add one batch mocktail'], 'One batch at one cited band, cocktail or mocktail; the full bar now adds the bar lines.'],
  ['Housewarming', ['BYOB + host provides mixers/soda', 'Zero-proof / dry'], 'Either way the host buys only the soda, water and ice.'],
  // Owner, 11/26/2026: Thanksgiving's drinks question.
  ['Thanksgiving Hosting', ['Guests bring the wine; host provides cider and water', 'No alcohol: sparkling cider and water'], 'Either way the host buys only the sparkling cider and the coffee; no wine.'],
  ['Gender Reveal', ['Mocktails + soft drinks + beer/wine', 'Pink/blue punch bar'], 'OWNER CALL: the playbook does not say whether the punch bar pours beer and wine.'],
  ['Holiday Party', ['Hosted full bar, bartender controls pour', 'Hosted full bar, self-serve'],
    'Who pours is not what is bought. The one-cocktail pick now leaves the full bar\'s spirits and mixers (12/1/2026).'],
  ['Bachelor Party', ['Beer only / BYOB', 'Light / pace-it'], 'Both buy the beer without the spirits; no source sizes a lighter-drinking crowd.'],
  ['Engagement Party', ['Cash/limited bar', 'No alcohol'], 'Guests pay for their own at a cash bar, so she buys no alcohol either way.'],
  ['Friendsgiving', ['Friends bring a bottle; host covers ice, water, and something alcohol-free', 'No alcohol'], 'Her own share is alcohol-free either way.'],
  ['Game Night', ['Guests bring their own', 'No alcohol'], 'She buys no drinks either way.'],
  ['Retirement Party', ['Limited / cash bar', 'No alcohol'], 'Guests pay at a cash bar, so she buys no alcohol either way.'],
  ['Reunion', ['Family brings the drinks', 'No alcohol'], 'She buys no drinks either way.'],
  ['Sunday Dinner', ['Family brings the drinks', 'No alcohol'], 'She buys no drinks either way.'],
  ['Card Party', ['Guests bring their own', 'No alcohol'], 'She buys no drinks either way.'],
  ['Fish Fry', ['Sweet tea + red drink + soda + water', 'Family-friendly / dry', 'Guests bring their own'], 'The default pours no alcohol, so dry buys the same.'],
  ['Day Party', ['Signature cocktail + batched punch + beer/wine + water', 'Self-serve punch + beer/wine', 'Hired bartender'],
    'The bartender is a vendor booking, and the punch pours from the same spirits line as the cocktail.'],
  ['Juneteenth Cookout', ['Red drink + soda + water + iced tea', 'Family-friendly / dry'], 'Neither buys the grown-folks line.'],
  ['Crab Feast', ['Beer + soda + water + tea', 'Add a non-alcoholic spread for kids/non-drinkers'], 'OWNER CALL: no sourced line for the kids\' spread yet.'],
  ['Pupusa Gathering', ['Horchata + tamarindo (Salvadoran, morro seed)', 'Aguas frescas + sodas only', 'Add a grown section (Pilsener / Suprema / beer)', 'Coffee + sweet bread to close'],
    'OWNER CALL: one line covers beer or sodas at every pick, and there is no coffee line; no split is sourced.'],
  ['Wedding', ['Open bar (full)', 'Beer + wine + signature'], 'OWNER CALL: both buy the one cited self-supplied bar line, per drink at $2-6, whose own note splits it ~30% spirits; no source splits a beer-and-wine wedding bar from a full one (everyDrinksPromiseIsBought WHOLE_BAR_LINE).'],
  ['Client Dinner', ['Wine with dinner only', 'One round, then wine', 'Full bar'], 'OWNER CALL: the playbook has no cocktail or spirits line.'],
  ['Fundraiser / Gala', ['Cash bar', 'Dry'], 'Guests buy every drink at a cash bar; before the follow-up is answered the host covers its first set, the zero-proof, which is what a dry party buys. The tickets pick prices apart: its follow-up starts on the tickets, two a guest (owner, 11/22/2026).'],
];

const total = (type, picks) => {
  const fp = playbookFoodPlan({ id: 'census', type, date: '2026-12-12', guestEstimate: 30, guestMode: 'count', guestCountSource: 'host', foodChoices: { ...(CONTEXT[type] || {}), ...picks } });
  const rows = fp.list.filter((l) => l.cat === 'beverage' && !l.skipped);
  return `$${rows.reduce((s, l) => s + l.low, 0)}-${rows.reduce((s, l) => s + l.high, 0)}`;
};

const groupsOf = () => {
  const out = [];
  for (const pb of ALL_PLAYBOOKS) {
    const d = (pb.decisions || []).find((x) => x.drinksCall === true);
    if (!d) continue;
    const by = {};
    for (const o of d.options) (by[total(pb.type, { [d.id]: o })] = by[total(pb.type, { [d.id]: o })] || []).push(o);
    for (const picks of Object.values(by)) if (picks.length > 1) out.push([pb.type, picks]);
  }
  return out;
};

test('every drinks pick prices apart from the others, or its group is listed with a reason', () => {
  const key = ([type, picks]) => `${type}: ${[...picks].sort().join(' = ')}`;
  expect(groupsOf().map(key).sort()).toEqual(SAME_TIER.map(key).sort());
  for (const [, , why] of SAME_TIER) expect(why.length).toBeGreaterThan(20);
});

test('the picks the brief named do move the drinks total', () => {
  const moves = [
    ['Wedding', 'bar', 'Dry'], ['Wedding', 'bar', 'Cash bar'],
    ['Fundraiser / Gala', 'bar', 'Dry'], ['Housewarming', 'drinks', 'BYOB + host provides mixers/soda'],
    ['Housewarming', 'drinks', 'Zero-proof / dry'], ['Anniversary', 'beverage', 'Zero-proof / dry'],
    ['Vow Renewal', 'beverage', 'Zero-proof / dry'], ['Juneteenth Cookout', 'drinks', 'Potluck — guests bring drinks'],
    ['Gender Reveal', 'beverage', 'Mocktails + soft drinks only'], ['Get-Together', 'alcohol', 'BYOB'],
    ['Bachelor Party', 'bar', 'Beer only / BYOB'],
    ['Thanksgiving Hosting', 'drinks', 'No alcohol: sparkling cider and water'],
    ['Thanksgiving Hosting', 'drinks', 'Guests bring the wine; host provides cider and water'],
    // The cash-bar follow-up (integration, 11/21/2026): a cash or limited bar
    // prices below the hosted bar it used to equal.
    ['Engagement Party', 'bar', 'Cash/limited bar'], ['Retirement Party', 'bar', 'Limited / cash bar'],
    ['Retirement Party', 'bar', 'Beer/wine + a signature cocktail'],
    ['Holiday Party', 'alcohol_service', 'Drink tickets / cash bar'],
  ];
  for (const [type, id, pick] of moves) {
    expect([type, pick, total(type, { [id]: pick }) !== total(type, {})]).toEqual([type, pick, true]);
  }
});
