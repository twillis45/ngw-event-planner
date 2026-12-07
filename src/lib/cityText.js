import US_CITIES from './usCities';
import { zip5, placeZip } from './placeZip';

// CITY-LEAK-1 — shared gate for "is this a city name, or a whole venue/address
// string?" Guards every seam where a remembered city crosses events (the
// Where & when localStorage seed, the ngw-host-city writeback) and where a
// polluted venueCity would otherwise build a garbage geocode query
// ("VFW Post 3150 — Alexandria, VA, MD, US" → geocode null → WeatherAlert
// silently never renders). Deliberately permissive: it only rejects strings
// that clearly cannot be a bare city — digits (street numbers, "Post 3150"),
// em/en dashes (venue — city compounds), or implausible length. "St. Louis",
// "Winston-Salem", and "Washington, DC" all pass.
export function isPlausibleCityText(v) {
  const s = String(v || '').trim();
  if (!s) return false;
  if (s.length > 48) return false;      // longer than any real city + ", ST"
  if (/\d/.test(s)) return false;       // digits → address/venue-shaped
  if (/[—–]/.test(s)) return false;     // em/en dash → "Venue — City, ST" compounds
  return true;
}

// ─── parseVenueLocation — the STRICTER gate for the venue-check flow ─────────
// isPlausibleCityText above is deliberately permissive (used broadly for
// memory/localStorage seams where a bare city is fine). A bare city is NOT
// enough where the app commits to a location for weather/maps geocoding —
// "Springfield", "Arlington", "Manchester", and dozens of other US city names
// exist in multiple states, and OpenWeather's geocode (limit=1, see
// lib/weather.js geocodeVenue) will silently resolve to the wrong one with no
// error. Require "City, ST" (or the full state name) or a 5-digit ZIP; reject
// a bare city outright rather than guess.
const US_STATE_ABBR = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
  'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM',
  'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA',
  'WV', 'WI', 'WY',
]);
/** A US state's two-letter code, as written ("MD"). */
export const isUsStateAbbr = (s) => US_STATE_ABBR.has(String(s || ''));
export const US_STATE_NAME_TO_ABBR = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO',
  connecticut: 'CT', delaware: 'DE', 'district of columbia': 'DC', florida: 'FL', georgia: 'GA',
  hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY',
  louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN',
  mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH',
  'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND',
  ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI',
  'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT',
  virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY',
};

// ─── stateThenZip — "<STATE> <ZIP>", THE ONE READER (owner 12/3, 12/4/2026) ──
// "Every place input saves its ZIP", and the rule that finds the ZIP after a
// state in a typed line is written here once. lib/typedPlaceEdit (a place or an
// address line typed with no lookup pick) and lib/smartParseEvent (plan from a
// sentence) both call it; neither keeps a copy. The five digits themselves are
// read by lib/placeZip, the one ZIP reader.
//
//   - The state is a two-letter code or a full name ("MD 21401", "Maryland
//     21401", "west virginia 26241"), with an optional dot and comma before
//     the ZIP. ZIP+4 is read as its five.
//   - Full names count in any case: no state name is an ordinary word.
//   - A two-letter code counts only in capitals, unless `state` pins it. Many
//     codes are words ("in", "me", "or", "oh", "hi", "ok"): "Hall in 46201" is
//     not Indiana. Plan from a sentence has already read the state when it asks,
//     so it pins it, and "springfield, va 22150" still keeps its ZIP there.
//   - `anywhere`: the pair may sit mid-sentence ("…, MD 21401 on July 4"). By
//     default it must end the line, as a typed address does.
// Returns { zip, state, index } (index: where the state starts) or null.
const STATE_NAMES_LONGEST_FIRST = Object.keys(US_STATE_NAME_TO_ABBR).sort((a, b) => b.length - a.length);
export function stateThenZip(text, { state = '', anywhere = false } = {}) {
  const t = String(text == null ? '' : text);
  const pinned = isUsStateAbbr(state) ? state : '';
  const names = STATE_NAMES_LONGEST_FIRST.filter((n) => !pinned || US_STATE_NAME_TO_ABBR[n] === pinned)
    .map((n) => n.replace(/\s+/g, '\\s+'));
  const re = new RegExp('\\b(' + [...names, '[a-z]{2}'].join('|') + ')\\.?\\s*,?\\s*\\d{5}(?:-\\d{4})?'
    + (anywhere ? '(?![\\d-])' : '\\s*$'), 'gi');
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const said = m[1];
    const abbr = said.length === 2 ? said.toUpperCase() : US_STATE_NAME_TO_ABBR[said.toLowerCase().replace(/\s+/g, ' ')];
    // "Md" after a comma is how a host types Maryland ("Greenbelt, Md 20770");
    // only capitals-then-lowercase counts, so "Hall, in 46201" is still no state.
    // The codes that are also English words stay capitals-only.
    const spelled = isUsStateAbbr(said)
      || (/^[A-Z][a-z]$/.test(said) && !/^(?:in|me|or|oh|hi|ok|id)$/i.test(said) && /,\s*$/.test(t.slice(0, m.index)));
    const ok = said.length === 2 ? (pinned ? abbr === pinned : spelled) : !!abbr;
    if (!ok) continue;
    const zip = placeZip({ typed: t.slice(0, m.index + m[0].length) });
    if (zip) return { zip, state: abbr, index: m.index };
  }
  return null;
}

// parseVenueLocation(input) → { zip } | { city, state } | null (invalid — reject).
export function parseVenueLocation(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const zip = zip5(s);
  if (zip) return { zip };
  if (/\d/.test(s)) return null;          // digits outside a bare ZIP → address-shaped, not "City, ST"
  if (/[—–]/.test(s)) return null;
  if (s.length > 60) return null;
  const m = s.match(/^([^,]+),\s*(.+)$/); // "City, ST" or "City, State Name"
  if (!m) return null;
  const city = m[1].trim();
  const stateRaw = m[2].trim();
  if (!isPlausibleCityText(city)) return null;
  // A STATE PARK IS NOT A TOWN (audit 2 lane A P1-4): "Sandy Point State Park,
  // MD" became the town, and the hero asked "Pick the place in Sandy Point State
  // Park." on every save. "College Park" and "Highland Park" are towns.
  if (/\b(?:state|national|county|regional|memorial)\s+(?:park|forest|beach|seashore)\b/i.test(city)) return null;
  const abbr = stateRaw.toUpperCase();
  if (US_STATE_ABBR.has(abbr)) return { city, state: abbr };
  const byName = US_STATE_NAME_TO_ABBR[stateRaw.toLowerCase()];
  if (byName) return { city, state: byName };
  return null;
}

// ─── splitTrailingPlace — "Name — City, ST" / "Name, City, ST" (11/16/2026) ──
// Vendor and venue names arrive carrying their town: "VFW Post 3150 —
// Alexandria, VA", "Capital Rotisserie Catering — Silver Spring, MD". The owner's
// live demo (11/15/2026) read "National average · add your state" under a venue
// whose state was in its own name, and "Still waiting: …, Arlington, VA, …" lists.
// Only the TRAILING "City, ST" is tried, through parseVenueLocation's strict gate
// (a real state is required), and only when a name remains in front of it.
// → { name, city, state } | null
export function splitTrailingPlace(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const dash = s.match(/^(.*\S)\s+[—–-]\s+([^—–]+)$/);
  if (dash) {
    const place = parseVenueLocation(dash[2]);
    if (place && place.state) return { name: dash[1].trim(), city: place.city, state: place.state };
  }
  const parts = s.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const place = parseVenueLocation(parts.slice(-2).join(', '));
    if (place && place.state) return { name: parts.slice(0, -2).join(', '), city: place.city, state: place.state };
  }
  return null;
}

// ─── resolveSpokenCity — the TOWN SHE NAMED, WITHOUT A STATE (2026-09-18) ────
//
// THIS DOES NOT LOOSEN parseVenueLocation. That gate is untouched and still
// refuses a bare city outright, because it answers "may the app COMMIT this
// string as a located venue?" — and for that question a guessed state is worse
// than asking (see its comment above; the manual "Which town?" field, the
// creation seam and setVenue all still route through it).
//
// This answers a DIFFERENT and weaker question: "did the host name a town at
// all?" Measured 2026-09-18 on the seed corpus: three of seven real sentences
// lost the town entirely — "Reunion in Asheville Aug 3 to Aug 7 2027",
// "Bachelorette weekend trip to Nashville", "Cookout in 20770 for 30" — and the
// town is what gates weather, the shopping list, lodging search and maps. The
// parser was throwing away a fact the host stated plainly.
//
// TWO PROPERTIES, both deliberate:
//
//   1. A NON-PLACE WORD CAN NEVER BECOME A CITY. Membership in the curated
//      lib/usCities.js list — the ~240 largest metros, all 50 state capitals
//      and the popular event/wedding destinations, already statically bundled
//      for the city autocomplete — is the whole admission test. It is a
//      WHITELIST, not a regex: "Memory", "Grand Ballroom", "Aisha's", "June"
//      and "Vida" are not on it and can never resolve. (Vida is a REAL US place
//      — Vida, OR — and is still refused, which is the point: the 29,738-entry
//      usCitiesFull list would admit person-shaped names like Vida, Linda and
//      May, so it is deliberately NOT the list used here. It is also
//      dynamic-import-only, so a sync parser could not read it anyway.)
//
//   2. THE STATE IS NEVER GUESSED — `state` is always null here, even when the
//      name appears exactly once in the list. PROOF that "unique in the list"
//      would be a lie: "Arlington" appears once, as Arlington, TX, because
//      Arlington, VA (pop. ~238k, and the likelier one for this app's
//      Washington-area hosts) is not in the curated set. Publishing TX there
//      would fabricate a fact the host never typed, which is exactly what
//      parseVenueLocation exists to prevent. Ambiguous names resolve too
//      ("Springfield", "Charleston") — carrying the host's own word forward is
//      not the same as resolving it, and the state stays hers to supply.
//
// Returns { city, state: null } or null. `city` is the LIST's spelling of the
// name ("St. Louis", "Winston-Salem"), never a new string. THE ONE EXCEPTION to
// state: null is a nickname hit — see CITY_NICKNAMES below, which explains why a
// nickname's state is part of what the word means rather than something guessed.
const MAJOR_CITY_BY_NAME = (() => {
  const idx = new Map();
  for (const entry of US_CITIES) {
    const i = String(entry).lastIndexOf(',');
    if (i < 0) continue;
    const name = String(entry).slice(0, i).trim();
    const key = name.toLowerCase();
    if (!key) continue;
    if (!idx.has(key)) idx.set(key, name);
  }
  return idx;
})();

// ─── CITY_NICKNAMES — a DATA RULING, not a convenience (2026-09-27) ──────────
//
// Measured before writing this: "vegas", "philly", "NYC", "DC" and "NOLA" all
// resolved to NOTHING, through resolveSpokenCity and through the whole parser.
// The host named her town in the form she actually types it and the app heard
// no town at all, which is the same loss resolveSpokenCity was written for one
// layer up.
//
// A NICKNAME TABLE IS A RULING ABOUT PLACES, so the table is short and every
// row has to earn its place against the rule below. A wrong row here does not
// degrade gracefully: it publishes a city AND a state the host never typed,
// which is precisely what parseVenueLocation exists to refuse.
//
// INCLUSION RULE — a nickname is admitted only if ALL FOUR hold:
//
//   1. It names exactly ONE US city nationally, in ordinary WRITTEN American
//      use. Not a sobriquet ("Bean Town", "The Big Easy", "Chi-town",
//      "Nashvegas") — those are spoken affection, not what a host types into a
//      planner field, and their spelling has no settled form to match.
//   2. It is NOT two letters. In this parser's sentences a bare two-letter
//      token sits in the STATE slot ("in greenbelt md"), and US_STATE_ABBR
//      above already claims DC, LA, MD and 48 more. Admitting one would let a
//      state be read as a city. This is why DC and LA and SF are absent —
//      deliberately, not by oversight.
//   3. It is NOT a three-letter airport code (ATL, LAX, ORD). Admitting one
//      invites the whole set, several of which are ambiguous or are English
//      words, and the set has no natural edge to stop at.
//   4. Its referent appears VERBATIM in the curated usCities list, so an alias
//      can never publish a place the rest of the app does not already know.
//
// REJECTED under the rule, recorded so the next person does not re-litigate:
// DC, LA, SF, KC (rule 2 — and KC is ambiguous twice over: the list holds both
// Kansas City, KS and Kansas City, MO); ATL/LAX/ORD (rule 3); Chi-town,
// Nashvegas, Bean Town, The Big Easy, Motor City (rule 1); Frisco (rule 1 —
// Frisco, TX is a real city of ~240k in the curated list itself, so "Frisco"
// has two plausible referents and is left unheard rather than guessed).
//
// THE STATE HERE IS NOT A GUESS, which is the one way this differs from
// resolveSpokenCity's state: null rule. That rule refuses to infer a state
// from a bare city name because "Arlington" genuinely names several places.
// A nickname admitted under rule 1 names ONE place; its state is part of what
// the word means, not something derived from a list's contents. If a candidate
// ever needs the state guessed, it has already failed rule 1 and does not go in.
const CITY_NICKNAMES = new Map([
  ['vegas', { city: 'Las Vegas', state: 'NV' }],
  ['philly', { city: 'Philadelphia', state: 'PA' }],
  ['nyc', { city: 'New York', state: 'NY' }],
  ['nola', { city: 'New Orleans', state: 'LA' }],
]);

// THE TABLE ITSELF is exported, not just a lookup over it, so its gate can hold
// the REAL rows to the rule above rather than a copy of them pasted into a test.
// A row added here is checked by that gate the moment it appears.
export function cityNicknameEntries() {
  return [...CITY_NICKNAMES.entries()].map(([nick, r]) => [nick, r.city, r.state]);
}

// Returns { city, state } or null.
export function resolveCityNickname(v) {
  const key = String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const hit = CITY_NICKNAMES.get(key);
  return hit ? { city: hit.city, state: hit.state } : null;
}

export function resolveSpokenCity(v) {
  const s = String(v || '').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  if (s.includes(',')) return null;        // "City, ST" is parseVenueLocation's job, not this one
  if (!isPlausibleCityText(s)) return null; // digits / dashes / absurd length, same shared gate
  // A nickname is tried FIRST and is the only way a state is ever returned from
  // here — see CITY_NICKNAMES above for why that is not a guess.
  const nick = resolveCityNickname(s);
  if (nick) return nick;
  const name = MAJOR_CITY_BY_NAME.get(s.toLowerCase());
  if (!name) return null;
  return { city: name, state: null };
}


// ─── proposeTownFromHeard — "Anaheim" → "Anaheim, CA?" (owner, 11/16/2026) ───
// A town typed with no state is kept as heard (cityHeard), never committed: a
// guessed state is worse than asking. 15 of 50 hosts in the Anaheim run lost the
// venue search, the weather and the stay town over it. So the app PROPOSES the
// state for one tap — and only when its own curated list holds exactly ONE
// "City, ST" by that name. Two or more (Springfield, Columbus, Kansas City) and
// it proposes nothing. Returns { city, state, label } or null.
export function proposeTownFromHeard(heard) {
  const h = String(heard || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!h || /,|\d/.test(h)) return null;
  const hits = [];
  for (const entry of US_CITIES) {
    const i = String(entry).lastIndexOf(',');
    if (i < 0) continue;
    if (String(entry).slice(0, i).trim().toLowerCase() === h) hits.push(entry);
  }
  const uniq = [...new Set(hits)];
  if (uniq.length !== 1) return null;
  const [city, state] = uniq[0].split(',').map((x) => x.trim());
  return { city, state, label: `${city}, ${state}` };
}
