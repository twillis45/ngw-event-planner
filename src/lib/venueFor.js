// venueFor — the ONE reader for "where is this event, as a place a human sees."
//
// Constitution (mirrors eventWhen.js): this module imports NO playbook or engine
// code (one exception, 12/20/2026: bookedVendorIn from the leaf bookedVendor.js (workstreams re-exports it), the canonical "is the venue booked" reader, so a booked venue is not read as a public place), so the invite bundle and both shells can use it without dragging the
// planner along. Venue truth lives on the event as scattered raw fields
// (venue / venueKind / venueCity / venueState / venueAddress / venueStreet /
// venueZip) written by half a dozen seams; the 2026-07-27 audit counted ~250
// raw reads across 15 modules, three engines re-implementing the at-home
// "is the venue set?" carve-out, and phantom fields (event.address,
// event.venueNotes) that nothing writes. Every consumer that wants a name,
// a display line, a maps query, or a set/home verdict reads THIS shape;
// raw field reads outside this module are the bug class venueSourceProof exists
// to catch. (App.js is freeze-exempt until CRA deletion — its raw reads are
// grandfathered, not sanctioned.)
import { isPlausibleCityText, parseAnyLocation, readState, splitTrailingPlace } from './cityText';
import { countryCodeOf, countryName as nameOfCountry } from './abroadPlace';
import { placeZip } from './placeZip';
import { bookedVendorIn } from './bookedVendor';

const STREET_LINE = /^\d{1,6}[a-z]?\s+(?:[a-z0-9.'-]+\s+){0,4}(st|street|rd|road|ave|avenue|blvd|boulevard|ln|lane|dr|drive|way|ct|court|pl|place|pkwy|parkway|hwy|highway|cir|circle|ter|terrace|trl|trail|pike|sq|square)\b\.?/i;

// THE KINDS A HOST CAN ANSWER (owner 12/20/2026: one list, one reader). Stored
// values are only 'home' | 'venue'. Every picker — the venue page, the parts
// kit, the host-shell sheet, confirmVenue's own guard — reads this, so a kind
// added or reworded here reaches all of them.
//
// A PUBLIC PLACE (a park, a beach) is the third answer, and a TYPE, not a third
// stored kind: it is stored as a venue the host confirmed, plus `venuePublic`,
// and venueFor publishes it as `placeType` / `isPublic` — also for a place whose
// NAME says a park or a beach (`placeKinds`). `stores` names the stored kind an
// answer is written as; `sub` is the one line the picker says under the selected
// tile; a kind with no `tripLabel` is not offered on a trip.
export const VENUE_KINDS = Object.freeze([
  Object.freeze({ value: 'home', label: 'A private home', sub: 'Nothing to book', tripLabel: 'Staying with people', sheetLabel: 'It’s a private home', msg: 'Confirmed: the party is at a private home.', tripMsg: 'Confirmed: you are staying with people.', sheetMsg: 'Confirmed — the party is at a private home.' }),
  Object.freeze({ value: 'venue', label: 'A venue', sub: 'You may book it and pay a deposit', tripLabel: 'A hotel or rental', sheetLabel: 'It’s a venue', msg: 'Confirmed: the party is at a venue.', tripMsg: 'Confirmed: you are staying at a hotel or rental.', sheetMsg: 'Confirmed — the party is at a venue.' }),
  // She says it is a restaurant (owner 12/29/2026): stored as a venue with `venueType`, which outranks the name.
  Object.freeze({ value: 'restaurant', stores: 'venue', venueType: 'restaurant', label: 'A restaurant', sub: 'They cook, serve and clean up.', sheetLabel: 'A restaurant', msg: 'Confirmed: the party is at a restaurant.', sheetMsg: 'Confirmed — the party is at a restaurant.' }),
  Object.freeze({ value: 'public', stores: 'venue', placeKinds: Object.freeze(['park', 'beach']), label: 'A public place', sub: 'A park or a beach. There may be no one to book; check whether a permit is needed.', sheetLabel: 'It’s a public place', msg: 'Confirmed: the party is at a public place.', sheetMsg: 'Confirmed — the party is at a public place.' }),
]);
// The STORED kinds (venueKind on the record): every answer that is not a type of venue.
export const isVenueKind = (k) => VENUE_KINDS.some((x) => x.value === k && !x.stores);
// The place kinds (placeKindOfName) that make a place public: read off the one entry above.
const PUBLIC_PLACE_KINDS = VENUE_KINDS.find((x) => x.value === 'public').placeKinds;
// A NAME is a public place only when it ENDS in one of those words ("Griffith Park", "Venice Beach Park"): "Beach Club", "Park Place Event Center" and "Sunset Beach House" are venues.
const PUBLIC_NAME_END = new RegExp(`\\b(?:${PUBLIC_PLACE_KINDS.join('|')})\\s*$`, 'i');
// A trip is asked where it is STAYING, not whether "the party" is at a home. Read off the event's own type and country, never guessed.
// A plan that travels and stays over is a trip too ("an 80th birthday trip"); a wedding away still has its venue.
const HAS_ITS_VENUE_AWAY = /wedding|elopement|vow renewal|conference/i;
// What her sentence's kind of place writes: "at my house" is her own answer, so it is not asked back.
// Only when the place itself is her home: "the park near my house" stays a guess she can be asked about.
// Nor when her home is only what it is NEAR ("the restaurant by my place").
// A word of nearness, then her home a few words on with no "at" or "in" between: that place is beside her home, not it.
const NEAR_HOME = /\b(?:near|nearby|by|behind|beside|around|past|across|next|close|opposite|outside|facing|from|off|down|up|toward|towards|between)\b(?:\s+(?!(?:at|in)\b)[\w'’-]+){0,4}?\s+(?:(?:my|our|his|her|their|the)\s+)?(?:[\w-]+['’]s\s+)?(?:house|home|place|apartment|backyard|condo|yard)\b/i;
export const saidPlaceKindFields = (kind, venue, said = '') => ({ venueKind: kind || '', ...(kind === 'home' && !NEAR_HOME.test(said)
  && (!venue || isHomeVenueName(venue) || /^(?:my|our)\b|\b(?:house|home|place|apartment|backyard)\b/i.test(venue)) ? { venueConfirmed: true } : {}) });
// THE KIND OF PLACE SHE SAID WITHOUT NAMING IT (12/30/2026): "at a park in Denver", "at a brewery", "at the Marriott
// ballroom" were dropped. Kept in her words; the town is still read on its own.
export const SAID_KIND_OF_PLACE = /\b(?:[Ii]n|[Aa]t)\s+((?:a|an|the)\s+(?:(?:state|city|county|local|public)\s+)?(?:park|brewery|winery|banquet\s+hall|museum|vineyard|barn|farm)|the\s+[A-Z][\w'’&-]+\s+(?:ballroom|hall|room|pavilion|Ballroom|Hall|Room|Pavilion))\b(?!['’]s)/;
export const isTripEvent = (event) => !!event && (/trip/i.test(String(event.type || '')) || !!String(event.venueCountry || '').trim()
  || (event.isDestination === true && event.guestsStayOvernight === true && !(event.venuePublic === true && event.venueConfirmed) && !HAS_ITS_VENUE_AWAY.test(String(event.type || ''))));
// A HOTEL OR RESORT AS THE VENUE (12/30/2026): a many-day plan is asked once whether everyone sleeps there, before
// the stay is asked again. The question and what each answer writes, for both venue pages.
export const stayHereAsk = (event, vf) => {
  const ev = event || {};
  if (!vf || !vf.isSet || vf.placeKind !== 'hotel' || ev.stayAtVenue !== undefined) return null;
  if (!(String(ev.endDate || '') > String(ev.date || '')) || String((ev.lodging && ev.lodging.hotelName) || '').trim()) return null;
  return {
    question: `Is everyone staying at ${vf.name} too?`,
    answers: [
      { label: 'Yes, they stay there', patch: { stayAtVenue: true, guestsStayOvernight: true, lodging: { ...(ev.lodging || {}), hotelName: vf.name } }, msg: `Saved: everyone stays at ${vf.name}.` },
      { label: 'No, somewhere else', patch: { stayAtVenue: false }, msg: 'Saved: they stay somewhere else.' },
    ],
  };
};
// The answers a picker offers for this event: every kind, and on a trip only those that have a trip wording.
export const venueKindsFor = (event) => (isTripEvent(event) ? VENUE_KINDS.filter((x) => x.tripLabel) : VENUE_KINDS);
// The one question every picker asks, said from the same list: "Is this a private home, a venue, or a public place?" (two kinds on a trip)
export const venueKindQuestion = (subject, event) => {
  const w = venueKindsFor(event).map((x) => x.label.charAt(0).toLowerCase() + x.label.slice(1));
  return `Is ${subject || 'this'} ${w.slice(0, -1).join(', ')}, or ${w[w.length - 1]}?`;
};

// Home-ish venue labels: real to the host ("Backyard") but useless as a maps
// destination — the city carries the location for those.
const HOMEISH = /^(backyard|back\s?yard|home|house|my place|host'?s home|our (place|home|backyard))$/i;

// ── THE KIND OF PLACE — ONE READER (NYE-25 triage 12/16/2026, root A1) ──────
// `kind` below is the HOME CARVE-OUT only: 'home' or 'venue'. What sort of place
// a named venue is (a restaurant, a bar, a hotel, a hall, a park...) is read
// from its name, here, once, and published as `placeKind`. It used to live in
// knownFacts as a second reader, and five comparisons asked `kind` for
// 'restaurant', 'hotel' or 'outdoor', which it could never return. Order
// matters: a "courthouse" is not a hall, a "beer garden" is a bar before it is
// a garden.
const KIND_WORDS = [
  ['courthouse', /\b(courthouse|city hall|registry office|county clerk)\b/i],
  // "café" ends in a letter that \b does not count as a word letter, so it is
  // matched on its own: with a trailing \b, "La Plazuela Café" was no kind.
  // "olive garden" is named: "Garden" ends parks and botanic gardens as often as restaurants, so no suffix rule.
  ['restaurant', /\b(olive garden|yard house|restaurant|bistro|grill|kitchen|cafe|trattoria|steakhouse|tavern|brasserie|osteria|diner|eatery|cantina|taqueria|pizzeria|chophouse|supper club|ale\s?house)\b|\bcafé(?![\p{L}\p{N}_])/iu],
  ['bar', /\b(bar|pub|brewery|brewing|taproom|winery|lounge|beer garden)\b/i],
  ['hotel', /\b(hotel|resort|marriott|hilton|hyatt|westin|sheraton)\b/i],
  // Not a VFW or Legion post: whether one is a hall, a bar or a restaurant room
  // is the guess the 11/15/2026 ruling refused, so it is asked.
  ['hall', /\b(hall|ballroom|banquet|salon|salón|clubhouse|community center|civic center|parish)\b/i],
  ['park', /\b(park|pavilion)\b/i],
  ['beach', /\b(beach|coast|shore)\b/i],
  ['office', /\b(office|headquarters|workplace)\b/i],
  ['backyard', /\b(back\s?yard|yard|garden|patio|lawn)\b/i],
];
const BACKYARD_WORDS = /\b(back\s?yard|yard|garden|patio|deck|lawn|outside|outdoors?)\b/i;
// The kinds that are outdoors by what they are, for the weather and rain checks.
export const OUTDOOR_PLACE_KINDS = Object.freeze(['park', 'beach', 'backyard']);

// The words that read a venue name or notes as OUTDOOR, for rain planning
// (isLikelyOutdoor in weather.js). ONE list, one word per line with a comment
// line above and a blank line below, so a ruling on one word edits only its own
// lines. This is a different question from KIND_WORDS above (what KIND of place
// is it, for the venue plan): a winery is a 'bar' there and outdoor here, and
// both are right about their own question. Matched by matchesOutdoorWord below,
// not as a substring: "Blake House" is not a lake.
export const OUTDOOR_WORDS = Object.freeze([
  // garden: no ruling recorded
  'garden',

  // park: no ruling recorded
  'park',

  // outdoor: no ruling recorded
  'outdoor',

  // outside: no ruling recorded
  'outside',

  // patio: no ruling recorded
  'patio',

  // ruling 12/17/2026: outdoor — a terrace is open to the sky unless covered
  'terrace',

  // ruling 12/17/2026: outdoor — a rooftop is open to the sky; the venue plan may still call it a bar
  'rooftop',

  // beach: no ruling recorded
  'beach',

  // lawn: no ruling recorded
  'lawn',

  // ruling 12/17/2026: outdoor — a field is open ground with no roof
  'field',

  // ruling 12/17/2026: outdoor — a vineyard event is held among the vines, so rain matters
  'vineyard',

  // ruling 12/17/2026: outdoor — for RAIN planning a winery is outdoor even though placeKindOfName calls it a bar: the kind answers the venue plan, the outdoor flag answers rain, and both readers are right about different questions
  'winery',

  // ruling 12/17/2026: outdoor — a barn venue is set up around its doors and grounds; guests, parking and the arrival path are outside, so rain matters
  'barn',

  // ruling 12/17/2026: outdoor — a farm venue is fields and yard first; the rain plan is the question to ask
  'farm',

  // ruling 12/17/2026: outdoor — a tent is the rain cover, and also stands on open ground, so the rain plan still has to say what happens if wind or water gets in
  'tent',

  // pavilion: no ruling recorded
  'pavilion',

  // amphitheater: no ruling recorded
  'amphitheater',

  // backyard: no ruling recorded
  'backyard',

  // ruling 12/17/2026: outdoor — the grounds are the outdoor part of an estate
  'estate grounds',

  // ruling 12/17/2026: outdoor — lakeside events are open to the weather
  'lake',

  // riverside: no ruling recorded
  'riverside',

  // review w3-b6 round 4 (1/1/2027): a gazebo is open air
  'gazebo',

  // review w3-b6 round 4: a courtyard is open to the sky
  'courtyard',

  // review w3-b6 round 4: a yard is outside (see NOT_A_PLACE for "yard sign")
  'yard',

  // review w3-b6 round 4: beside a pool is outside
  'poolside',

  // review w3-b6 round 4: a pool deck is outside
  'pool deck',

  // review w3-b6 round 4: a roof deck is outside
  'roof deck',
]);

// ── HOW A WORD MATCHES (decided 12/17/2026, owner-approved) ────────────────
// A word matches at a WORD START and may end only in a plural ("s"; "es" for
// beach; "ies" for winery) or in an ending listed for that word in COMPOUND_ENDINGS,
// then it must end the word. Not an arbitrary continuation, and not a middle:
//   lake  → lake, lakes, lakeside, lakefront, lakehouse, lakeview
//           but not Blake House (starts mid-word), nor Lakewood Hotel
//   barn  → barn, barns, barnyard                    but not Barnes Hotel
//   field → field, fields                            but not Springfield Inn,
//           nor Fieldstone Hotel: "Fieldstone" is a name, not an open field
//   tent  → tent, tents                              but not tentative, content
//   park  → park, parks, parkland, parkside, parkview but not Parking Garage,
//           Parkinson Hall (a parking garage is covered; today it reads outdoor)
// An ending is listed only where the compound still means the open-air place.
// An ending list is a ruling like the words: add one per word, with its test.
// The venue and the notes are matched as separate texts, so a word cannot be
// made across the join.
const COMPOUND_ENDINGS = Object.freeze({
  park: ['land', 'side', 'view'],
  beach: ['front', 'side'],
  lake: ['side', 'front', 'house', 'view'],
  farm: ['house', 'land', 'yard'],
  barn: ['yard'],
});
// Every accepted form of a word, as plain strings: itself, its plurals, and its
// listed compounds. "winery" pluralizes as "wineries".
const formsOf = (w) => [
  w,
  w.endsWith('y') ? `${w.slice(0, -1)}ies` : w.endsWith('ch') ? `${w}es` : `${w}s`,
  ...(COMPOUND_ENDINGS[w] || []).map((e) => `${w}${e}`),
];
const OUTDOOR_WORD_RE = new RegExp(
  `\\b(?:${OUTDOOR_WORDS.flatMap(formsOf).map((f) => f.replace(/ /g, '\\s+')).join('|')})\\b`,
  'i',
);
// WORDS THAT NAME NO PLACE SHE WILL BE (review w3-b6 rounds 3 and 4), taken out before any outdoor word is read.
const NOT_A_PLACE = [
  // A hotel's NAME is not a courtyard she will be in (1/2/2027).
  /\bcourtyard( by)? marriott\b/gi,
  /\bcourtyard (hotel|inn|suites)\b/gi,
  /\byard (signs?|games?|sales?)\b/gi,
  // Fabric is measured in yards: "3 yards of tulle".
  /(\b\d+(\.\d+)?|\b(a|one|two|three|four|five|six|few)) ?yards\b|\byards of\b/gi,
  /\bsmok\w*( is| are)?( only)? (outside|outdoors)( only)?\b/gi,
  /\boutside (food|drinks?|alcohol|catering|caterers?|vendors?|cake|decor)\b/gi,
  /\bno (dogs|pets|smoking|parking|food|drinks|shoes|heels|alcohol|glass)( allowed)? (on|in) the (lawn|grass|patio|terrace|yard|courtyard|rooftop|garden)\b/gi,
  /\b(no|not|without)( an?| the| any)? (outdoors?|outside|patio|terrace|rooftop|lawn|yard|courtyard)\b/gi,
];
const placeWords = (text) => NOT_A_PLACE.reduce((t, re) => t.replace(re, ' '), String(text || ''));
export function matchesOutdoorWord(text) {
  return OUTDOOR_WORD_RE.test(placeWords(text));
}

// A ROOM (a restaurant, a hotel, a hall...) IS INDOORS UNLESS ITS NAME OR HER NOTES NAME A SPACE OUTSIDE. The same list,
// read three ways: most words count anywhere; a site word counts where a part of the name ends in it ("Town Hall Park",
// never "Park Hyatt"); and "garden", "barn" and "winery" name businesses as often as spaces ("Olive Garden").
const SITE_WORDS = ['park', 'beach', 'lake', 'riverside', 'pavilion', 'farm', 'vineyard', 'field', 'amphitheater'];
const NAME_WORDS_ONLY = ['garden', 'barn', 'winery'];
const anyOf = (words) => words.flatMap(formsOf).map((f) => f.replace(/ /g, '\\s+')).join('|');
const SPACE_RE = new RegExp(`\\b(?:${anyOf(OUTDOOR_WORDS.filter((w) => !SITE_WORDS.includes(w) && !NAME_WORDS_ONLY.includes(w)))}|beer garden)\\b`, 'i');
const SITE_ENDS_RE = new RegExp(`\\b(?:${anyOf(SITE_WORDS)}|pool|courthouse steps)\\s*$`, 'i');
// In her notes a garden or a site counts where she says something is there: "in the hotel gardens", "garden ceremony".
const NOTED_RE = /\bon the deck\b(?! of)|\b(in|at|on|by|under) (the|our|their|a) (?!olive )(\w+ )?(gardens?|park|beach|lake|pool|vineyard|field|farm|pavilion)\b(?! (room|view))|\bgarden (ceremony|wedding|reception|party|dinner|vows)\b/i;
export const namesASpaceOutside = (name) => SPACE_RE.test(placeWords(name));
export const noteSaysOutside = (notes) => { const t = placeWords(notes); return SPACE_RE.test(t) || NOTED_RE.test(t); };
// A name ending in a site word: enough to warn, never to tell a guest anything, because a town ends that way too.
export const nameEndsAtASite = (name) => String(name || '').split(',').some((part) => SITE_ENDS_RE.test(part.trim()));

// The kind a place's name or description says ("Coyote Grill" → restaurant,
// "community hall" → hall), or null when the words say none.
export function placeKindOfName(name) {
  const n = String(name || '').trim();
  if (!n) return null;
  const hit = KIND_WORDS.find(([, re]) => re.test(n));
  return hit ? hit[0] : null;
}

export function venueFor(event) {
  const ev = event || {};
  // ── A VENUE FIELD HOLDING "City, ST" IS A PLACE, NOT A VENUE NAME ────────
  // Host ruling 2026-08-03: "if venue is recognized as a city, state then the
  // actual venue name is blank and venueCity should have a value."
  //
  // Seen live this session: an event carried venue:"Santa Fe, NM" with
  // venueCity:"" — because a CTA routed to `event-venue`, which writes the NAME
  // field. Every consumer that needs a CITY (the lodging searches, weather,
  // shopping) then read nothing, while the town sat in plain sight one field
  // over. It also put two answers on one screen: the hero asked "Add the
  // location." while the readiness ledger counted the location handled.
  //
  // Reconciled HERE, at the one reader, rather than by migrating stored data:
  // every existing event is fixed on read, nothing has to be rewritten, and no
  // write seam can reintroduce the split. parseVenueLocation is the same strict
  // gate the manual "Which town?" field uses — it needs a real state, so a
  // venue genuinely named "Chicago" is untouched; only "Santa Fe, NM" converts.
  const rawName = String(ev.venue || '').trim();
  const nameIsPlace = (() => {
    if (!rawName) return null;
    // THE TOWN ALONE (navigation re-check, 12/25/2026): the venue field repeating a town on the record ("Lisbon", a town with no
    // state to parse; `cityHeard` is what creation saves for one) names no venue either; Bookings read it as the booked stay.
    // With no town field at all, a lone word stays a name: a venue may be called "Chicago". outward.py mirrors this.
    const town = [ev.venueCity, ev.city, ev.cityHeard].map((x) => String(x || '').trim()).find((x) => x.toLowerCase() === rawName.toLowerCase());
    if (town) return { city: town };
    try { return parseAnyLocation(rawName) || null; } catch { return null; }
  })();
  // ── "VENUE, CITY, ST" IS A TOWN TOO (2026-08-06, board, mobile seat) ──────
  // parseVenueLocation is strict on purpose and reads the WHOLE string, so it
  // only ever recovered a town when the venue field contained nothing BUT the
  // town. The hero field invites "Name or address", so a host who typed
  // "Casa Alegria, Santa Fe, NM" got no town recovered — and the lodging screen
  // then asked her to name the town a THIRD time, behind a placeholder that
  // already read "Santa Fe, NM" as ghost text. Driven live; it is the moment
  // the seat named as where she blames herself.
  //
  // Only the TRAILING pair is tried, and only through the same strict parser —
  // no new leniency. "Casa Alegria, Santa Fe, NM" yields Santa Fe, NM and keeps
  // "Casa Alegria" as the venue name. A venue genuinely called "Chicago, Nebraska
  // Room" still fails the parser and is left alone.
  //
  // SCOPE, measured rather than assumed — the first draft of this comment got
  // it wrong and the probe corrected it:
  //   "Casa Alegria, Santa Fe, NM"      → name "Casa Alegria",   Santa Fe NM ✓
  //   "The Lodge, Room 2, Santa Fe, NM" → name "The Lodge, Room 2", Santa Fe NM ✓
  //   "1234 Canyon Rd, Santa Fe, NM"    → name "1234 Canyon Rd",  Santa Fe NM ✓
  //     (the whole string is digit-rejected, but the TAIL is not — so a street
  //      address with a trailing town now recovers the town, which is the
  //      behaviour a host typing an address actually wants)
  //   "Casa Alegria, Santa Fe NM"       → unchanged, still asks
  //     (no comma before the state; the parser requires one and stays strict)
  //   "Casa Alegria"                    → unchanged, still asks
  //
  const tailIsPlace = (() => {
    if (nameIsPlace || !rawName) return null;
    const parts = rawName.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length < 3) return null;
    try { return parseAnyLocation(parts.slice(-2).join(', ')) || null; } catch { return null; }
  })();
  // "VENUE — CITY, ST" TOO (owner's demo, 11/15/2026): the seeded "VFW Post
  // 3150 — Alexandria, VA" separates the town with a dash, not a comma, so no
  // state was recovered and the price note asked the host to "add your state".
  // Unlike the comma form, the NAME is kept whole: vendor briefs, rain plans and
  // parking notes print it, and the town in it is what a vendor reads. Only the
  // city and state are lifted, and the display line does not repeat the town.
  const dashTail = (() => {
    if (nameIsPlace || tailIsPlace || !rawName || !/\s[—–-]\s/.test(rawName)) return null;
    try { return splitTrailingPlace(rawName); } catch { return null; }
  })();
  // The venue keeps its own name; only the trailing town is lifted out of it.
  const name = nameIsPlace ? ''
    : tailIsPlace ? rawName.split(',').map((p) => p.trim()).filter(Boolean).slice(0, -2).join(', ')
      : rawName;
  // CITY-LEAK-1 gate rides INSIDE the accessor: a polluted venueCity ("VFW
  // Post 3150 — Alexandria, VA") never escapes as a city again.
  // An explicit venueCity still wins; the parsed one only fills a gap.
  const placeFromName = nameIsPlace || tailIsPlace || dashTail;
  // THE TOWN SHE TYPED IS HER TOWN (lodging audit 2026-12-14, C1): "to Charleston" is kept as `cityHeard` (no state,
  // so never committed to venueCity), and the app then asked for the town three more times. It is read as the town
  // when nothing better is on the record: a venueCity, a city or a town in the venue name all outrank it.
  const city = [ev.venueCity, ev.city].map((x) => String(x || '').trim()).find(isPlausibleCityText)
    || (placeFromName ? String(placeFromName.city || '').trim() : '')
    || [ev.cityHeard].map((x) => String(x || '').trim()).find(isPlausibleCityText) || '';
  const state = String(ev.venueState || ev.state || '').trim()
    || (placeFromName ? String(placeFromName.state || '').trim() : '');
  // event.address is a PHANTOM (whitelisted+read, never written) — deliberately
  // not consulted here; venueAddress and the structured parts are the truth.
  const street = String(ev.venueStreet || '').trim();
  // A real address needs a street — city/state alone must not masquerade as one
  // (they'd hijack mapsQuery away from the venue name).
  // A STREET TYPED AS THE VENUE IS THE ADDRESS (owner report, 11/18/2026):
  // "271 Whitaker Rd, Pasadena MD" has no comma before the state, so the town
  // parsers above leave it whole as the NAME — and arrival then asked for the
  // street she had just typed. A house number followed by a street-type word is
  // an address; "21 Club" and "VFW Post 3150" are not.
  const nameIsStreet = !!name && STREET_LINE.test(name);
  const address = String(ev.venueAddress || '').trim()
    || (street
      ? [street, joinTown(city, state, String(ev.venueZip || '').trim())].filter(Boolean).join(', ')
      : (nameIsStreet ? name : ''));
  // The at-home carve-out, defined ONCE: a home host's location lives in
  // venueCity; a named-venue host's lives in venue. (Three engines used to
  // each carry their own copy of this rule.)
  // ── A STREET ADDRESS IS A LOCATION (host report, 2026-09-18) ─────────────
  // `address` was computed right above and then never consulted here, so an
  // event carrying venueAddress:'8100 Ryan Way' with no venue NAME read as
  // having no venue at all. Measured on a real creation: the host typed "Watch
  // the big game this Sunday at 1 pm at 8100 Ryan Way, Greenbelt MD", the
  // creation seam stored the street correctly (HostShellV2 ~6423) — and the
  // plan still asked "Where is the event? Everything depends on venue." The
  // fact was on the record and the app could not see it, which is the exact
  // split this module was built to end.
  //
  // This does NOT loosen the 2026-08-14 board ruling that a town and an address
  // answer different questions. `address` is street-gated fifteen lines up — a
  // bare city/state can never produce one — so the test "a named-venue event
  // without a name is NOT set, even with a city" still holds, and so does the
  // production-layer reading that a town alone does not unblock.
  // ── THE KIND OF PLACE IS ASKED, NEVER ASSUMED (owner ruling 12/20/2026) ──
  // The app asks for the venue OR its type for every event: a host may know the
  // town and that it is a restaurant, or that it is a private home, without
  // having picked the place. So no record kind implies one. This reverses the
  // 12/11 rule that a host_event with no venue reads as home.
  //   answered    the host said the kind (venueKind + venueConfirmed)
  //   inferred    a kind is on the record the host never confirmed — set at
  //               creation, or implied by a NAME (a named place is a venue)
  //   unanswered  nothing names the place or its kind: kind is null, isHome is
  //               false, and a typed street stays hidden from guests until she
  //               answers (outward.py mirrors this in lockstep).
  // A 'home' the old substring guess wrote for a named venue ("The Boathouse")
  // reads as a venue again. Only an unconfirmed guess on a name that guess
  // matched and a home phrase does not: a host's own confirmation, and a home
  // set at creation for an address, are never second-guessed.
  const staleHomeGuess = ev.venueKind === 'home' && !ev.venueConfirmed && !!rawName
    && OLD_HOME_GUESS.test(rawName) && !isHomeVenueName(rawName);
  const saidKind = isVenueKind(ev.venueKind) ? ev.venueKind : null;
  const kind = staleHomeGuess ? 'venue' : (saidKind || (name ? 'venue' : null));
  const kindState = !kind ? 'unanswered' : (saidKind && ev.venueConfirmed && !staleHomeGuess ? 'answered' : 'inferred');
  const isHome = kind === 'home';
  // The kind is known and the place itself is not: she said "a restaurant" and
  // has not picked one. Not a failure — the venue question's own next step.
  const namePending = !!kind && !name && !address;
  const isSet = isHome ? !!(city || name || address) : !!(name || address);
  // The kind of place, from the one vocabulary above. null until a place is
  // set, and when its name says none ("The Vault"); a "TBD" says nothing.
  // Her own answer of the kind of place stands until a different place un-confirms it, and outranks the name.
  const saidType = !isHome && ev.venueConfirmed && VENUE_KINDS.some((x) => x.venueType && x.venueType === ev.venueType) ? ev.venueType : null;
  const placeKind = saidType || (!isSet || /^(tbd|tba)$/i.test(name) ? null
    : (isHome || isHomeVenueName(name)) ? (BACKYARD_WORDS.test(name) ? 'backyard' : 'home')
      : placeKindOfName(name));
  // THE PLACE TYPE the pickers and every ask read (owner 12/20/2026): the host's own third answer, or a name that says a
  // park or a beach while she has not answered. Her answer of a venue or a home outranks the name, and so does a venue she
  // has BOOKED (a "Lakeside Pavilion" with a deposit paid is a venue; the booking answers it, as it answers the kind).
  // Her mark counts only while her answer stands (a different place saved later un-confirms it: keepsKindAnswer); a trip has no public place.
  const placeType = isHome ? 'home'
    : !isTripEvent(ev) && ((ev.venuePublic === true && !!ev.venueConfirmed)
      || (kindState !== 'answered' && PUBLIC_PLACE_KINDS.includes(placeKind) && PUBLIC_NAME_END.test(name) && !bookedVendorIn(ev, 'venue'))) ? 'public'
      : saidType || (kind ? 'venue' : null);
  const isPublic = placeType === 'public';
  // The SECOND venue question, distinct from isSet: an at-home event can be
  // "set" (name or city) yet still need a CITY for weather geocoding and maps.
  // The reveal blocker and the shell's city ask both ask THIS, not isSet —
  // they were two of the three hand-copied variants the audit flagged.
  // A ZIP answers it too (11/24/2026): a bare ZIP is stored in venueCity, which
  // the city gate above refuses (digits), so "at my house in 22150" was saved
  // and then asked "Add your city." zipOf reads the same record `zip` publishes.
  const needsCityForWeather = isHome && !city && !zipOf(ev, address);
  // ── THE PRODUCTION-LAYER VERDICT, PUBLISHED (2026-09-18) ─────────────────
  // The 2026-08-14 board ruling split the venue fact in two: the TOWN unblocks
  // travel (weather, shopping, lodging search), the ADDRESS unblocks production
  // (COI, dock, rentals, power, run-of-show, every signature and deposit). This
  // module published `isSet` for the first question and nothing for the second,
  // so callers that needed the second had to build it — and three of them did,
  // each slightly differently:
  //
  //   phaseProgress `_addressSigned`   via eventLocationStatus  (correct)
  //   LodgingCockpit  !(v.address || v.name)                    (correct, copied)
  //   surfaceRegistry  truthiness of .name alone                 (WRONG: told a
  //                    host with a street on file "No venue booked yet")
  //
  // A verdict that consumers must assemble themselves WILL fork; it forked six
  // ways for `isSet` before this. So it is published here, once.
  //
  // A NAME COUNTS. `venue_only` is settled for this purpose — a named hall IS
  // the address, and the street line merely adds precision. That is
  // phaseProgress's existing rule, kept rather than tightened, because
  // demanding a street on top of a named venue re-opens a nag this repo already
  // took a scar for.
  //
  // A BARE CITY NEVER COUNTS: `address` is street-gated above and `name` is
  // city-rejected, so neither half can be satisfied by a town.
  // A DESCRIPTION IS NOT A NAME (NYE-25 #1, 12/16/2026): "A private room at a
  // restaurant" is where she is going, kept as she said it, and a guest cannot
  // find it. It sets the place (the plan knows what kind of place it is) and
  // leaves the address open, so the next ask is which one, not a quiet "done".
  const nameIsDescription = !!name && !address && /^(?:an?|the)\s/i.test(name) && !/[A-Z]/.test(name.slice(1)) && !!placeKindOfName(name);
  const addressSettled = !!((name && !nameIsDescription) || address);
  // ── A GUEST CAN FIND THE DOOR (six root causes, cause 6, 11/23/2026) ─────
  // The OUTWARD verdict (lib/outwardReady): an invite to "my house in Fort
  // Washington, MD" cannot be found. At home only a street counts; elsewhere
  // the production verdict above (a named place is its address).
  const findable = isHome ? !!address : addressSettled;
  // Same finding as isSet: with no name, an event holding a real street had
  // nothing to show for itself but its town. Show the street the host typed —
  // it is the most specific thing known about where this is.
  // ── ONE ADDRESS LINE (owner report, iPad, 11/21/2026) ────────────────────
  // "On space seats and helpers, the state is not being picked up. Also in
  // invite not picking up all of address." The display line was [name, city]:
  // a street typed as the venue read "100 Example Ln, Ft Washington" on Space
  // and the invite, the state and ZIP dropped although the record held them.
  // Every reader now takes the line composed here (formatVenueAddress below):
  // street, City, ST ZIP when known. A part the line already carries is not
  // repeated, and a part the record does not hold is never supplied.
  const zipKnown = zipOf(ev, address);
  // Outside the US (lib/abroadPlace via parseAnyLocation): the ISO code saved or read off the venue line, and its name.
  // A US state or ZIP on the record is the newer answer: a country left from an earlier place outside the US is not read.
  const usPlace = !!(state && readState(state, { position: 'whole' })) || !!zipKnown;
  const countryRaw = usPlace ? '' : String(ev.venueCountry || (placeFromName && placeFromName.country) || '').trim().toUpperCase();
  const country = countryRaw === 'US' ? '' : countryRaw;
  // The country's name: the table's, else the one the lookup or the page gave when it was saved (a country the table lacks).
  const countryNameOf = country ? (nameOfCountry(country) || String(ev.venueCountryName || '').trim()) : '';
  // THE REGION AND POSTCODE OUTSIDE THE US (owner 12/15/2026, "Nizuc", Punta Brava, Quintana Roo, Mexico): a province,
  // department or state that is not one of ours is a region, never a state code; it is read only beside a country.
  const region = country ? String(ev.venueRegion || '').trim() : '';
  const postcode = country ? String(ev.venuePostcode || '').trim() : '';
  const townLine = country ? [city, region, countryNameOf].filter(Boolean).join(', ') : joinTown(city, state, zipKnown);
  const fullAddress = address ? withMissingParts(address, city, state, zipKnown) : '';
  // THE ZIP WHEREVER IT IS KNOWN (owner's invite, 11/24/2026: WHERE read
  // street, City, ST with no ZIP). A name that says its town gets the ZIP after
  // it, and so does "At home in City, ST".
  const zipTail = (line) => (zipKnown && !carries(line, zipKnown) ? `${line} ${zipKnown}` : line);
  const displayLine = nameIsStreet
    ? fullAddress
    : name
      // A named place, then where it is: "VFW Post 3150 · Alexandria, VA",
      // "The Boathouse · 9 Dock Rd, Annapolis, MD 21401". A name that already
      // says its town and state ("VFW Post 3150 — Alexandria, VA") stands alone.
      ? (!fullAddress && (dashTail || (carries(name, city) && (!state || carries(name, state)))) ? zipTail(name)
        : [name, fullAddress || townLine].filter(Boolean).join(' · '))
      : (isHome && city && !address && ev.isDestination !== true ? zipTail(`At home in ${joinTown(city, state, '')}`) : (fullAddress || townLine));
  // The maps query names the ZIP too, and a ZIP alone is enough to ask with.
  const mapsQuery = fullAddress
    || (dashTail ? zipTail(name)
      : [name && !HOMEISH.test(name) ? name : '', townLine].filter(Boolean).join(', '));
  // ── THE ZIP, PUBLISHED (2026-09-23) ──────────────────────────────────────
  // `setVenue` below stores a bare ZIP in **venueCity**, because the city gate
  // rejects digits by design. So the ZIP a host typed sits on the record under
  // a field named for something else, and any consumer that wants it has to
  // know that and reach past this accessor to get it.
  //
  // Two already did: the geocoder query in the shell, and — today — the
  // store-price picker. Both carried the same `/^\d{5}$/` test against the same
  // raw field, one of them with a `venue-exempt:` note admitting it. That is
  // precisely the fork this module exists to end, so the fact is published here
  // once and both consumers ask for it.
  //
  // '' when there is no ZIP. Never inferred from a city, never geocoded.
  // A ZIP at the end of the address line the host typed counts too (11/21/2026):
  // it is on the record, read rather than looked up.
  const zip = zipKnown;
  // `display`: what to SHOW for the place (owner acceptance run 11/5/2026,
  // issue #100 D-4). A street address from Creation with no venue name made
  // `isSet` true while the Venue sheet rendered "Currently:" only for a name.
  // `confirmed`: the host said so, as opposed to the plan having been told.
  const display = name || address;
  const confirmed = !!ev.venueConfirmed;
  return { name, kind, kindState, placeType, isPublic, isPublicPark: isPublic && placeKind === 'park', namePending, placeKind, isDescription: nameIsDescription, isHome, city, state, zip, address, fullAddress, townLine, isSet, addressSettled, findable, needsCityForWeather, displayLine, mapsQuery, display, confirmed, country, countryName: countryNameOf, usSaid: countryCodeOf(ev.venueCountry) === 'US', region, postcode, phone: String(ev.venuePhone || '').trim(), email: String(ev.venueEmail || '').trim(), contactFrom: String(ev.venueContactFrom || '').trim() };
}

// ─── venueGeoQuery — what the geocoder is asked for this place ───────────────
// The weather, the airports and the guest's "tell me when I'm close" geocode a
// town, not a street (lib/weather geocodeVenue). The ZIP when it is known is
// the most precise thing that geocoder takes; else "City, ST, US" (a bare city
// can resolve to a same-named one in another state); else the city; else ''.
export function venueGeoQuery(event) {
  const vf = venueFor(event);
  if (vf.zip) return vf.zip;
  if (vf.city && vf.country) return `${vf.city},,${vf.country}`;   // OpenWeather's city,,COUNTRY (eventGeoQuery abroadQuery)
  return vf.city && vf.state ? `${vf.city}, ${vf.state}, US` : vf.city;
}

// ── The address helpers venueFor composes with ───────────────────────────────
const escRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Does the line already carry this part, as a whole word? ("Pasadena MD" holds
// both Pasadena and MD; "Mdina" holds neither.)
const carries = (line, part) => !!part && new RegExp('(^|[\\s,])' + escRe(part) + '(?=$|[\\s,.])', 'i').test(line);
function zipOf(ev, address) {
  // The stored fields are read exactly: five digits, as every writer stores them
  // (ZIP+4 held as a town is not a ZIP here; see venueFor.test "no ZIP is ''").
  const z = String(ev.venueZip || '').trim();
  if (/^\d{5}$/.test(z)) return z;
  const c = String(ev.venueCity || '').trim();
  if (/^\d{5}$/.test(c)) return c;
  // A ZIP at the end of the address line: placeZip, never a house number alone.
  return placeZip({ typed: address });
}
function joinTown(city, state, zip) {
  const cs = city && state ? `${city}, ${state}` : (city || state || '');
  return [cs, zip].filter(Boolean).join(' ');
}
function withMissingParts(line, city, state, zip) {
  let out = String(line).trim();
  if (city && !carries(out, city)) out += `, ${city}`;
  if (state && !carries(out, state) && !carries(out, US_STATE_FULL[state] || '')) out += `, ${state}`;
  if (zip && !carries(out, zip)) out += ` ${zip}`;
  return out;
}
const US_STATE_FULL = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

// ─── formatVenueAddress — THE one place line every reader shows ──────────────
//   style 'line'    (default) what a person reads: the venue name with its
//                   address, "street, City, ST ZIP", or "At home in City, ST"
//   style 'address' the street line with its town, state and ZIP; '' with no street
//   style 'town'    "City, ST ZIP"
export function formatVenueAddress(event, { style = 'line' } = {}) {
  const vf = venueFor(event);
  if (style === 'address') return vf.fullAddress;
  if (style === 'town') return vf.townLine;
  return vf.displayLine;
}

// ─── venueHeadline — the venue page's hero: the NAME, and the ONE address under it ─────────────────────────
// A host types one string ("Maple Hall Event Center, 18 Sample Lane, Anytown, MD 21000") and the page used to print all of
// it as the headline, then the address again as a link, and again in two rows. Split at DISPLAY time, from the line the
// record already holds; nothing is stored or migrated. The name is what comes before the first comma-separated piece that
// reads as a street line (STREET_LINE); the address is that piece and what follows, else the record's own full address.
// No street piece after a name (an address-only venue, or a name with no street) means there is nothing to split: the name
// stays what the page showed before, and the address is the record's full address only when it is not the same text.
// Never invents a name: an address-only venue returns the address as `name`, with `address` ''.
export function venueHeadline(vf) {
  const shown = String((vf && (vf.name || vf.display)) || '').trim();
  if (!shown) return { name: '', address: '' };
  const parts = shown.split(',').map((p) => p.trim()).filter(Boolean);
  const at = parts.findIndex((p, i) => i > 0 && STREET_LINE.test(p));
  if (at > 0) {
    const rest = parts.slice(at).join(', ');
    const town = vf.townLine || '';
    return { name: parts.slice(0, at).join(', '), address: vf.fullAddress || (town && !carries(rest, town) ? `${rest}, ${town}` : rest) };
  }
  const full = vf.fullAddress || vf.address || '';
  return { name: shown, address: full && full !== shown ? full : '' };
}

// ─── venueLineParts — the one place line, split for the invite's bold rule ──
// (owner, 11/24/2026: the street line bold, "City, ST ZIP" regular). The SAME
// line formatVenueAddress returns, cut where its town begins, so
// head + sep + tail is exactly that line. Three edges (owner, 12/8/2026):
//  - a dangling separator or lead-in never ends the street line: "VFW Post 3150 —"
//    reads "VFW Post 3150", "At home in" reads "At home" (a trailing "in"/"at" is a
//    lead-in only when it sits straight against the town, so "The Drive In · Bowie"
//    keeps its name);
//  - a lone ZIP never stands as its own line: the "City, ST" or "City ST" that ends
//    the street line moves down with it ("Springfield, VA 22150");
//  - where the right cut cannot be known (a ZIP with no city and state before it),
//    the line stays whole. No town at its end: all head.
// backend/app/outward.py place_parts is the one port; the fixture rows pin both.
const LONE_ZIP = /^\d{5}(?:-\d{4})?$/;
const TOWN_BEFORE_ZIP = /,\s*([^,·]+,\s*[A-Z]{2}|[^,·]+?\s+[A-Z]{2})$/;
export function venueLineParts(event) {
  const vf = venueFor(event);
  const line = vf.displayLine || '';
  const whole = { line, head: line, sep: '', tail: '', mapsQuery: vf.mapsQuery };
  const town = vf.townLine || '';
  if (!(town && line.length > town.length && line.endsWith(town))) return whole;
  const rest = line.slice(0, line.length - town.length);
  const m = /[\s,·]+$/.exec(rest);
  if (!(m && m.index > 0)) return whole;
  let head = rest.slice(0, m.index);
  let tail = town;
  if (!/[,·]/.test(m[0])) head = head.replace(/\s+(?:in|at)$/i, '');
  head = head.replace(/\s*[\u2014\u2013\-·,]+$/, '');
  if (LONE_ZIP.test(tail)) {
    const t = TOWN_BEFORE_ZIP.exec(head);
    if (!t) return whole;
    head = head.slice(0, t.index);
    tail = `${t[1]} ${tail}`;
  }
  if (!head || !line.endsWith(tail)) return whole;
  return { line, head, sep: line.slice(head.length, line.length - tail.length), tail, mapsQuery: vf.mapsQuery };
}

// ─── setVenue — THE one venue WRITE path ─────────────────────────────────────
// Counterpart to venueFor: a surface that stores a venue builds its patch HERE,
// so home-kind inference and the strict city gate can never fork per call site
// (the quick-add carried its own copy of both — write-seam wave 4's last hole).
//   name          the venue string the host typed — kept VERBATIM
//   locationText  optional "City, ST" / ZIP text; gated through
//                 parseVenueLocation — a bare/ambiguous city writes NOTHING
//                 (the manual "Which town?" field's exact rule)
//   current       the event, so an explicit kind the host already set survives
//                 a rename instead of being silently flipped.
// ── IS THIS NAME A PRIVATE HOME? BY WORDS, NOT LETTERS (11/16/2026) ─────────
// The guess used to be a bare substring test (/backyard|house|home|yard|place|
// garden/), so "The Boathouse", "Riverside Clubhouse", "Madison Square Garden"
// and "Union Place Hotel" all became the host's home. The whole name must be a
// home phrase: "home", "backyard", or a home word after my/our/the or a
// possessive ("Mom's house", "my sister's place", "Mom and Dad's house") — the
// same line smartParseEvent draws at creation.
const HOME_WORD = '(?:back\\s?yard|yard|home|house|place|garden|apartment|condo)';
const HOME_NAME = new RegExp(
  '^(?:at\\s+)?(?:home|back\\s?yard|' +
  '(?:(?:my|our)\\s+)?(?:[a-z][\\w.-]*(?:\\s+(?:and|&)\\s+[a-z][\\w.-]*)?[\'\u2019]s\\s+)' + HOME_WORD + '|' +
  '(?:my|our)\\s+' + HOME_WORD + '|' +
  'the\\s+(?:back\\s?yard|yard|house|home))$', 'i');
export const isHomeVenueName = (v) => HOME_NAME.test(String(v || '').trim().replace(/\s+/g, ' '));

/** Is this at a private home? Read for the insurance asks: a home has no venue wanting a certificate. */
export const isPrivateHome = (event) => { if (!event) return false; const vf = venueFor(event); return !!vf.isHome || isHomeVenueName(vf.name); };
const RE_VENUEREQ = /\bcoi\b|certificate of insurance|proof of insurance|insurance (is )?required|requires? (a )?(coi|insurance)/i;
/** Do her own venue notes ask for insurance? The venue's words outrank the home rule. */
export const venueAsksInsurance = (event) => RE_VENUEREQ.test([event && event.houseRules, event && event.venueNotes, event && event.venueRules].filter(Boolean).join(' · '));
// What the OLD guess matched, kept only to recognize its mistakes on read.
const OLD_HOME_GUESS = /backyard|house|home|yard|place|garden/i;

//   resolved      optional suggestion picked from the address lookup
//                 (addressSuggest.nominatimToSuggestion): its street, town,
//                 state, ZIP and coordinates are stored as given — a part the
//                 lookup did not return is left empty, never filled in.
//   typed         optional: the line the host saved with a resolved pick. A ZIP
//                 she typed at its end wins over the lookup's (placeZip).
// THE ONE RULE for whether naming a place keeps the host's answer to "what kind of place?" (review 12/20/2026): it does
// while no place is named yet (venueFor's namePending, or no place at all). A change to a place that is already named
// is a new question: the old answer was about a different address. setVenue and resolvedVenuePatch both ask this.
const keepsKindAnswer = (cur) => { const v = venueFor(cur); return v.namePending || !v.isSet; };

export function setVenue(current, { name, locationText, resolved, typed } = {}) {
  const cur = current || {};
  if (resolved && String(resolved.street || '').trim()) return resolvedVenuePatch(cur, resolved, typed);
  const v = String(name || '').trim();
  const parsed = locationText
    ? (() => { try { return parseAnyLocation(String(locationText)); } catch { return null; } })()
    : null;
  return {
    venue: v,
    venueKind: isHomeVenueName(v) ? 'home' : String(cur.venueKind || ''),
    // A new place is a new question: the old answer to "is this a private home?"
    // was about a different address.
    // ...unless there was no place yet: a kind she confirmed BEFORE typing the
    // name ("a hotel or rental") was about the place she is now naming. "No
    // place yet" is venueFor's verdict, not a blank name: a place made from an
    // address alone has no name and is a place (issue #100, D-4), so changing
    // it still clears the confirmation.
    venueConfirmed: keepsKindAnswer(cur) && !!cur.venueConfirmed,
    // The old place's street, ZIP and coordinates belonged to it (11/21/2026):
    // a place saved as typed must not show the previous one's ZIP.
    ...(cur.venueStreet || cur.venueZip || cur.venueAddress || cur.venueLat != null
      ? { venueStreet: '', venueZip: '', venueAddress: '', venueLat: null, venueLon: null } : {}),
    ...(parsed
      ? (parsed.zip ? { venueCity: parsed.zip, venueZip: parsed.zip } : { venueCity: parsed.city, venueState: parsed.state, ...(parsed.country ? { venueCountry: parsed.country } : {}) })
      : {}),
  };
}

const streetKey = (x) => String(x || '').toLowerCase().split(',')[0]
  .replace(/\b(lane|ln)\b/g, 'ln').replace(/\b(street|st)\b/g, 'st').replace(/\b(road|rd)\b/g, 'rd')
  .replace(/\b(avenue|ave)\b/g, 'ave').replace(/\b(drive|dr)\b/g, 'dr').replace(/\b(court|ct)\b/g, 'ct')
  .replace(/\b(boulevard|blvd)\b/g, 'blvd').replace(/\b(place|pl)\b/g, 'pl').replace(/[^a-z0-9]+/g, ' ').trim();

// A lookup result from outside the US (addressSuggest carries its country): its town, region, country and postcode, as the
// lookup gave them. A part it did not return is left out, never filled in; nothing here is a US state or ZIP.
const abroadPick = (r) => !!(r && r.countryCode && String(r.countryCode).toUpperCase() !== 'US');
export function abroadPickFields(r) {
  if (!abroadPick(r)) return {};
  const put = (k, v) => (String(v || '').trim() ? { [k]: String(v).trim() } : {});
  return { ...put('venueCity', r.cityName), ...put('venueRegion', r.region), venueCountry: String(r.countryCode).toUpperCase(), ...put('venueCountryName', r.countryName), ...put('venuePostcode', r.postcode) };
}

// The address parts of a picked lookup result: street, town, state, ZIP and
// coordinates, each as the lookup gave it (a part it did not return is left
// empty, never filled in). The ZIP comes from placeZip: one she typed at the
// end of her line wins.
function resolvedAddressParts(cur, r, typed) {
  const street = String(r.street).trim();
  const stateHit = readState(r.stateCode, { position: 'whole' });
  const state = stateHit ? stateHit.code : '';
  const before = venueFor(cur);
  // A lookup that names no town keeps the town the event already has, when it
  // is in the same state: the host's own answer, not a guess.
  const city = String(r.cityName || '').trim() || (state && before.state === state ? before.city : '');
  const zip = placeZip({ typed, geo: r });
  if (abroadPick(r)) {
    const f = abroadPickFields(r);
    const line = [street, f.venueCity, f.venueRegion, nameOfCountry(f.venueCountry) || f.venueCountryName].filter((x, i, a) => x && !carries(a.slice(0, i).join(', '), x)).join(', ');
    const n = (v) => (v == null || v === '' ? NaN : Number(v));
    return { venueStreet: street, ...f, venueState: '', venueZip: '', venueAddress: line,
      venueLat: Number.isFinite(n(r.lat)) ? n(r.lat) : null, venueLon: Number.isFinite(n(r.lon)) ? n(r.lon) : null };
  }
  // Number(null) is 0: a pick with no coordinates (its street was edited) must
  // not be saved at 0,0.
  const num = (v) => (v == null || v === '' ? NaN : Number(v));
  const lat = num(r.lat), lon = num(r.lon);
  return {
    venueStreet: street,
    venueCity: city,
    venueState: state,
    venueZip: zip,
    venueAddress: withMissingParts(street, city, state, zip),
    venueLat: Number.isFinite(lat) ? lat : null,
    venueLon: Number.isFinite(lon) ? lon : null,
  };
}

function resolvedVenuePatch(cur, r, typed) {
  const street = String(r.street).trim();
  const before = venueFor(cur);
  const placeName = String(r.name || '').trim();
  // Re-picking the street already on the plan (now with its ZIP) is the same
  // place, so the host's "your home, confirmed" stands.
  const samePlace = !!before.address && streetKey(before.address) === streetKey(street);
  return {
    venue: placeName,
    venueKind: isHomeVenueName(placeName) ? 'home' : String(cur.venueKind || ''),
    venueConfirmed: samePlace || keepsKindAnswer(cur) ? !!cur.venueConfirmed : false,
    ...resolvedAddressParts(cur, r, typed),
  };
}

// ─── An address picked for the place already named (owner, 12/3/2026) ───────
// "Add the address" under a venue name and the arrival note both edit the
// venue's address with the shared lookup, and kept only the suggestion's label:
// the ZIP, town, state and coordinates it returned were thrown away. This keeps
// them, through the same reader the venue picker uses. The place's name, kind
// and confirmation are not touched: only its address changed.
//
// The pick applies while the saved line is still the one the pick put in the
// field (its label or its full line) or still starts with its street; a line
// she retyped to another street is hers, saved as typed (null here). A ZIP
// typed at the end of the line wins over the lookup's.
export function addressPickFields(current, pick, typed) {
  if (!pick || !String(pick.street || '').trim()) return null;
  const line = String(typed || '').trim();
  if (!line) return null;
  const asPicked = line === String(pick.label || '').trim() || line === String(pick.line || '').trim();
  if (!asPicked && streetKey(line) !== streetKey(pick.street)) return null;
  return resolvedAddressParts(current || {}, pick, line);
}

// The host confirms what the place IS (her home, or a venue) with no business
// search. setVenue only guesses venueKind from the name; this is the host's own
// answer, so it also records `confirmed`. Nothing here can mark a place booked:
// a residence is a location, not a vendor.
export function confirmVenue(current, { kind } = {}) {
  const x = VENUE_KINDS.find((k) => k.value === kind);
  if (!x) throw new Error(`confirmVenue: kind must be one of ${VENUE_KINDS.map((k) => `"${k.value}"`).join(', ')}`);
  // A public place is a venue she confirmed, marked public; any other answer clears the mark.
  const marked = x.value === 'public' ? { venuePublic: true } : current && current.venuePublic ? { venuePublic: false } : {};
  const typed = x.venueType ? { venueType: x.venueType } : current && current.venueType ? { venueType: '' } : {};
  return { venueKind: x.stores || x.value, venueConfirmed: true, ...marked, ...typed };
}
