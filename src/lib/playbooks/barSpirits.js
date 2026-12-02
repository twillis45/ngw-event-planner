// ─── THE BAR'S SPIRITS, ONE SOURCE FOR EVERY PLAYBOOK (12/1/2026) ────────────
//
// Owner, 12/1/2026: "Add liquor but make sure change is systematic and has
// complete coverage." Until today a full bar, an open bar or a full cooler bar
// priced exactly like the beer-and-wine pick beside it (the 11/21/2026 ruling
// FULL_BAR_IS_BASELINE, now reversed). These are the lines such a pick buys,
// built once here and referenced by each playbook, never pasted:
//
//   <prefix>_spirits  Liquor for the bar, in 750ml bottles
//   <prefix>_mixers   Mixers for the bar, one pour per mixed drink
//   <prefix>_garnish  Limes and lemons, one fruit per 8 drinks (not for a
//                     cooler bar, which pours over ice from the can)
//
// THE QUANTITY is a purchasing allowance, not a consumption estimate:
//   spirits drinks a guest = the playbook's own drinks a guest
//                            x 25% (bar-provision-2026: a mixed bar is ~40%
//                              beer, and beer with wine is ~75% of volume)
//   bottles a guest        = spirits drinks a guest / 16 (a 1.5 oz standard
//                            drink, niaaa-standard-drink-2026; 16 pours a 750ml)
// It is bought ON TOP of the beer and wine lines, which already allow for every
// drink: the spirits share is not taken back out of them, so the bar stays
// stocked whichever way the crowd leans. That over-buy is the allowance's
// margin, stated in each line's note.
//
// Each line hangs on the drinks call (`dependsOnDecision`), so the cited
// budget (sourcedBudget) counts it in its "everything" step, with the beer and
// wine, never in the essentials a host sees first.
//
// Pass `when` (the drinks call's id and the picks that promise a bar) and, if
// the playbook hands its drinks to the guests on some answer, the same
// `friendsBringWhen` and `bringerLabel` as its drinks line. A BYOB, dry or
// cash pick never names these lines in `when`, so they never reach the list.

const SPIRITS_SHARE = 0.25;
const POURS_PER_BOTTLE = 16;
const DRINKS_PER_FRUIT = 8;
const round3 = (n) => Math.round(n * 1000) / 1000;

const ALLOWANCE = 'WHAT THIS NUMBER IS: a purchasing allowance sized so the bar does not run dry, not a prediction of how much anyone drinks, and not a target.';

export function barSpiritsLines({ prefix = 'p_bar', when, drinksPerGuest, drinksBasis, cooler = false, friendsBringWhen, bringerLabel, buyAt = 'T-3d' }) {
  if (!when || !when.id || !Array.isArray(when.in) || !when.in.length) throw new Error('barSpiritsLines: `when` must name the drinks call and its bar picks');
  if (!(drinksPerGuest > 0)) throw new Error('barSpiritsLines: `drinksPerGuest` must be the playbook\'s own rate');
  const spiritsDrinks = drinksPerGuest * SPIRITS_SHARE;
  const bring = friendsBringWhen ? { friendsBringWhen, bringerLabel: bringerLabel || 'Your guests' } : null;
  const basis = drinksBasis || `${drinksPerGuest} drinks a guest`;
  const lines = [
    {
      id: `${prefix}_spirits`, whenChoice: when, dependsOnDecision: when.id, ...bring,
      item: 'Liquor for the bar (vodka, whiskey or bourbon, rum, tequila)', category: 'beverage',
      qtyPerGuest: round3(spiritsDrinks / POURS_PER_BOTTLE), unit: 'bottle (750ml)',
      where: ['Liquor store', 'Total Wine', 'Costco'], unitCostRange: [13, 36], essential: false, buyAt,
      note: `About one 750ml bottle for every ${Math.round(POURS_PER_BOTTLE / spiritsDrinks)} guests: a quarter of the drinks poured as mixed drinks, 16 to a bottle, on top of the beer and wine.`,
      provenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['bar-provision-2026', 'niaaa-standard-drink-2026', 'drinks-pace-2026'], lastVerified: '2026-12-01',
        note: `${ALLOWANCE} LIMITATION: the 25% spirits share is the provisioning guides' mixed-bar figure, not a measure of this crowd; a whiskey crowd drinks more of it and a wine crowd less. The beer and wine lines are not reduced for it.`,
        claim: `Spirits drinks a guest = ${basis} x 25%: the US provisioning guides put a mixed bar at about 40% beer and beer with wine at about 75% of volume. A US standard drink is 1.5 fl oz of 80-proof spirits (NIAAA), so a 750ml bottle (25.4 fl oz) pours 16.`,
        sufficientWhen: 'Settled for the pour and the bottle. The spirits share is a planning convention; a host who knows the crowd moves it.' },
      costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['spirits-budgetbar-2026', 'spirits-retail-2026', 'liquor-shelf-tiers-2026'], lastVerified: '2026-12-01',
        claim: 'A mid-shelf 750ml bar bottle runs $13-36: budget shelf bottles are $12.95-15.95 (SKYY, Seagram\'s, Bacardi), blanco tequila clusters at $20.95-21.95, and popular-brand gin tops the range at $30.99-36.60. Bottom shelf (well) runs $10-30 and top shelf $50 and up.',
        sufficientWhen: 'Fetched prices are North Carolina and pre-tax; US spirits pricing is state-regulated, so a control state reads differently and this wants regional re-checking.' },
    },
    {
      id: `${prefix}_mixers`, whenChoice: when, dependsOnDecision: when.id, ...bring,
      item: 'Mixers for the bar (tonic, club soda, ginger ale, cola, juice)', category: 'beverage',
      qtyPerGuest: round3(spiritsDrinks), unit: 'pours (4 oz)',
      where: ['Grocery', 'Costco', 'Liquor store'], unitCostRange: [0.15, 0.6], essential: false, buyAt,
      note: 'One 4 oz pour of mixer for every mixed drink the liquor makes.',
      provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [],
        note: 'One mixer pour for each spirits drink, at 4 oz a pour, is our assumption: a mixed drink is the spirit plus its mixer, and no registered source sizes the mixer. It follows the liquor line\'s count, so it moves with it.' },
      costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['mixers-retail-2026', 'soda-12pack-2026'], lastVerified: '2026-12-01',
        claim: 'Bar mixers at retail: Canada Dry tonic 1L $1.99 (about $0.24 a 4 oz pour) and ginger ale 2L $2.99 at $0.04 an ounce (about $0.16 a pour); club soda sells at comparable prices; soda by the can runs $0.25-0.60.',
        sufficientWhen: 'One 1L tonic, one 2L ginger ale and one 12-pack of cola at the same store, divided into 4 oz pours, confirm the band.' },
    },
  ];
  if (!cooler) {
    lines.push({
      id: `${prefix}_garnish`, whenChoice: when, dependsOnDecision: when.id, ...bring,
      item: 'Garnish for the bar (limes and lemons)', category: 'beverage',
      qtyPerGuest: round3(spiritsDrinks / DRINKS_PER_FRUIT), unit: 'fruit',
      where: ['Grocery'], unitCostRange: [0.39, 0.69], essential: false, buyAt: 'T-1d',
      note: 'Cut into wedges the day of; one lime or lemon garnishes about 8 drinks.',
      provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [],
        note: 'Eight wedges to a fruit, one wedge a drink, is our assumption; no registered source counts wedges. It follows the liquor line\'s count.' },
      costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['garnish-produce-2026', 'lemons-retail-2026'], lastVerified: '2026-12-01',
        claim: 'A lime is $0.39 each at Target, with a USDA retail report showing limes individually $0.12-0.69; Walmart lists a lemon at $0.64 each. The band runs from the Target lime to the top of the USDA range.',
        sufficientWhen: 'A lime and a lemon priced each at the store the host uses.' },
    });
  }
  return lines;
}
