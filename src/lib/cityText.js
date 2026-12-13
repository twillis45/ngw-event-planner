import US_CITIES from './usCities';
import { zip5, placeZip } from './placeZip';
import { parseAbroadLocation } from './abroadPlace';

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

const US_STATE_ABBR = new Set(Object.values(US_STATE_NAME_TO_ABBR));
/** A US state's two-letter code, as written ("MD"). */
export const isUsStateAbbr = (s) => US_STATE_ABBR.has(String(s || ''));
/** The 50 states and DC, as codes: the list pricing, weather and the "City, ST" geo string check against. */
export const US_STATES = [...US_STATE_ABBR];

// ─── readState — THE ONE STATE READER, AND ITS ONE TABLE (owner 12/7/2026) ───
// Every door that asks "is this a US state?" asks here: the typed address, the
// plan-from-a-sentence parser, the "City, ST" gate (parseVenueLocation), the
// lookup row (nominatimToSuggestion), the stored state of an event. The table
// above is the only list of the states in the app; US_STATES, isUsStateAbbr and
// the stoplist below are views of it, never copies. The five digits after a
// state are read by lib/placeZip, the one ZIP reader.
//
// WHAT COUNTS, by how it is written:
//   - a full name ("Maryland", "west virginia", "District of Columbia"), any case;
//   - an UPPERCASE code ("MD", "IN"): always, at the end of the text;
//   - a lower or Title-case code ("md", "Md", "mD"): "Md" is how a host types
//     Maryland ("Greenbelt, Md 20770"). Unless the code is also an English word;
//   - an AP form ("Penn.", "Calif.", "N.Y.", "D.C.") — see AP_FORMS below;
//   - a territory (PR, GU, VI, AS, MP, or "Puerto Rico"): read, but not a member
//     of US_STATES, which stays the 50 states and DC that pricing and weather use.
// WHERE it counts (`position`):
//   'end' (default) — the state is the last thing in the text, optionally followed
//                     by its ZIP: a typed address is read from its end, so a street
//                     or town NAME that holds a state word ("Oregon Ave",
//                     "Washington St", "Ohio Dr") is never read as the state.
//   'whole'         — the entire text is the state ("Maryland", "Md.").
//   'anywhere'      — mid-sentence, but only when a ZIP follows the state at once
//                     ("…, MD 21401 on July 4"): a state alone mid-sentence is a
//                     word, with a ZIP behind it is an address.
// `state` pins the read to a code the sentence already resolved; then every
// spelling of that code counts, even a word-like one ("springfield va 22150").
//
// Returns { code, kind: 'state'|'territory', index, end, zip, form } or null:
// index/end bound the state's own text, zip is '' when none follows.

const TERRITORY_NAME_TO_ABBR = {
  'puerto rico': 'PR', guam: 'GU', 'virgin islands': 'VI', 'u.s. virgin islands': 'VI',
  'american samoa': 'AS', 'northern mariana islands': 'MP',
};
const TERRITORY_ABBR = new Set(Object.values(TERRITORY_NAME_TO_ABBR));
// Names compared with spaces and dots removed, so "New  York" and "U.S. Virgin Islands" match.
const nameKey = (n) => n.toLowerCase().replace(/[.\s]/g, '');
const NAME_KEY = {};
for (const [n, c] of [...Object.entries(US_STATE_NAME_TO_ABBR), ...Object.entries(TERRITORY_NAME_TO_ABBR)]) NAME_KEY[nameKey(n)] = c;

// AP STYLE (the Associated Press state abbreviations hosts and addresses use),
// the forms longer than the postal code. Without its period each is an ordinary
// word ("mass", "wash", "ind", "ore", "penn"), so readState asks for evidence
// (a period, a comma before, or a ZIP after) before it believes one.
const AP_FORMS = {
  ala: 'AL', ariz: 'AZ', ark: 'AR', calif: 'CA', colo: 'CO', conn: 'CT', del: 'DE', fla: 'FL', ill: 'IL',
  ind: 'IN', kan: 'KS', kans: 'KS', mass: 'MA', mich: 'MI', minn: 'MN', miss: 'MS', mont: 'MT', neb: 'NE',
  nebr: 'NE', nev: 'NV', okla: 'OK', ore: 'OR', penn: 'PA', tenn: 'TN', tex: 'TX', wash: 'WA', wis: 'WI',
  wisc: 'WI', wyo: 'WY', wva: 'WV',
};
// DOTTED LETTERS count only for the codes AP itself writes with dots. Any other
// "X.Y." is not a state: "M.D." is a doctor, "P.A." a physician assistant,
// "O.R." an operating room, "U.S." a country.
const AP_DOTTED = new Set(['dc', 'nh', 'nj', 'nm', 'ny', 'nc', 'nd', 'ri', 'sc', 'sd', 'wva']);

// THE CODES THAT ARE ALSO WORDS. A lowercase "in", "or", "me", "oh", "hi", "ok"
// or "id" in a typed line is almost always the word ("Hall in 46201" is not
// Indiana), so these count only after a comma ("Hall, in 46201"); in capitals
// they always count. The first 23 were measured against /usr/share/dict (web2)
// on 9/26/2026 — deliberately the most permissive list, because over-listing is
// the safe direction: it only asks for more evidence. "co", "ms", "mt" are the
// title abbreviations (Co., Ms., Mt.); "as" and "vi" are the territories that
// are words. smartParseEvent reads this same set, so a code is a word in one
// place or in none.
export const STATE_CODE_IS_A_WORD = new Set(['al', 'ak', 'ar', 'as', 'ca', 'co', 'de', 'ga', 'hi', 'id', 'in',
  'la', 'ma', 'me', 'mi', 'mo', 'ms', 'mt', 'ne', 'oh', 'ok', 'or', 'pa', 'ut', 'vi', 'wa', 'wi', 'wy']);

// One written token (or the words of a full name) → { code, form } or null.
function stateForm(raw) {
  const bare = raw.replace(/\.$/, '');
  const key = nameKey(raw);
  const dotted = /[A-Za-z]\./.test(bare);
  if (NAME_KEY[key]) return { code: NAME_KEY[key], form: 'name' };
  if (AP_FORMS[key]) return dotted && key !== 'wva' ? null : { code: AP_FORMS[key], form: 'ap' };
  if (key.length !== 2) return null;
  const code = key.toUpperCase();
  if (!US_STATE_ABBR.has(code) && !TERRITORY_ABBR.has(code)) return null;
  if (dotted) return AP_DOTTED.has(key) ? { code, form: 'dotted' } : null;
  return { code, form: bare === bare.toUpperCase() ? 'upper' : 'code' };
}

// The state that ENDS `head` (trailing space and commas ignored), or null.
// `zip`: a ZIP follows it in the caller's text.
function stateAtEnd(head, { pinned, zip }) {
  const h = head.replace(/[\s,]+$/, '');
  const toks = [...h.matchAll(/[^\s,]+/g)];
  for (let n = Math.min(4, toks.length); n >= 1; n -= 1) {   // the longest name first: "West Virginia", not "Virginia"
    const first = toks[toks.length - n];
    const raw = h.slice(first.index);
    if (/,/.test(raw)) continue;                              // a name never spans a comma
    const hit = stateForm(raw);
    if (!hit || (n > 1 && hit.form !== 'name')) continue;
    if (pinned && hit.code !== pinned) continue;
    const before = h.slice(0, first.index);
    const ev = { comma: /,\s*$/.test(before), whole: !before.trim(), zip, period: /\.$/.test(raw) };
    const ok = pinned
      || hit.form === 'name' || hit.form === 'upper' || hit.form === 'dotted'
      || (hit.form === 'code' && (!STATE_CODE_IS_A_WORD.has(hit.code.toLowerCase()) || ev.comma))
      || (hit.form === 'ap' && (ev.period || ev.comma || ev.zip || ev.whole));
    if (ok) {
      return { code: hit.code, kind: TERRITORY_ABBR.has(hit.code) ? 'territory' : 'state', index: first.index, end: first.index + raw.length, form: hit.form, whole: ev.whole };
    }
  }
  return null;
}

export function readState(text, { position = 'end', state = '' } = {}) {
  const t = String(text == null ? '' : text);
  const pinned = US_STATE_ABBR.has(state) || TERRITORY_ABBR.has(state) ? state : '';
  if (position === 'anywhere') {
    const re = /(?:^|[\s,])(\d{5})(?:-\d{4})?(?![\d-])/g;
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const hit = stateAtEnd(t.slice(0, m.index), { pinned, zip: true });
      const zip = hit && placeZip({ typed: t.slice(0, m.index + m[0].length) });
      if (hit && zip) return { code: hit.code, kind: hit.kind, index: hit.index, end: hit.end, zip, form: hit.form };
    }
    return null;
  }
  const tz = position === 'end' ? /(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$/.exec(t) : null;
  const zip = tz ? placeZip({ typed: t }) : '';
  if (tz && !zip) return null;
  const hit = stateAtEnd(tz ? t.slice(0, tz.index) : t, { pinned, zip: !!zip });
  if (!hit || (position === 'whole' && !hit.whole)) return null;
  return { code: hit.code, kind: hit.kind, index: hit.index, end: hit.end, zip, form: hit.form };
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
  // The state is the reader's, over the whole "City, ST": it must be everything after the comma.
  const hit = readState(s);
  return hit && hit.index === s.length - stateRaw.length && hit.end === s.length ? { city, state: hit.code } : null;
}

// ─── parseAnyLocation — THE ONE PLACE READER (owner 12/9/2026 10:36 PM: "make sure the geo reader is systematic") ──
// Every town field, venue line and place edit reads a place through here: a US ZIP, a US "City, ST" (parseVenueLocation,
// unchanged and strict), or outside the US "City, Country" (lib/abroadPlace). A US reading always wins.
// → { zip } | { city, state } | { city, state: '', country, countryName } | null
export function parseAnyLocation(v) {
  const us = parseVenueLocation(v);
  if (us) return us;
  const a = parseAbroadLocation(v);
  return a ? { city: a.city, state: '', country: a.country, countryName: a.countryName } : null;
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
    const place = parseAnyLocation(dash[2]);
    if (place && (place.state || place.country)) return { name: dash[1].trim(), city: place.city, state: place.state, ...(place.country ? { country: place.country } : {}) };
  }
  const parts = s.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const place = parseAnyLocation(parts.slice(-2).join(', '));
    if (place && (place.state || place.country)) return { name: parts.slice(0, -2).join(', '), city: place.city, state: place.state, ...(place.country ? { country: place.country } : {}) };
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
