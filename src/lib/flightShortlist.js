// ─── THE FLIGHT SHORTLIST ─────────────────────────────────────────────────────
// The lodging pattern (lodgingIntel: paste a link, weigh, pick, the pick moves
// money into the plan) applied to flights. PURE: no I/O, no clock, no network.
//
// WHAT IS READ AND WHAT IS NOT. The app never contacts a flight site. A paste is
// parsed OFFLINE and only for what the link itself states: where from, where to,
// the dates. A price, an airline, a stop count or a time is NOT in a search link
// and is never fetched or guessed; it stays null until the host types it on the
// option. (The lodging unfurl API reads Airbnb listing pages and says nothing
// about flights, so it is deliberately not used here.)
//
// ADDING A SITE: append one row to FLIGHT_SOURCES. A row says which URLs it owns
// and returns whatever that URL states, or null.
import { isLiveOption, httpsify } from './lodgingIntel';
import { guestCountFor } from './guestCountFor';
import { AIRPORTS, nearestAirports, airportByCodeOrName } from './airports';

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A real calendar day as YYYY-MM-DD, else null (2027-02-30 is not a day). */
export function realDay(s) {
  const m = ISO.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : null;
}

// One end of a trip, as the link said it. A three-letter word is an airport
// code; anything else ("Cancun") is a place name kept exactly as stated. We never
// turn a city into a code: that is a guess about which airport.
const place = (raw) => {
  const t = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  if (/^[A-Za-z]{3}$/.test(t)) {
    const code = t.toUpperCase();
    const hit = airportByCodeOrName(code);
    return { text: code, code, city: hit ? hit.city : null };
  }
  return { text: t, code: null, city: null };
};

const Q_FLIGHTS = /^flights?\s+from\s+(.+?)\s+to\s+(.+?)(?:\s+on\s+(\d{4}-\d{2}-\d{2}))?(?:\s+(?:returning|return|and returning)(?:\s+on)?\s+(\d{4}-\d{2}-\d{2}))?\s*$/i;

export const FLIGHT_SOURCES = [
  {
    id: 'google-flights',
    label: 'Google Flights',
    owns: (u) => /(^|\.)google\.[a-z.]+$/i.test(u.hostname) && /^\/travel\/flights/i.test(u.pathname),
    // Only the readable `q=` sentence. The encoded `tfs=` form is not decoded.
    read: (u) => {
      const m = Q_FLIGHTS.exec(String(u.searchParams.get('q') || '').trim());
      return m ? { from: m[1], to: m[2], depart: m[3], ret: m[4] } : null;
    },
  },
];

/**
 * What a pasted flight link states.
 * @returns {{ ok:true, platform, platformLabel, url, origin, destination, departDate, returnDate, stated:string[] }
 *          | { ok:false, reason:'empty'|'not-a-link'|'not-flights' }}
 * Unstated fields are null. A link we recognise but cannot read still returns
 * ok with every field null, so the host can keep the link and type the rest.
 */
export function parseFlightUrl(raw) {
  const text = httpsify(String(raw || '').trim());
  if (!text) return { ok: false, reason: 'empty' };
  let u;
  try { u = new URL(text); } catch { return { ok: false, reason: 'not-a-link' }; }
  if (u.protocol !== 'https:') return { ok: false, reason: 'not-a-link' };
  const src = FLIGHT_SOURCES.find((s) => s.owns(u));
  if (!src) return { ok: false, reason: 'not-flights' };
  const r = src.read(u) || {};
  const departDate = realDay(r.depart);
  let returnDate = realDay(r.ret);
  if (returnDate && departDate && returnDate < departDate) returnDate = null;   // a return before the departure is not a stated plan
  const origin = place(r.from);
  const destination = place(r.to);
  const stated = [origin && 'origin', destination && 'destination', departDate && 'departDate', returnDate && 'returnDate'].filter(Boolean);
  return { ok: true, platform: src.id, platformLabel: src.label, url: u.toString(), origin, destination, departDate, returnDate, stated };
}

const num = (v) => { const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return Number.isFinite(n) && n > 0 ? n : null; };
export const FLIGHT_STATUSES = new Set(['option', 'chosen', 'gone', 'removed']);

export function normalizeFlightOption(raw, i = 0) {
  const o = raw || {};
  const stops = Number(o.stops);
  const end = (v) => (v && typeof v === 'object' && v.text ? { text: String(v.text), code: v.code || null, city: v.city || null } : null);
  return {
    id: o.id || `flight-${i + 1}`,
    url: String(o.url || '').trim(),
    platform: o.platform || null,
    origin: end(o.origin),
    destination: end(o.destination),
    departDate: realDay(o.departDate),
    returnDate: realDay(o.returnDate),
    // Host-typed. Never read off a page.
    airline: String(o.airline || '').trim(),
    stops: o.stops !== '' && o.stops != null && Number.isInteger(stops) && stops >= 0 && stops <= 3 ? stops : null,
    pricePerPerson: num(o.pricePerPerson),
    notes: String(o.notes || '').trim(),
    status: FLIGHT_STATUSES.has(o.status) ? o.status : 'option',
  };
}

/** "BWI to Cancun" from what the link stated, or "Flight 2" when it stated nothing. */
export function flightTitle(o, i = 0) {
  const a = o.origin && o.origin.text; const b = o.destination && o.destination.text;
  return a && b ? `${a} to ${b}` : a || b ? `${a || b} flight` : `Flight ${i + 1}`;
}

/** Add a pasted link to the shortlist. Returns { ok, options, added } or { ok:false, reason }. */
export function addFlightFromUrl(event, raw) {
  const p = parseFlightUrl(raw);
  if (!p.ok) return p;
  const have = Array.isArray(event && event.flightOptions) ? event.flightOptions : [];
  if (have.some((o) => o && o.url === p.url && isLiveOption(o))) return { ok: false, reason: 'duplicate' };
  const opt = normalizeFlightOption({
    id: `flight-${Date.now().toString(36)}-${have.length + 1}`,
    url: p.url, platform: p.platform, origin: p.origin, destination: p.destination,
    departDate: p.departDate, returnDate: p.returnDate,
  }, have.length);
  return { ok: true, options: [...have, opt], added: opt, parsed: p };
}

/**
 * How many people are flying, and whose number it is. The host's own override
 * (event.flightTravelers) wins; otherwise the event's headcount, which on a plan
 * for two is simply 2. Unknown stays null: a total is never built on a guess.
 * A headcount the app substituted itself ("typical") is not used.
 */
export function flightTravelers(event) {
  const own = num(event && event.flightTravelers);
  if (own) return { count: own, source: 'typed' };
  const g = guestCountFor(event);
  return g.known && g.fromHost ? { count: g.count, source: 'plan' } : { count: null, source: null };
}

/** The shortlist, weighed. Cheapest is flagged only when at least two have a price and one is strictly lowest. */
export function flightIntel(event) {
  const raw = Array.isArray(event && event.flightOptions) ? event.flightOptions : [];
  const all = raw.map(normalizeFlightOption);
  const tr = flightTravelers(event);
  const options = all.filter(isLiveOption).map((o, i) => ({
    ...o,
    title: flightTitle(o, i),
    total: o.pricePerPerson != null && tr.count ? Math.round(o.pricePerPerson * tr.count) : null,
  }));
  const priced = options.filter((o) => o.pricePerPerson != null);
  const low = priced.length >= 2 ? Math.min(...priced.map((o) => o.pricePerPerson)) : null;
  const lows = low == null ? [] : priced.filter((o) => o.pricePerPerson === low);
  const cheapestId = lows.length === 1 ? lows[0].id : null;
  const chosen = options.find((o) => o.status === 'chosen') || null;
  return { options, travelers: tr, cheapestId, chosen, gone: all.filter((o) => o.status === 'gone') };
}

/** Mark one option the pick (the rest are not), or clear the pick with id = null. */
export function pickFlight(event, id) {
  const raw = Array.isArray(event && event.flightOptions) ? event.flightOptions : [];
  return raw.map((o) => {
    if (!o) return o;
    if (o.status === 'gone' || o.status === 'removed') return o;
    return { ...o, status: id != null && o.id === id ? 'chosen' : 'option' };
  });
}

const FLIGHT_ROW = /\b(flight|flights|airfare|airline|plane tickets?)\b/;
/**
 * What the picked flight adds to the plan's committed money: price per person x
 * travelers, only when both are known. Same rule as lodgingCommitted: when a
 * budget row already accounts for flights, THE ROW WINS (never charge twice).
 * A pick is a plan, not a ticket: this is a commitment estimate, not spend.
 */
export function flightsCommitted(event) {
  let fi; try { fi = flightIntel(event); } catch (_e) { return 0; }
  const c = fi.chosen;
  if (!c || c.total == null) return 0;
  const rows = Array.isArray(event && event.budget) ? event.budget : [];
  if (rows.some((r) => FLIGHT_ROW.test(String((r && r.category) || (r && r.label) || '').toLowerCase()))) return 0;
  return c.total;
}

// ── AIRPORTS WORTH FLYING INTO ──────────────────────────────────────────────
// From src/lib/airports.js (U.S. commercial-service airports, FAA records), never
// invented per plan. A place that is not in that table gets an honest "not in our
// list", not a guess. The radius is straight-line miles, labeled that way.
const NEAR_MILES = 80;
/**
 * The airports near one end of a trip. `end` is what the link stated
 * ({code, text}). Returns { known, anchor, airports[], note }.
 */
export function airportsNear(end) {
  if (!end) return { known: false, anchor: null, airports: [], note: 'The link did not say.' };
  const hit = (end.code && airportByCodeOrName(end.code))
    || AIRPORTS.find((a) => a.city.toLowerCase() === String(end.text || '').trim().toLowerCase())
    || null;
  if (!hit) return { known: false, anchor: null, airports: [], note: `${end.text} is not in our airport list yet.` };
  const airports = nearestAirports(hit.lat, hit.lon, 6).filter((a) => a.distanceMi <= NEAR_MILES);
  return { known: true, anchor: hit, airports, note: 'Straight-line miles from the first airport; drive time decides.' };
}

/**
 * A Google Flights search for the same trip from another airport, built only
 * from what the option already states. It is a search link, not a price: the
 * host opens it, finds a fare, and pastes that link back to add it.
 */
export function flightSearchUrl({ from, to, departDate, returnDate }) {
  const f = String(from || '').trim(); const t = String(to || '').trim();
  if (!f || !t) return null;
  const d = realDay(departDate); const r = realDay(returnDate);
  const q = `Flights from ${f} to ${t}${d ? ` on ${d}` : ''}${d && r && r >= d ? ` returning ${r}` : ''}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q).replace(/%20/g, '+')}`;
}
