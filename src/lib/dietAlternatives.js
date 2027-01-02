// ─── DIET ALTERNATIVES: ONE RULE FOR EVERY DIET (owner OK, 12/2/2026) ────────
//
// "The food meals need a systematic change not just pescatarian." Spec and
// decisions: artifact WBsfHEE6FC9YhhczVXQ942 (owner approved all four).
//
// The rule, for every diet a guest can reply with:
//   (a) which lines suit them                       EXCLUDES below
//   (b) whether a main or dessert already covers them
//   (c) if not, the line added for them, sized to their count, and taken out
//       of the line it stands in for.
//
// This file is the ONE table. The food plan (lib/playbooks playbookFoodPlan)
// calls it; no surface branches on a diet or a playbook.
//
// Amounts are never invented here. An added line takes its quantity from the
// line it stands in for (that line's own per-guest rate × the diet's count) and
// its price band from that line's own band, and says so in its note. Where the
// stand-in usually costs more (gluten-free buns) the note says that too.
//
// Allergy wording is "check the label", never "safe": names are all a shopping
// list knows.

import { porkTagOf } from './dishPorkTags';

// ── What a line is, by its name ───────────────────────────────────────────────
const FISH = /\b(fish|salmon|tuna|tilapia|catfish|cod|trout|whiting|anchovy|sardines?|mahi|porgies|porgy|snapper|bass)\b/i;
const SHELLFISH = /\b(shrimp|crabs?|lobsters?|clams?|oysters?|mussels?|scallops?|crawfish|crayfish|shellfish|prawns?)\b/i;
const MEAT = /\b(burgers?|patt(?:y|ies)|hot ?dogs?|beef|pork|chicken|ribs?|brisket|sausages?|bacon|ham|hocks?|turkey|wings?|oxtails?|half-?smokes?|hot links?|lamb|goat|meatballs?|steaks?|charcuterie|cured meats?|salami|prosciutto|pepperoni|chicharr[oó]n|jerk|drumsticks?|thighs?|carne|chorizo|kielbasa|andouille|neck bones?|chitterlings|wieners?)\b/i;
const PORK = /\b(pork|bacon|ham|hocks?|sausages?|hot ?dogs?|hot links?|half-?smokes?|chicharr[oó]n|chitterlings|kielbasa|andouille|chorizo|prosciutto|salami|pepperoni|spare ?ribs|baby back|neck bones?)\b/i;
// A sausage named for a bird or beef is not pork (turkey sausage, chicken andouille, beef hot dogs).
const NOT_PORK = /\b(?:turkey|chicken|beef)(?:\s+(?:smoked|breakfast|italian))?\s+(?:sausages?|hot ?dogs?|hot links?|half-?smokes?|kielbasa|andouille|chorizo|salami|pepperoni|bacon)\b/gi;
// Charcuterie is held like pork (owner, 1/2/2027): a halal or kosher table's list sets it aside until the host adds it back.
const CHARCUTERIE = /\b(charcuterie|cured meats?)\b/i;
export const isCharcuterieLine = (name) => CHARCUTERIE.test(String(name || ''));
// A rib with no beef in the name is a pork rib (the cookout's racks).
const isPork = (n) => isCharcuterieLine(n) || PORK.test(n.replace(NOT_PORK, ' ')) || (/\bribs?\b/i.test(n) && !/\bbeef\b/i.test(n));
// A veggie burger and a bun line name meat words without being meat.
const MEATLESS = /\b(?:portobello|veggie|vegetable|plant-based|black bean|bean|tofu|impossible|beyond|meatless|mushroom)\s+(?:burgers?|patt(?:y|ies)|dogs?|hot ?dogs?)\b|\b(?:burger|hot ?dog|slider)s?(?:\s*(?:\+|and|&|\/)\s*(?:burger|hot ?dog|slider)s?)?\s+buns?\b/gi;
const clean = (name) => String(name || '').replace(MEATLESS, ' ');

export const isMeatLine = (name) => MEAT.test(clean(name));
// A dish the data lists answers by its tag (lib/dishPorkTags); the words are read only for a name the data does not hold (her own dish).
export const isPorkLine = (name) => { const tag = porkTagOf(name); return tag ? tag === 'pork' || tag === 'unstatedHeld' : isPork(clean(name)); };
export const isFishLine = (name) => { const n = clean(name); return FISH.test(n) && !MEAT.test(n); };
export const isShellfishLine = (name) => { const n = clean(name); return SHELLFISH.test(n) && !MEAT.test(n) && !FISH.test(n); };
const hasShellfish = (name) => SHELLFISH.test(clean(name));
const hasFish = (name) => { const n = clean(name); return FISH.test(n) && !/shellfish/i.test(n); };

const GLUTEN = /\b(bread|buns?|rolls?|baguettes?|crostini|crackers?|pasta|noodles?|macaroni|spaghetti|flour|cakes?|cupcakes?|pies?|cookies?|biscuits?|brownies?|wheat|pretzels?|crust|breaded|breading|stuffing|cobbler|pudding|tortillas?|pizza|sandwich(?:es)?|sliders?|wraps?|hush ?pupp(?:y|ies)|injera|cornbread|wafers?|donuts?|doughnuts?|pastr(?:y|ies)|croissants?|muffins?)\b/i;
const DAIRY = /\b(cheese|cheddar|butter|cream|milk|yogurt|ranch|custard|ice cream|pudding|cheesecake|cakes?|cupcakes?|brownies?|cookies?|mac (?:&|and) cheese)\b/i;
const EGG = /\b(eggs?|mayo|mayonnaise|aioli|custard|meringue|quiche|frittata|potato salad|pudding|cakes?|cupcakes?|cookies?|brownies?|cheesecake|flan|pies?|cobbler)\b/i;
const NUT = /\b(peanuts?|almonds?|pecans?|walnuts?|cashews?|pistachios?|hazelnuts?|praline|nuts?)\b/i;
// Word boundaries keep butternut, coconut, nutmeg and doughnut out.
const hasNut = (n) => NUT.test(n);
const DESSERT = /\b(desserts?|cakes?|cupcakes?|pies?|cookies?|pudding|cobbler|brownies?|ice cream|s'mores|candy|cheesecake|tarts?|donuts?|doughnuts?|sweets?|cannoli|churros?|flan|tres leches|pastr(?:y|ies)|bark|watermelon|fruit)\b/i;
const ALCOHOL = /\b(wine|beer|cocktails?|spirits?|liquor|champagne|sangria|rum|vodka|whiskey|bourbon|tequila|gin|prosecco|mimosas?|hard cider|seltzer|alcohol|bar)\b/i;
const NON_ALCOHOLIC = /\b(mocktails?|zero-proof|non-alcoholic|soda|soft drinks?|juice|water|tea|coffee|lemonade|punch|horchata|tamarindo|sweet tea|red drink|kool-?aid|electrolyte|sparkling cider|sodas)\b/i;

// A protein line: what a kid or a diet eats less of, and what counts as a main.
// Moved here from the food plan (its isAppetiteFood) so the plan and this table
// read one definition. Plural-tolerant on purpose ("crabs", "ribs", "wings").
// A bun or bread line is not protein, even when it names what it holds.
const PROTEIN = /(rib|chicken|brisket|sausage|hot ?link|hot ?dog|half-?smoke|pork|beef|turkey|seafood|shrimp|prawn|fish|crab|crawfish|lobster|lamb|oxtail|wing|meatball|steak|burger|salmon|bacon|ham|goat|jerk|drumstick|thigh|fillet|filet|whiting|catfish|porg)/i;
export const isProteinLine = (name) => !/\b(buns?|bread)\b/i.test(String(name || '')) && PROTEIN.test(String(name || ''));

// A bread staple a gluten-free guest needs a stand-in for: buns, rolls, bread,
// tortillas, injera. Not chips, not a dish's own accompaniment ("Butter for the
// rolls"), not cornbread (a side), not a caterer's per-plate dinner.
export const isGlutenStaple = (name) => {
  const n = String(name || '');
  return SWAP_PATTERNS.some((re) => re.test(n)) && !/\bcornbread\b/i.test(n) && !DESSERT.test(n)
    && !/\b(caterer|catering|per-plate|chips)\b|\bfor the\b/i.test(n);
};

// ── (a) and (b): which protein lines each reply cannot eat ───────────────────
// A protein line is sized to the guests who eat it: everyone, less the kids
// adjustment, less each reply below whose rule excludes the line.
export const EXCLUDES = Object.freeze({
  Vegetarian: () => true,                     // every protein line
  Vegan: () => true,
  Pescatarian: (n) => isMeatLine(n),          // fish and seafood suit them
  Shellfish: (n) => hasShellfish(n),
  'Shellfish allergy': (n) => hasShellfish(n),
  'Fish allergy': (n) => hasFish(n),
  Halal: (n) => isPorkLine(n),
  Kosher: (n) => isPorkLine(n) || hasShellfish(n),
});

const count = (counts, tag) => Math.max(0, Math.round(Number((counts || {})[tag]) || 0));

/** How many of the replies cannot eat this protein line. */
export function guestsWhoSkip(name, counts) {
  let n = 0;
  for (const [tag, skips] of Object.entries(EXCLUDES)) {
    // 'Shellfish allergy' is the legacy spelling of 'Shellfish'; count one.
    if (tag === 'Shellfish allergy' && count(counts, 'Shellfish')) continue;
    if (count(counts, tag) && skips(name)) n += count(counts, tag);
  }
  return n;
}

/** Whether any reply would skip a protein line, so the protein base must move. */
export const anyProteinRule = (counts) => Object.keys(EXCLUDES).some((t) => count(counts, t) > 0);

// ── (c) mains: who joins the meatless main, and when a fish main is added ─────
// The meatless main suits every reply here: no meat, fish or shellfish.
// Vegetarians and vegans always join it (the mains are meat). Everyone else
// joins only when every main on the list is off-limits to them; a menu with
// no protein lines at all (a snack party) has no main to stand in for.
const JOIN_ORDER = [
  ['Vegan', 'vegan'], ['Vegetarian', 'vegetarian'], ['Pescatarian', 'pescatarian'],
  ['Halal', 'halal'], ['Kosher', 'kosher'], ['Shellfish', 'shellfish-allergic'],
  ['Fish allergy', 'fish-allergic'],
];

// THE FISH MAIN (owner decision, option B, 12/3/2026): when pescatarians are
// the only guests the meatless main would be added for, they get a fish main
// sized to their count instead. When anyone else needs the meatless main
// (vegetarians, vegans, or a halal or kosher guest at an all-pork menu),
// pescatarians join it: one added dish, never two. Fish- and shellfish-
// allergic guests are never counted on the fish main.
/**
 * @param mains  the protein lines on the list the host is buying (names)
 * @returns {{ n, groups, byTag, fishN }} who joins the meatless main, their
 *   words, and how many pescatarians get the fish main instead (0 for none)
 */
export function meatlessMainGuests(mains, counts) {
  const byTag = {};
  const shell = count(counts, 'Shellfish') || count(counts, 'Shellfish allergy');
  for (const [tag] of JOIN_ORDER) {
    const c = tag === 'Shellfish' ? shell : count(counts, tag);
    if (!c) continue;
    if (tag === 'Vegan' || tag === 'Vegetarian') { byTag[tag] = c; continue; }
    if (!mains.length) continue;
    const skip = EXCLUDES[tag];
    if (mains.every((m) => skip(m))) byTag[tag] = c;
  }
  let fishN = 0;
  const tags = Object.keys(byTag);
  if (tags.length === 1 && tags[0] === 'Pescatarian') { fishN = byTag.Pescatarian; delete byTag.Pescatarian; }
  const groups = JOIN_ORDER.filter(([t]) => byTag[t]).map(([, w]) => w);
  return { n: Object.values(byTag).reduce((a, b) => a + b, 0), groups, byTag, fishN };
}

/** The fish main's note: who it is for, and the fish-allergy caution when one
 *  is in the party (allergy wording is "keep it apart", never "safe"). */
export function fishMainNote({ fishAllergy }) {
  return [
    'So your pescatarian guests have a real main, not just sides.',
    fishAllergy ? 'A guest has a fish allergy: serve this apart and keep it off their plate.' : null,
  ].filter(Boolean).join(' ');
}

const joinWords = (ws) => (ws.length > 1 ? `${ws.slice(0, -1).join(', ')} and ${ws[ws.length - 1]}` : ws[0]);

/** Who a diet main is for, in its list line (owner, 12/12/2026): "(for 3
 *  vegetarian guests)", "(for 2 vegan and vegetarian guests)". */
export function forGuestsLabel(n, groups) {
  const who = Array.isArray(groups) && groups.length ? `${joinWords(groups)} ` : '';
  return `(for ${n} ${who}${n === 1 ? 'guest' : 'guests'})`;
}

/** What the vegan main is, and the labels to read: said by the line's note and by the menu card. */
export const veganSentence = (check) => ['This one is vegan: no meat, fish, dairy, eggs or honey.', check].filter(Boolean).join(' ');

/** The meatless main's note: who it is for. The words hosts know are kept when
 *  only vegetarians and vegans are on it. */
export function meatlessMainNote({ groups, vegan, check }) {
  const onlyVeg = groups.every((g) => g === 'vegan' || g === 'vegetarian');
  const who = onlyVeg ? (vegan ? 'vegan and vegetarian' : 'vegetarian/vegan') : joinWords(groups);
  const head = `So your ${who} guests have a real main, not just sides.`;
  if (!vegan) return head;
  return `${head} ${veganSentence(check)}`;
}

// ── (c) swaps: the default table ─────────────────────────────────────────────
// Each entry: the reply it serves, the lines it stands in for, and its name.
// A playbook's own authored alternative wins where it names the diet
// (Ethiopian Coffee Ceremony's "Gluten-free injera (teff only)"); then the
// cuisine table below; then the default name.
export const SWAPS = Object.freeze([
  { tag: 'Gluten-free', id: 'gf-buns', standsIn: /\bbuns?\b/i, name: 'Gluten-free buns', check: 'Check the package says certified gluten-free, and keep them off the shared tray.' },
  { tag: 'Gluten-free', id: 'gf-rolls', standsIn: /\brolls?\b/i, name: 'Gluten-free rolls', check: 'Check the package says certified gluten-free, and keep them off the shared tray.' },
  { tag: 'Gluten-free', id: 'gf-bread', standsIn: /\b(?:bread|baguettes?|crostini)\b/i, name: 'Gluten-free bread', check: 'Check the package says certified gluten-free, and keep it off the shared board.' },
  { tag: 'Gluten-free', id: 'gf-tortillas', standsIn: /\b(?:flour )?tortillas?\b/i, name: 'Corn tortillas', check: 'Check the package says gluten-free; some corn tortillas add wheat.' },
  { tag: 'Gluten-free', id: 'gf-injera', standsIn: /\binjera\b/i, name: 'Gluten-free injera (teff only)', check: 'Check it is 100% teff; many injera mix in wheat or barley.' },
]);

const SWAP_PATTERNS = SWAPS.map((sw) => sw.standsIn);

// Desserts: one stand-in for each allergy whose every dessert names it.
export const DESSERT_RULES = Object.freeze([
  { tag: 'Gluten-free', id: 'gf-dessert', has: (n) => GLUTEN.test(n), words: 'gluten-free', check: 'Check the label of anything packaged for gluten.' },
  { tag: 'Dairy-free', id: 'df-dessert', has: (n) => DAIRY.test(n), words: 'dairy-free', check: 'Check the label of anything packaged for milk.' },
  { tag: 'Egg allergy', id: 'egg-dessert', has: (n) => EGG.test(n), words: 'egg-free', check: 'Check the label of anything packaged for egg.' },
  { tag: 'Nut allergy', id: 'nut-dessert', has: (n) => hasNut(n), words: 'nut-free', check: 'Check the label for “may contain nuts.”' },
]);
export const DEFAULT_DESSERT = 'Fresh fruit';

// Cuisine table: the dessert stand-in that belongs to the meal. Names only;
// every amount still comes from the dessert it stands in for.
export const CUISINE_DESSERT = Object.freeze({
  Cookout: 'Watermelon', 'The Cookout': 'Watermelon', 'Juneteenth Cookout': 'Watermelon', 'Backyard BBQ': 'Watermelon',
  'Fish Fry': 'Watermelon', 'Crab Feast': 'Watermelon', 'Crawfish Boil': 'Watermelon', 'Low Country Boil': 'Watermelon',
  'Pupusa Gathering': 'Fresh mango', 'Quinceañera': 'Fresh mango',
});

export const NA_DRINK = { tag: 'Alcohol-free', id: 'na-drink', name: 'Sparkling cider (non-alcoholic)' };

const NOTE = {
  nutLine: 'A guest has a nut allergy: serve this apart and label it.',
  nutLabel: 'A guest has a nut allergy: check the label for “may contain nuts.”',
  halal: 'A guest keeps halal: buy halal-certified meat and check the certification.',
  kosher: 'A guest keeps kosher: buy kosher-certified meat and check the certification. Meat served with dairy is not checked here.',
};

const plural = (n, one, many) => (n === 1 ? one : many);
// What a stand-in of `qty` units for `n` guests costs, from the line it stands
// in for: that line's own per-unit band where it has one (a brought dish keeps
// its band even though the host pays nothing for it), else the per-guest share
// of the line that prices it (a kit's members point at their dish).
function standInPrice(line, byId, guests, qty, n) {
  const pul = Number(line.perUnitLow) || 0; const puh = Number(line.perUnitHigh) || 0;
  if (pul > 0 || puh > 0) return { low: Math.round(qty * pul), high: Math.round(qty * puh) };
  const priced = line.pricedWith && byId[line.pricedWith] ? byId[line.pricedWith] : line;
  const g = Math.max(1, guests);
  return { low: Math.round(((Number(priced.low) || 0) / g) * n), high: Math.round(((Number(priced.high) || 0) / g) * n) };
}
// A line the host is not buying herself, or that has no quantity of its own.
const notHers = (line) => !!(line.qtyOverridden || line.friendBrings || line.broughtByCommunity || line.pricedWith);

/**
 * The swaps, dessert stand-ins, drink and notes for this list.
 * Pure: reads the list, returns what to add and what to take out.
 *
 * @param list     the food plan's lines (after the meatless main)
 * @param counts   dietCountsFor(event)
 * @param guests   the plan's guest count
 * @param playbook the event's playbook (authored alternatives, type)
 * @returns {{ add: object[], reduce: {id, by, to}[], notes: {id, text}[] }}
 */
export function dietAlternatives({ list, counts, guests, playbook }) {
  const out = { add: [], reduce: [], notes: [] };
  const live = (list || []).filter((it) => it && !it.skipped && !it.dietDerived && !it.dietSwap);
  const byId = Object.fromEntries((list || []).map((it) => [it.id, it]));
  const g = Math.max(1, Number(guests) || 1);
  const type = playbook && playbook.type;
  const authored = (id, re) => {
    const p = ((playbook && playbook.purchases) || []).find((x) => x.id === id);
    const alt = (p && Array.isArray(p.alternatives) ? p.alternatives : [])
      .map((a) => (typeof a === 'string' ? a : a && a.name)).find((a) => a && re.test(a));
    return alt ? alt.split(/\s+[—-]\s+/)[0].trim() : null;
  };

  // Gluten-free staples: one stand-in per bread line, sized from its own rate.
  const gf = count(counts, 'Gluten-free');
  if (gf) {
    for (const line of live.filter((it) => it.group === 'Food' && isGlutenStaple(it.item))) {
      const sw = SWAPS.find((w) => w.standsIn.test(line.item));
      const rate = Number(line.perGuest) || ((Number(line.qty) || 0) / g);
      if (!(rate > 0)) continue;
      const qty = Math.ceil(rate * gf);
      const price = standInPrice(line, byId, g, qty, gf);
      const name = authored(line.id, /gluten-free/i) || sw.name;
      out.add.push({
        id: `diet-gf-${line.id}`, standsInFor: line.id, tag: 'Gluten-free', item: `${name} (for ${gf} ${plural(gf, 'guest', 'guests')})`,
        short: `${name} · ${gf}`, qty, unit: line.unit, low: price.low, high: price.high,
        perUnitLow: line.perUnitLow, perUnitHigh: line.perUnitHigh, where: line.where,
        note: `So your gluten-free ${plural(gf, 'guest has', 'guests have')} ${name.toLowerCase().replace(/ \(.*\)$/, '')} too. ${sw.check} Priced like the ${String(line.short || line.item).toLowerCase()}; gluten-free usually costs more.`,
      });
      if (!notHers(line)) out.reduce.push({ id: line.id, by: qty, to: `diet-gf-${line.id}` });
    }
  }

  // Desserts: when every dessert names the allergen, one stand-in for them.
  const desserts = live.filter((it) => (it.group === 'Dessert' || it.group === 'Food') && DESSERT.test(it.item));
  if (desserts.length) {
    const need = DESSERT_RULES.filter((r) => count(counts, r.tag) > 0 && desserts.every((d) => r.has(d.item)));
    if (need.length) {
      // One stand-in covers every allergy that needs it: fruit has none of them.
      const n = Math.max(...need.map((r) => count(counts, r.tag)));
      const lead = desserts.find((d) => !d.pricedWith && (Number(d.high) || Number(d.perUnitHigh))) || desserts[0];
      const name = CUISINE_DESSERT[type] || DEFAULT_DESSERT;
      const rate = Number(lead.perGuest) || 1;
      const price = standInPrice(lead, byId, g, Math.ceil(rate * n), n);
      const words = joinWords(need.map((r) => r.words));
      out.add.push({
        id: 'diet-dessert', standsInFor: lead.id, tag: need.map((r) => r.tag).join(', '), item: `${name} (for ${n} ${plural(n, 'guest', 'guests')})`,
        short: `${name} · ${n}`, qty: Math.ceil(rate * n), unit: lead.unit || 'servings',
        low: price.low, high: price.high, where: ['Grocery'],
        note: `So your ${words} ${plural(n, 'guest has', 'guests have')} a dessert too. ${need.map((r) => r.check).join(' ')} Priced like the ${String(lead.short || lead.item).toLowerCase()}.`,
      });
      if (!notHers(lead) && lead.perGuest) out.reduce.push({ id: lead.id, by: Math.ceil(rate * n), to: 'diet-dessert' });
    }
  }

  // Alcohol-free: a toast or bar with nothing else to drink gets a sparkling cider.
  const af = count(counts, 'Alcohol-free');
  const drinks = live.filter((it) => it.group === 'Drinks' && !/^ice\b/i.test(it.item));
  if (af && drinks.length && drinks.every((d) => ALCOHOL.test(d.item) && !NON_ALCOHOLIC.test(d.item))) {
    const lead = drinks.find((d) => !d.pricedWith) || drinks[0];
    const rate = Number(lead.perGuest) || ((Number(lead.qty) || 0) / g);
    const qty = Math.max(1, Math.ceil(rate * af));
    const share = Math.min(1, qty / Math.max(1, Number(lead.qty) || 1));
    out.add.push({
      id: 'diet-na-drink', standsInFor: lead.id, tag: 'Alcohol-free', item: `${NA_DRINK.name} (for ${af} ${plural(af, 'guest', 'guests')})`,
      short: `Sparkling cider · ${af}`, qty, unit: lead.unit, group: 'Drinks',
      low: Math.round((Number(lead.low) || 0) * share), high: Math.round((Number(lead.high) || 0) * share), where: ['Grocery'],
      note: `So your ${plural(af, 'guest who doesn’t', 'guests who don’t')} drink alcohol can raise a glass too. Priced like the ${String(lead.short || lead.item).toLowerCase()}; cider usually costs less.`,
    });
  }

  // Notes on the lines that stay: nuts, and the certification halal and kosher need.
  if (count(counts, 'Nut allergy')) {
    for (const it of live) {
      if (hasNut(it.item)) out.notes.push({ id: it.id, text: NOTE.nutLine });
      else if (DESSERT.test(it.item) || /\b(sauce|bread|buns?|rolls?|crackers?|granola|trail mix|chocolate)\b/i.test(it.item)) out.notes.push({ id: it.id, text: NOTE.nutLabel });
    }
  }
  for (const [tag, text] of [['Halal', NOTE.halal], ['Kosher', NOTE.kosher]]) {
    if (!count(counts, tag)) continue;
    for (const it of live) {
      if (it.group !== 'Food') continue;
      const n = clean(it.item);
      if (MEAT.test(n) && !EXCLUDES[tag](it.item)) out.notes.push({ id: it.id, text });
    }
  }
  return out;
}

export const _test = { isPork, hasNut, DESSERT, GLUTEN, DAIRY, EGG, ALCOHOL, NON_ALCOHOLIC, SWAPS };
