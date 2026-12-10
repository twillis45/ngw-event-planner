// ─── storeLinks — what a store chip can honestly open ────────────────────────
// Ported from the old shell's "Where to shop" (App.js storeSearchUrl + mapsUrl),
// cut down to the two things that need no key and no data we do not hold:
//   1. a Maps search for the store near the area the host ALREADY entered
//      (the plan's ZIP or town), opened in the phone's own maps app or a new tab;
//   2. the retailer's own search for the item, where the retailer is known.
// Not here, on purpose: store hours, distances, a places lookup, or any claim that
// a store was chosen. Instacart cannot take a store, so it is never offered as one.
// With no area there is no Maps link. We never guess a place.

const MAPS = 'https://www.google.com/maps/search/?api=1&query=';

// A curated store that already names its own town: "Captain White's Seafood (Oxon Hill, MD)".
const NAMES_ITS_TOWN = /\([^)]*,\s*[A-Z]{2}\)\s*$/;

/**
 * A Maps search for `store` near `area`, or null when either is missing. A store
 * that already names its own town is searched by that name alone: "near" the
 * host's town would pull it toward the wrong place.
 */
export function storeMapsUrl(store, area) {
  const s = String(store == null ? '' : store).trim();
  const a = String(area == null ? '' : area).trim();
  if (!s || !a) return null;
  return MAPS + encodeURIComponent(NAMES_ITS_TOWN.test(s) ? s : `${s} near ${a}`);
}

// Known retailers, in the old shell's order. Each builds the retailer's own search.
const RETAILERS = [
  [/costco/i, 'Costco', (q) => `https://www.costco.com/CatalogSearch?keyword=${q}`],
  [/home ?depot/i, 'Home Depot', (q) => `https://www.homedepot.com/s/${q}`],
  [/lowe/i, "Lowe's", (q) => `https://www.lowes.com/search?searchTerm=${q}`],
  [/amazon/i, 'Amazon', (q) => `https://www.amazon.com/s?k=${q}`],
  [/walmart/i, 'Walmart', (q) => `https://www.walmart.com/search?q=${q}`],
  [/target/i, 'Target', (q) => `https://www.target.com/s?searchTerm=${q}`],
];

/** { name, url } for a known retailer's own search for `term`, else null. */
export function retailerSite(store, term) {
  const s = String(store == null ? '' : store);
  const hit = RETAILERS.find(([re]) => re.test(s));
  if (!hit) return null;
  const q = encodeURIComponent(String(term == null ? '' : term).trim() || hit[1]);
  return { name: hit[1], url: hit[2](q) };
}

/** What a store chip offers: { maps, site }, or null when it offers neither. */
export function storeLinks(store, { area, term } = {}) {
  const maps = storeMapsUrl(store, area);
  const site = retailerSite(store, term);
  return maps || site ? { maps, site } : null;
}
