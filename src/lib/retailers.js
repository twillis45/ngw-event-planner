// ─── THE ONE RETAILER TABLE (P4-1, owner 12/17/2026: "go with your recommendations") ───────────────────────────────────
// Finding #312-#314 (NYE-25 walkthrough): the shopping links came from three hand lists (supplyRetailLinks in playbooks,
// ORDER_LINKS in doItForMe, a STORE_SEARCH map inside the shell) plus free-text `where` labels. The row differed by item
// with no stated rule, Harris Teeter had no link even when a Harris Teeter store was picked, and the Total Wine link
// carried no place.
//
// EVERY LINK HERE IS A LINK. Nothing is fetched, ordered, sent or logged in; a link opens the retailer's own public site.
// UX_07: copy says "opens their site", never "order" or "buy now".
//
// WHAT IS VERIFIED, AND WHAT IS NOT (12/17/2026):
//  - Search URL forms for Amazon, Walmart, Target, Costco, Instacart and Total Wine are the forms this app already shipped
//    and a host already opened (Instacart's `?k=` also verified by fetch, see instacart.js).
//  - harristeeter.com/q/<terms>, kroger.com/q/<terms> and kingsoopers.com/q/<terms> are search-results pages on the
//    retailers' own sites, seen in the public web index on 12/17/2026. Not a documented API; a link, so a change on their
//    side shows as a normal search page, never a wrong price.
//  - NO retailer's public search URL carries the host's ZIP or city in a form we could verify. So `area` is null for all of
//    them: no parameter is added, and the link is location-free. A retailer's own site picks its own store. The place comes
//    in through the documented Google Maps search URL instead (mapsNearUrl, developers.google.com/maps/documentation/urls),
//    on a separate "near <area>" link that says it opens a map.
//  - Ralphs, QFC, Fred Meyer, Fry's, Smith's and the other Kroger banners have no link: their URL form is unverified.
//  - No party-store chain is listed: no search URL form was verified.
//
// ONE TABLE: a retailer is added HERE and nowhere else (hostv2/scripts/singleSourceCensus.mjs counts a second list).
// A kind -> retailers RULE is stated in KIND_DEFAULTS below, never per item.

const enc = encodeURIComponent;
// Path-style searches (/q/<terms>) join the words with "+", the form those sites use in their own links.
const plus = (q) => String(q).trim().split(/\s+/).filter(Boolean).map(enc).join('+');

/** @typedef {{ id:string, label:string, kinds:string[], physical:boolean, aliases:RegExp[], search:(q:string)=>string, area:null|((area:string)=>string) }} Retailer */
/** @type {Retailer[]} */
export const RETAILERS = [
  { id: 'total-wine',    label: 'Total Wine',   kinds: ['alcohol'],                       physical: true,  aliases: [/^total wine/i],           search: (q) => 'https://www.totalwine.com/search/all?text=' + enc(q), area: null },
  { id: 'harris-teeter', label: 'Harris Teeter', kinds: ['grocery', 'alcohol'],           physical: true,  aliases: [/^harris teeter/i],        search: (q) => 'https://www.harristeeter.com/q/' + plus(q), area: null },
  { id: 'kroger',        label: 'Kroger',       kinds: ['grocery', 'alcohol'],            physical: true,  aliases: [/^kroger/i],               search: (q) => 'https://www.kroger.com/q/' + plus(q), area: null },
  { id: 'king-soopers',  label: 'King Soopers', kinds: ['grocery', 'alcohol'],            physical: true,  aliases: [/^king soopers/i],         search: (q) => 'https://www.kingsoopers.com/q/' + plus(q), area: null },
  { id: 'costco',        label: 'Costco',       kinds: ['grocery', 'alcohol', 'supplies'], physical: true,  aliases: [/^costco/i],               search: (q) => 'https://www.costco.com/CatalogSearch?dept=All&keyword=' + enc(q), area: null },
  { id: 'walmart',       label: 'Walmart',      kinds: ['grocery', 'supplies'],           physical: true,  aliases: [/^walmart/i],              search: (q) => 'https://www.walmart.com/search?q=' + enc(q), area: null },
  { id: 'target',        label: 'Target',       kinds: ['grocery', 'supplies'],           physical: true,  aliases: [/^target\b/i],             search: (q) => 'https://www.target.com/s?searchTerm=' + enc(q), area: null },
  { id: 'amazon',        label: 'Amazon',       kinds: ['supplies'],                      physical: false, aliases: [/^amazon(?! fresh)/i],     search: (q) => 'https://www.amazon.com/s?k=' + enc(q), area: null },
  // Amazon Fresh has one storefront page, no search form we shipped. The bare /alm/storefront
  // address is "Page Not Found" (12/30/2026); /fresh forwards to the store, with its brand id.
  { id: 'amazon-fresh',  label: 'Amazon Fresh', kinds: ['grocery'],                       physical: false, aliases: [/^amazon fresh/i],         search: () => 'https://www.amazon.com/fresh', area: null },
  { id: 'instacart',     label: 'Instacart',    kinds: ['grocery', 'alcohol', 'supplies'], physical: false, aliases: [/^instacart/i],            search: (q) => 'https://www.instacart.com/store/s?k=' + enc(q), area: null },
];

export const retailerById = (id) => RETAILERS.find((r) => r.id === id) || null;

/**
 * THE RULE: which retailers show for which kind of item, in order. A table, not a per-item hand list.
 * Every kind has at least one. A retailer is offered only where its own `kinds` agree (a test holds both).
 *  - alcohol:  Total Wine first. Amazon and Walmart are not offered (they do not sell wine or spirits to a
 *              local host in most places; 12/17/2026, finding #313).
 *  - grocery:  Walmart and Target. Amazon is not offered for food (finding #313: cider).
 *  - supplies: Amazon, Walmart and Target, the three the app always offered for supplies.
 * Added on top by retailLinks(): the retailers a line's own "Buy it at" names, and the store the host picked.
 */
export const KIND_DEFAULTS = {
  alcohol: ['total-wine'],
  grocery: ['walmart', 'target'],
  supplies: ['amazon', 'walmart', 'target'],
};

/** The table id a free-text label names ("Total Wine", "Costco/Sam's", "Harris Teeter - Old Town Alexandria"), or null. */
export function retailerIdFor(label) {
  const s = String(label == null ? '' : label).trim();
  if (!s) return null;
  const hit = RETAILERS.find((r) => r.aliases.some((re) => re.test(s)));
  return hit ? hit.id : null;
}

// ── WHAT KIND OF ITEM ─────────────────────────────────────────────────────────────────────────────────────────────────
const ZERO_PROOF = /zero-?proof|non-?alcohol|alcohol-?free|\bcider\b|sparkling (juice|water)|mocktail/i;
const ALCOHOL_WORDS = /\b(wine|champagne|prosecco|cava|beer|ale|lager|liquor|spirits?|vodka|whisk(e)?y|bourbon|rum|tequila|gin|cocktails?|seltzers?|bar)\b/i;
const ALCOHOL_WHERE = /wine shop|liquor store|beer distributor|beverage \/ liquor/i;
const SUPPLY_CATEGORIES = new Set(['logistics', 'cleanup', 'decor', 'rental']);

/**
 * 'alcohol' | 'supplies' | 'grocery' for a shopping line. One reader. A playbook purchase carries `category`; the plan's list
 * line the shell opens carries `cat`, `group` ('Drinks' | 'Food' | 'Supplies') and `supply`.
 */
export function retailKindOf(it) {
  const line = it || {};
  const text = String(line.item || line.short || line.name || '');
  if (ZERO_PROOF.test(text)) return 'grocery';
  const where = Array.isArray(line.where) ? line.where : [];
  const whereSaysAlcohol = where.some((w) => ALCOHOL_WHERE.test(String(w)) || retailerIdFor(w) === 'total-wine');
  const cat = String(line.category || line.cat || '').toLowerCase();
  if (whereSaysAlcohol && (cat === 'beverage' || !cat)) return 'alcohol';
  if (cat === 'beverage' && ALCOHOL_WORDS.test(text)) return 'alcohol';
  if (SUPPLY_CATEGORIES.has(cat) || line.supply === true || line.group === 'Supplies') return 'supplies';
  return 'grocery';
}

/** The search URL for one retailer. The area is added only where the retailer marks it supported (none do today). */
export function retailerUrl(r, term, area) {
  const q = String(term == null ? '' : term).trim();
  const url = r.search(q);
  if (r.area && area) return url + r.area(String(area));
  return url;
}
export const retailerSearchUrl = (id, term, area) => {
  const r = retailerById(id);
  return r ? retailerUrl(r, term, area) : null;
};

/**
 * The host's area, from data the event already has (venueFor(event): zip, city, state). Never invented:
 * a ZIP, else "City, ST", else '' (no area, so no near-me link).
 */
export function areaOf(venue) {
  const v = venue || {};
  if (v.zip) return String(v.zip);
  if (v.city && v.state) return v.city + ', ' + v.state;
  return '';
}

/** Google Maps search (documented Maps URL form): the retailer's stores near an area. Only for physical retailers and a known area. */
export function mapsNearUrl(r, area) {
  const a = String(area || '').trim();
  if (!r || !r.physical || !a) return null;
  return 'https://www.google.com/maps/search/?api=1&query=' + enc(r.label + ' near ' + a);
}

/**
 * The "Check a price" links for a shopping line: [{ id, label, url }].
 *  1. retailers the line's own `where` names (authored order), when they serve this kind of item;
 *  2. the store the host picked as "my store" (a Harris Teeter), when it serves this kind;
 *  3. the KIND_DEFAULTS for the line's kind.
 * Instacart is its own row in the shell, so it is not in this list. Never empty (every kind has defaults).
 * @param {object} it      a shopping line ({ item, short, category | cat, group, supply, where })
 * @param {{ term?:string, myStore?:string, area?:string }} [o]  myStore is the picked store's name
 */
export function retailLinks(it, o = {}) {
  const kind = retailKindOf(it);
  const ids = [];
  const add = (id) => { const r = id && retailerById(id); if (r && r.id !== 'instacart' && r.id !== 'amazon-fresh' && r.kinds.includes(kind) && !ids.includes(r.id)) ids.push(r.id); };
  (Array.isArray(it && it.where) ? it.where : []).forEach((w) => add(retailerIdFor(w)));
  add(retailerIdFor(o.myStore));
  KIND_DEFAULTS[kind].forEach(add);
  const term = o.term || (it && (it.short || it.item)) || '';
  return ids.map((id) => { const r = retailerById(id); return { id, label: r.label, url: retailerUrl(r, term, o.area), physical: r.physical }; });
}
