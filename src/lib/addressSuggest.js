// ─── Address suggestions stay in the host's state ────────────────────────────
// The geocoder ranks by its own idea of prominence, so "Pasadena" returns
// California first for a host planning in Maryland (issue #100 follow-up,
// 11/5/2026). The event usually already knows its state; when it does, those
// suggestions lead. Order only — a host may be planning somewhere else, so
// nothing is ever filtered out.
import { venueFor } from './venueFor';
import { placeZip } from './placeZip';
import { readState } from './cityText';
import { countryName as nameOfCountry } from './abroadPlace';

/** Two-letter state the event already holds, or '' when it holds none.
 *  Read through venueFor, the one venue reader (venueSourceProof). */
export function knownStateCode(ev) {
  if (!ev) return '';
  // A stored state is a field, not prose: any case of its code is the code.
  const hit = readState(String(venueFor(ev).state || '').trim().toUpperCase(), { position: 'whole' });
  return hit ? hit.code : '';
}

/** The town the event already holds, as the one query that finds it: { q, abroad }. Null when the record does not say
 *  which town it is (no city, or a city with no state or country): a guessed town would put a stranger's places first. */
export function knownTown(ev) {
  if (!ev) return null;
  const v = venueFor(ev);
  const region = knownStateCode(ev) || v.countryName;
  if (!v.city) return null;
  if (v.city.includes(',')) return { q: v.city, abroad: !!v.country };
  return region ? { q: `${v.city}, ${region}`, abroad: !!v.country } : null;
}

/** Stable: suggestions in `stateCode` first, everything else in provider order. */
export function preferState(sugs, stateCode) {
  const st = String(stateCode || '').toUpperCase();
  if (!st || !Array.isArray(sugs)) return sugs;
  return [...sugs.filter((s) => s && s.stateCode === st), ...sugs.filter((s) => !s || s.stateCode !== st)];
}

// ─── One lookup result, read whole (owner report, iPad, 11/21/2026) ──────────
// "Should find city and state with zip." The app's address lookup (OpenStreetMap
// Nominatim, asked with addressdetails=1) already returned the house number,
// road, town, state, ZIP and coordinates; the venue field kept only the first
// three comma pieces of the display name. This reads the parts it returns and
// nothing else: no ZIP from a result without a postcode, no state without one.
const STATE_ISO = /^US-([A-Z]{2})$/;
// Nominatim names a place's town by what it is, not always as a city: a row in
// a suburb, municipality or borough has none of city/town/village/hamlet, and
// used to read as having no town at all (owner report, 12/7/2026). The COUNTY is
// not a town: a row naming only its county keeps the town the event already has
// (oneVenueAddressLine, "a lookup with no town keeps the town the event already has").
const TOWN_KEYS = ['city', 'town', 'village', 'hamlet', 'municipality', 'borough', 'suburb'];
// A "Town ST ZIP" tail, the one shape the suggestion's line and an edited line are compared in.
const townTail = (cityName, stateCode, zip) => [cityName && stateCode ? `${cityName}, ${stateCode}` : (cityName || stateCode), zip].filter(Boolean).join(' ');
// The one line a suggestion reads as: its name, street and "Town, ST ZIP".
const suggestionLine = ({ name, street, cityName, stateCode, zip }) =>
  [name, street, townTail(cityName, stateCode, zip)].filter(Boolean).join(', ');
/** The same suggestion with a ZIP it was found to have (addressLookup.pickWithZip): its line follows. */
export const withZip = (sug, zip) => ({ ...sug, zip, line: suggestionLine({ ...sug, zip }) });
export function nominatimToSuggestion(x) {
  const a = (x && x.address) || {};
  const cityName = String(TOWN_KEYS.map((k) => a[k]).find(Boolean) || '').trim();
  const iso = String(a['ISO3166-2-lvl4'] || '');
  // A row without the ISO code still names its state: read the code from the name.
  // OUTSIDE THE US (owner 12/15/2026, "Nizuc", Punta Brava, Quintana Roo, Mexico): the row's region is not a US state, so it
  // carries no state code, and its country, region and postcode are kept as the lookup returned them.
  const cc = String(a.country_code || '').toUpperCase();
  const abroad = !!cc && cc !== 'US';
  const stateCode = abroad ? '' : STATE_ISO.test(iso) ? iso.slice(3)
    : ((readState(a.state, { position: 'whole' }) || {}).code || '');
  const street = [a.house_number, a.road].map((p) => String(p || '').trim()).filter(Boolean).join(' ');
  const zip = placeZip({ geo: x });
  // A named place (a hall, a park) keeps its name; an address has none.
  const rawName = String((x && x.name) || '').trim();
  const name = rawName && rawName !== a.road && rawName !== a.house_number && rawName !== cityName ? rawName : '';
  const countryName = abroad ? (nameOfCountry(cc) || String(a.country || '').trim()) : '';
  const region = abroad ? String(a.state || a.region || '').trim() : '';
  const line = abroad ? [name, street, cityName, region, countryName].filter(Boolean).join(', ') : suggestionLine({ name, street, cityName, stateCode, zip });
  const short = String((x && x.display_name) || '').split(',').slice(0, 3).join(',');
  const lat = Number(x && x.lat), lon = Number(x && x.lon);
  return {
    label: short,
    // "Town, State" — the shape older callers read.
    city: cityName + (a.state ? ', ' + a.state : ''),
    stateCode, street, cityName, zip, name, line,
    lat: Number.isFinite(lat) ? lat : null,
    lon: Number.isFinite(lon) ? lon : null,
    ...(abroad ? {
      countryCode: cc, countryName, region,
      regionCode: (/^[A-Z]{2}-(.+)$/.exec(iso) || [])[1] || '',
      postcode: String(a.postcode || '').split(';')[0].trim(),
    } : {}),
  };
}

// ─── Editing the street of a pick keeps what the pick found (owner, 12/7/2026) ─
// Any keystroke after picking a suggestion dropped the pick, so a host who
// fixed the house number saved the line "as typed" and lost the ZIP. When the
// edit leaves the pick's "Town, ST ZIP" tail as it was, only the street part
// changed: the pick stays, with the street she typed. The old house's
// coordinates belonged to the old number, so they go. A tail that no longer
// matches is a different place, and the pick is dropped (null) as before.
export function keepPickAfterEdit(pick, typed) {
  if (!pick || !String(pick.street || '').trim()) return null;
  const tail = townTail(pick.cityName, pick.stateCode, pick.zip);
  if (!tail) return null;
  const t = String(typed == null ? '' : typed).trim().replace(/\s+/g, ' ');
  if (t.length <= tail.length || !t.toLowerCase().endsWith(tail.toLowerCase())) return null;
  let head = t.slice(0, t.length - tail.length);
  // The tail must start a part of the line ("…Ln, Annapolis"), not the end of a word.
  if (!/[\s,]$/.test(head)) return null;
  head = head.replace(/[\s,]+$/, '');
  const name = String(pick.name || '').trim();
  if (name && head.toLowerCase().startsWith(name.toLowerCase())) head = head.slice(name.length).replace(/^[\s,]+/, '');
  if (!head) return null;
  return head === pick.street ? pick : { ...pick, street: head, lat: null, lon: null };
}
