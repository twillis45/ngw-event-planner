// ─── EVERY DRINKS PICK BUYS WHAT IT PROMISES (12/1/2026) ─────────────────────
//
// Owner, 12/1/2026: "Add liquor but make sure change is systematic and has
// complete coverage." The 11/21/2026 ruling that a full bar is the cited
// baseline, with no spirits line beyond what the beer-and-wine pick already
// buys, is reversed for every playbook.
//
// The census: every option of every playbook's drinks call (drinksCall: true)
// is classified by what it PROMISES, by the written rule below, and priced at
// 30 guests with the host buying. An option the rule cannot classify fails.
//
// THE RULE, in order (the first match wins):
//   1. byob    The guests bring the alcohol: "BYOB", "bring your own",
//              "guests bring", "friends bring", "own the drinks".
//              The host buys no spirits.
//   2. cash    Guests pay for their own drinks: "cash", "drink tickets".
//              The cash-bar follow-up (cashBarCover.js) says which lines the
//              host still covers, so this file asks nothing of the spirits.
//   3. spirits The pick promises liquor: "full bar", "open bar", "cooler bar",
//              "cocktail", "signature drink", "liquor", "whiskey", "spirits",
//              "bartender", or a punch the playbook pours from its spirits.
//              The host buys a priced spirits line AND a mixers line, and a
//              garnish line when the pick names a cocktail, a punch or a bar
//              (a cooler bar and a bottle of whiskey pour without one).
//              A FULL bar ("full bar", "open bar", "cooler bar") buys a
//              spirits line priced in its own right, sized to the crowd: one
//              cocktail's batch is not a bar (the 11/21 ruling this reverses).
//   4. dry     No alcohol: "dry", "no alcohol", "zero-proof", "mocktail",
//              "family-friendly", "non-alcoholic", "soda", "aguas frescas",
//              "horchata", "coffee". No spirits line.
//   5. beerWine Beer, wine, champagne, cider: no spirits line.
// A pick whose words the rule misreads is listed in READS_AS, with why. Two
// classes exist only there: `either` (the pick may or may not pour liquor,
// so nothing is asserted) and `venue` (the drinks are bought on the venue's
// or restaurant's bill, not on the shopping list).
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';

// Picks that hold the drinks somewhere else, set so the drinks call is the
// thing being measured (their own defaults hand the drinks to the guests).
const CONTEXT = {
  'Watch Party': { potluck: 'Host provides all' },
  'Get-Together': { potluck: 'Host provides all' },
};

const RULES = [
  ['byob', /\b(byob|bring your own|guests bring|friends bring|everyone brings|own the drinks)\b/i],
  ['cash', /\b(cash|drink tickets?)\b/i],
  ['spirits', /\b(full bar|open bar|cooler bar|cocktails?|signature|liquor|whiskey|spirits?|bartender)\b/i],
  ['dry', /\b(dry|no alcohol|zero-proof|mocktails?|family-friendly|non-alcoholic|sodas?|aguas frescas|horchata|coffee)\b/i],
  ['beerWine', /\b(beer|wine|champagne|cider|pilsener|bottle)\b/i],
];

// [type, option, class, why the words alone misread it]
const READS_AS = [
  // Owner 12/30/2026: the four "who brings the drinks" questions.
  ['Bridal Shower', 'You provide the drinks', 'beerWine', 'The default: the mimosa bar is sparkling wine and juice.'],
  ['Elopement', 'You provide the drinks', 'beerWine', 'The default: one bottle of sparkling wine for the toast.'],
  ['Surprise Proposal', 'You provide the drinks', 'beerWine', 'The default: sparkling wine for the toast.'],
  ['Reunion', 'You provide the drinks', 'beerWine', 'The default: the one line is beer and wine.'],
  ['Reunion', 'Family brings the drinks', 'byob', 'The family brings the beer and wine; the host buys none.'],
  ['Sunday Dinner', 'You provide the drinks', 'beerWine', 'The default: the one line is wine.'],
  ['Sunday Dinner', 'Family brings the drinks', 'byob', 'The family brings the wine; the host buys none.'],
  ['New Year\'s Eve Party', 'You provide the drinks', 'either', 'The evening bar is one line for wine, beer and a batch cocktail.'],
  ['Bachelorette Party', 'You provide the drinks', 'spirits', 'The default: liquor for the batch cocktail and shots, with mixers.'],
  ['Brunch', 'Mimosa bar', 'beerWine', 'Sparkling wine cut with juice (p_bubbly); a mimosa pours no spirits.'],
  ['Brunch', 'Mimosa + Bloody Mary bar', 'spirits', 'The Bloody Mary bar pours vodka (p_bloody_vodka, priced with p_bloody\'s cited batch), with its mixer and celery garnish.'],
  ['Day Party', 'Self-serve punch + beer/wine', 'spirits', 'The punch pours from the playbook\'s spirits line (p_liquor, "Spirits for signature cocktail + punch").'],
  ['Card Party', 'Add a signature punch', 'either', 'The punch\'s spirit is optional (p_punch, "optional spirit").'],
  ['Gender Reveal', 'Pink/blue punch bar', 'beerWine', 'The punch bar is the zero-proof mocktail line; the beer and wine stay.'],
  ['Graduation', 'Separate adult area', 'beerWine', 'Where the adults drink, not what is bought: the beer and wine for adults.'],
  ['Retirement Party', 'Beer + wine + honoree\'s favorite', 'either', 'The favorite may be a spirit, a wine or a beer (p_fav_drink, two bottles).'],
  ['Bachelor Party', 'Light / pace-it', 'beerWine', 'The playbook buys the beer without the whiskey for a lighter night (p_whiskey whenChoice).'],
  ['Crab Feast', 'Add a non-alcoholic spread for kids/non-drinkers', 'beerWine', 'Adds a non-alcoholic spread beside the default beer.'],
  ['Crawfish Boil', 'Add a non-alcoholic / kids spread', 'beerWine', 'Adds a non-alcoholic spread beside the default beer.'],
  ['Friendsgiving', 'Host covers all the drinks', 'beerWine', 'The host covers the table wine (p_wine_host) and the alcohol-free side.'],
  ['Pupusa Gathering', 'Add a grown section (Pilsener / Suprema / beer)', 'beerWine', 'A grown section of beer: Pilsener, Suprema or another lager.'],
  ['Client Dinner', 'One round, then wine', 'venue', 'At a restaurant: the round is on the check (the restaurant vendor\'s food-and-beverage minimum), not bought at a store.'],
  ['Client Dinner', 'Full bar', 'venue', 'At a restaurant: the bar is on the check (the restaurant vendor\'s food-and-beverage minimum), not bought at a store.'],
];

// A full bar whose liquor is priced inside one cited line for the WHOLE bar
// (per drink, every kind), not a cocktail batch. Listed so the exception is
// read, not inferred. [type, option, line, why]
const WHOLE_BAR_LINE = [
  ['Wedding', 'Open bar (full)', 'p_bar_alcohol', 'The self-supplied bar is one cited per-drink line ($2-6 a drink, 7 a guest) whose own note splits it ~30% spirits. OWNER CALL: "Beer + wine + signature" buys the same line, so the two price alike until a source splits a beer-and-wine bar from a full one at a wedding.'],
];

const SPIRITS_LINE = /\b(spirits?|liquor|whiskey|bourbon|vodka|rum|tequila|gin|cognac)\b/i;
const MIXERS_LINE = /\b(mixers?|tonic|club soda|ginger ale|ginger beer|punch base)\b/i;
const GARNISH_LINE = /\b(garnish|citrus|lemons?|limes?|mint)\b/i;
const FULL_BAR = /\b(full bar|open bar|cooler bar)\b/i;
const NEEDS_GARNISH = /\b(cocktails?|punch|full bar|open bar|signature|bartender)\b/i;

const classify = (type, option) => {
  const o = READS_AS.find(([t, op]) => t === type && op === option);
  if (o) return o[2];
  const r = RULES.find(([, re]) => re.test(option));
  return r ? r[0] : null;
};

const plan = (type, picks, guests = 30) => playbookFoodPlan({
  id: 'promise', type, date: '2026-12-12', guestEstimate: guests, guestMode: 'count', guestCountSource: 'host',
  foodChoices: { ...(CONTEXT[type] || {}), ...picks },
});

// A line the host buys: on the plan, not a friend's to bring, and priced —
// itself, or by the line whose band covers it (partOf / pricedWith).
const hostBought = (fp) => {
  const rows = fp.list.filter((l) => l.cat === 'beverage' && !l.skipped && !l.friendBrings);
  const priced = new Set(rows.filter((l) => l.high > 0).map((l) => l.id));
  return rows.filter((l) => l.high > 0 || (l.pricedWith && priced.has(l.pricedWith)));
};
// A line that may pour liquor or wine or beer ("their go-to spirit / wine /
// regional beer") promises no liquor, so it does not count as one.
// A mixers line that names the liquor it is for ("Mixers for the brown liquor")
// is a mixers line.
const isMixers = (l) => MIXERS_LINE.test(l.item);
const isSpirits = (l) => SPIRITS_LINE.test(l.item) && !isMixers(l) && !/\b(zero-proof|non-alcoholic|mocktail|wine|beer)\b/i.test(l.item);

const census = () => {
  const out = [];
  for (const pb of ALL_PLAYBOOKS) {
    const d = (pb.decisions || []).find((x) => x && x.drinksCall === true);
    if (!d) continue;
    for (const option of d.options) {
      const cls = classify(pb.type, option);
      const rows = hostBought(plan(pb.type, { [d.id]: option }));
      const spirits = rows.filter(isSpirits);
      const mixers = rows.filter(isMixers);
      const garnish = rows.filter((l) => GARNISH_LINE.test(l.item));
      out.push({ type: pb.type, option, cls, spirits, mixers, garnish });
    }
  }
  return out;
};

const fault = ({ type, option, cls, spirits, mixers, garnish }) => {
  if (!cls) return `${type} · "${option}": unclassified`;
  if (cls === 'spirits') {
    const miss = [];
    if (!spirits.length) miss.push('no priced spirits line');
    else if (FULL_BAR.test(option) && !spirits.some((l) => l.high > 0)
      && !WHOLE_BAR_LINE.some(([t, o, id]) => t === type && o === option && spirits.some((l) => l.pricedWith === id))) miss.push('no bar spirits line of its own (only a cocktail batch)');
    if (!mixers.length) miss.push('no mixers line');
    if (NEEDS_GARNISH.test(option) && !/cooler bar/i.test(option) && !garnish.length) miss.push('no garnish line');
    return miss.length ? `${type} · "${option}": ${miss.join(', ')}` : null;
  }
  if (cls === 'cash' || cls === 'either' || cls === 'venue') return null;
  return spirits.length ? `${type} · "${option}" (${cls}): buys ${spirits.map((l) => l.id).join(', ')}` : null;
};

test('every drinks option is classified, and buys the spirits it promises and none it does not', () => {
  const faults = census().map(fault).filter(Boolean);
  expect(faults).toEqual([]);
});

test('every WHOLE_BAR_LINE entry names a real option and line, and says why', () => {
  for (const [type, option, id, why] of WHOLE_BAR_LINE) {
    const pb = ALL_PLAYBOOKS.find((p) => p.type === type);
    const d = pb && (pb.decisions || []).find((x) => x && x.drinksCall === true);
    expect([type, option, !!d && d.options.includes(option), (pb.purchases || []).some((p) => p.id === id)]).toEqual([type, option, true, true]);
    expect(why.length).toBeGreaterThan(20);
  }
});

test('every READS_AS entry names a real option and says why', () => {
  for (const [type, option, cls, why] of READS_AS) {
    const pb = ALL_PLAYBOOKS.find((p) => p.type === type);
    const d = pb && (pb.decisions || []).find((x) => x && x.drinksCall === true);
    expect([type, option, !!d && d.options.includes(option)]).toEqual([type, option, true]);
    expect(['byob', 'cash', 'spirits', 'dry', 'beerWine', 'either', 'venue']).toContain(cls);
    expect(why.length).toBeGreaterThan(20);
  }
});
