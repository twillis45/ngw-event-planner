// ─── REAL SHELF PRICES, WHEN THERE ARE ANY ───────────────────────────────────
//
// Layer 2 of three. Talks to the FastAPI proxy, which holds the Kroger client
// id/secret and exchanges them for a short-lived token; no key ever reaches the
// browser. Mirrors `foodPrices.js`, deliberately — the same shape of honest
// degradation, so a surface can treat both the same way.
//
// COVERAGE IS A BANNER FAMILY, NOT ONE CHAIN. Kroger's product API serves every
// banner through one endpoint, with `locationId` choosing the store: Kroger,
// Fred Meyer, Ralphs, Harris Teeter, Fry's, QFC, King Soopers, Smith's, Dillons,
// Baker's, City Market, Food 4 Less, Foods Co, Gerbes, Jay C, Mariano's, Metro
// Market, Pay Less, Pick 'n Save and Ruler. (Corrected 2026-09-23 — the first
// list here stopped at ten and said "and the rest", which undersold the reach of
// the one thing this layer has going for it.) That is wide, and it is still not
// everywhere — which is why this is a layer over the regional band rather than a
// replacement for it.
//
// A PRICE NEEDS A STORE. Kroger returns prices only when a locationId is sent
// ("Required to return additional response data like price…" — their own API
// reference), so `nearbyStores` comes first and its result is the thing that
// makes `storePrices` able to answer at all. Without a chosen store this module
// returns `{ configured, results: [] }` and the plan keeps its regional band.
//
// EVERY FAILURE IS THE SAME FAILURE, from the caller's side: no results. Not
// configured, no store picked, auth failed, network down, nothing matched — all
// of it lands as an empty list, and the price layer above falls through to the
// regional band. The distinctions are kept in `reason` for a surface that wants
// to explain itself, never for one that wants to guess.
import { storeSearchTerm } from './knowledge/storeUnitMap';

const BASE = process.env.REACT_APP_API_BASE_URL;

/**
 * ── WHOSE STORES THESE ARE, IN THE HOST'S OWN WORDS ──────────────────────
 *
 * Named once, here, because a host has to be able to judge the answer. "No
 * store near you" means nothing until you know which stores were looked for —
 * and this is ONE chain family, not every grocer.
 *
 * COVERAGE IS REGIONAL AND IT IS NOT SUBTLE. Probed live 2026-09-23:
 * Baltimore City, Rockville, McLean and Richmond each return three stores;
 * Bel Air, Towson, Hagerstown and Wilmington return zero. The host running
 * this repo is in a dead zone. So the UI says so BEFORE a host types a ZIP,
 * rather than letting them do the work and read an empty result as a fault.
 *
 * Exported so the shell never retypes it — the same single-owner rule the
 * brand name and the layer order already live under.
 */
/*
 * SAY THAT KROGER IS THE PARENT, NOT A SIBLING (host, 2026-09-24).
 *
 * This read "Kroger and its sister stores", which puts Kroger alongside the
 * others and leaves a host to conclude we only check one chain. The host asked
 * for copy "indicating that Kroger is not the only grocery store" — and the
 * useful fact is the opposite of a limitation: Harris Teeter IS Kroger. A
 * Mid-Atlantic host who reads "Kroger" and knows there is no Kroger within
 * fifty miles will not tap a button that is, in fact, about to price their
 * Harris Teeter.
 *
 * VERIFIED, NOT RECALLED. The Kroger Co. describes itself as operating under
 * "two dozen local banner names including Kroger, City Market, Dillons, Food
 * 4 Less, Fred Meyer, Fry's, Harris Teeter, Jay C, King Soopers, QFC, Ralphs
 * and Smith's" (ir.kroger.com investor releases; thekrogerco.com/about/history).
 * Harris Teeter was acquired in 2014; the 1999 Fred Meyer merger brought
 * Smith's, Ralphs, Food 4 Less and QFC. Corporate ownership is a claim about a
 * real company, so it is sourced rather than remembered.
 *
 * It remains ONE family, which is the honest limit and is still said out loud.
 */
export const STORE_FAMILY = 'the Kroger family — Harris Teeter, Fred Meyer, Ralphs, QFC, King Soopers, Fry\'s, Smith\'s and two dozen banners in all';
/** Adjective form, for "No ___ near that ZIP". */
export const STORE_FAMILY_SHORT = 'Kroger-owned store';
/** The teaching line: names the parent AND the banners a host would recognize. */
export const STORE_FAMILY_TEACH = 'Kroger\'s two dozen banners — Harris Teeter, Ralphs, QFC, Fred Meyer and more';

// THE STORE CHECK'S WORDS (owner 12/29/2026: a host must learn it puts store prices on her items and helps find the product).
// The key on the list and in an opened item, and what the item says once a store is picked. No aisle or stock is promised.
export const STORE_CHECK_TITLE = 'See prices at a store near you';
export const STORE_CHECK_LINE = 'Kroger, Harris Teeter and more. We show the product and price we find for each item.';
export const STORE_UNREACHABLE = 'Could not reach the store service just now. The estimate stands.';
export const storeFirstMatch = (store) => `First match at ${store}. Check it is the one you want.`;
/** `ownPrice`: she typed or paid a price, so the list no longer uses the estimate. */
export const storeNoMatch = (store, ownPrice) => `No price found at ${store} for this item.` + (ownPrice ? '' : ' Your list uses the estimate.');

export function isStorePricesConfigured() {
  return Boolean(BASE);
}

const EMPTY = Object.freeze({ configured: false, results: [], reason: 'no-backend' });

/**
 * A ZIP, or a "City, ST" — the shape the app's city list (lib/usCitiesFull, via
 * CityField) emits. Anything else is null: a bare "Springfield" is not guessed.
 */
export function parsePlace(input) {
  const s = String(input || '').trim();
  if (/^\d{5}$/.test(s)) return { zip: s };
  const m = /^(.+?),\s*([A-Za-z]{2})$/.exec(s);
  return m ? { city: m[1].trim(), state: m[2].toUpperCase() } : null;
}

/**
 * Stores near a ZIP or a town. The host picks one; its `locationId` is what
 * makes a price possible.
 *
 * A TOWN (owner, 11/18/2026: "Zip input should also take city state"). Kroger
 * finds stores by ZIP or by a point, so a "City, ST" is placed first, through
 * the geocoder the weather already uses, WITH ITS STATE ENFORCED: probed live,
 * "Abbeville,LA,US" alone came back as Abbeville, Alabama. A town the geocoder
 * cannot place in its own state is 'no-place', never a neighbor's stores.
 */
export async function nearbyStores(place) {
  if (!BASE) return { configured: false, stores: [], reason: 'no-backend' };
  const p = parsePlace(place);
  if (!p) return { configured: true, stores: [], reason: 'no-zip' };
  let near;
  if (p.zip) {
    near = `zip=${encodeURIComponent(p.zip)}`;
  } else {
    try {
      const g = await fetch(`${BASE}/api/weather/geocode?q=${encodeURIComponent(`${p.city}, ${p.state}, US`)}&state=${p.state}`);
      const d = g.ok ? await g.json() : null;
      const pt = d && d.result;
      if (!pt || !Number.isFinite(Number(pt.lat)) || !Number.isFinite(Number(pt.lon))) {
        return { configured: true, stores: [], reason: 'no-place' };
      }
      near = `lat=${Number(pt.lat)}&lon=${Number(pt.lon)}`;
    } catch (_e) {
      return { configured: true, stores: [], reason: 'unavailable' };
    }
  }
  try {
    const res = await fetch(`${BASE}/api/shopping/kroger/locations?${near}`);
    if (!res.ok) return { configured: true, stores: [], reason: 'unavailable' };
    const d = await res.json();
    if (d && d.configured === false) return { configured: false, stores: [], reason: 'no-keys' };
    // `locations`, NOT `results` — the two endpoints on this router disagree,
    // and search-list's key is `results`. Written wrong here first, caught by
    // reading the router rather than assuming symmetry; the test below pins both
    // names against the Python so the next reader does not have to.
    const stores = (Array.isArray(d && d.locations) ? d.locations : [])
      .map((s) => ({
        locationId: String(s.locationId || '').trim(),
        name: String(s.name || '').trim(),
        address: String(s.address || '').trim(),
      }))
      .filter((s) => s.locationId && s.name);
    return { configured: true, stores, reason: stores.length ? null : 'none-nearby' };
  } catch (_e) {
    return { configured: true, stores: [], reason: 'unavailable' };
  }
}

/**
 * Shelf prices for a shopping list at one store.
 *
 * `items` is the plan's own list — `{ name }` is all this needs to PRICE. The
 * response is handed straight to `storePriceIndex` in priceLayers, which drops
 * anything that matched without a price.
 *
 * ── AND `assetId` + THE PER-LINE `id`, WHICH ARE ABOUT KEEPING IT ───────────
 *
 * The server records an observation per real shelf price, so the corpus can be
 * re-verified from prices hosts are already fetching rather than from a
 * scheduled scrape (backend/app/routers/kroger.py, `_price_observations`). It
 * refuses to record one unless the line names the row it belongs to, because
 * matching a free-text product name back to `p_ice` would be a guess — the same
 * guess `geoItemMap` refuses to make for regional factors.
 *
 * So these two are the whole of what makes a price attributable. They are
 * OPTIONAL: without them this prices the list exactly as before and records
 * nothing. Nothing about the host travels — no event id, no ZIP, no identity.
 */
export async function storePrices(items, locationId, assetId) {
  if (!BASE) return EMPTY;
  const loc = String(locationId || '').trim();
  // No store means Kroger sends no price. Asking anyway would spend a request to
  // learn nothing, and a match without a price is not a price.
  if (!loc) return { configured: true, results: [], reason: 'no-store' };
  // ── NAME IS THE KEY; TERM IS THE QUERY ──────────────────────────────────
  // `name` comes back verbatim and is what priceLayers indexes prices by, so it
  // must stay the plan's own item text. `term` is what Kroger actually
  // searches. Measured 2026-09-23 against a live store: sending the display
  // text as the query matched nothing for 37 of 44 curated grocery lines, and
  // matched the WRONG PRODUCT for two more — "Ribs (racks)" came back as Rib
  // Rack® BBQ Sauce. The term is curated per line in knowledge/storeUnitMap.
  const line = (Array.isArray(items) ? items : [])
    .map((i) => ({ i, name: String((i && (i.name || i.item)) || '').trim() }))
    .filter((x) => x.name)
    .map(({ i, name }) => {
      // The shell sends `{ name: it.item, id }`; the curated map is keyed by
      // `item`, which that object lacks, so no term ever went out from the app
      // (owner, 11/18/2026: "1 of 11 items is found. Not even the turkey").
      // The name IS the plan's item text, so it is the item to look up.
      const term = storeSearchTerm(i && i.line ? i.line : { ...i, item: (i && i.item) || name });
      // The corpus row id, when the caller has one. `id` is what the food plan
      // already carries per line (`p_ice`, `p_crabs`); a line without one — an
      // added or ad-hoc row — simply goes unattributed rather than guessed at.
      const purchaseId = String((i && (i.id || (i.line && i.line.id))) || '').trim() || undefined;
      return { name, ...(term ? { term } : null), ...(purchaseId ? { purchaseId } : null) };
    });
  if (!line.length) return { configured: true, results: [], reason: 'no-items' };
  try {
    const res = await fetch(`${BASE}/api/shopping/kroger/search-list`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: line,
        locationId: loc,
        ...(String(assetId || '').trim() ? { assetId: String(assetId).trim() } : null),
      }),
    });
    if (!res.ok) return { configured: true, results: [], reason: 'unavailable' };
    const d = await res.json();
    if (d && d.configured === false) return { configured: false, results: [], reason: 'no-keys' };
    if (d && d.error) return { configured: true, results: [], reason: d.error };
    const results = Array.isArray(d && d.results) ? d.results : [];
    // Every item refused is a failed lookup, not a store with no prices.
    if (results.length && results.every((x) => x && x.failed)) return { configured: true, results: [], reason: 'unavailable' };
    return { configured: true, results, reason: null };
  } catch (_e) {
    return { configured: true, results: [], reason: 'unavailable' };
  }
}
