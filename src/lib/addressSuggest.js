// ─── Address suggestions stay in the host's state ────────────────────────────
// The geocoder ranks by its own idea of prominence, so "Pasadena" returns
// California first for a host planning in Maryland (issue #100 follow-up,
// 11/5/2026). The event usually already knows its state; when it does, those
// suggestions lead. Order only — a host may be planning somewhere else, so
// nothing is ever filtered out.
import { venueFor, streetKey } from './venueFor';
import { placeZip } from './placeZip';

/** Two-letter state the event already holds, or '' when it holds none.
 *  Read through venueFor, the one venue reader (venueSourceProof). */
export function knownStateCode(ev) {
  if (!ev) return '';
  const st = String(venueFor(ev).state || '').trim();
  return /^[A-Za-z]{2}$/.test(st) ? st.toUpperCase() : '';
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
export function nominatimToSuggestion(x) {
  const a = (x && x.address) || {};
  const cityName = String(a.city || a.town || a.village || a.hamlet || '').trim();
  const iso = String(a['ISO3166-2-lvl4'] || '');
  const stateCode = STATE_ISO.test(iso) ? iso.slice(3) : '';
  const street = [a.house_number, a.road].map((p) => String(p || '').trim()).filter(Boolean).join(' ');
  const zip = placeZip({ geo: x });
  // A named place (a hall, a park) keeps its name; an address has none.
  const rawName = String((x && x.name) || '').trim();
  const name = rawName && rawName !== a.road && rawName !== a.house_number && rawName !== cityName ? rawName : '';
  const town = [cityName && stateCode ? `${cityName}, ${stateCode}` : (cityName || stateCode), zip].filter(Boolean).join(' ');
  const line = [name, street, town].filter(Boolean).join(', ');
  const short = String((x && x.display_name) || '').split(',').slice(0, 3).join(',');
  const lat = Number(x && x.lat), lon = Number(x && x.lon);
  return {
    label: short,
    // "Town, State" — the shape older callers read.
    city: cityName + (a.state ? ', ' + a.state : ''),
    stateCode, street, cityName, zip, name, line,
    lat: Number.isFinite(lat) ? lat : null,
    lon: Number.isFinite(lon) ? lon : null,
  };
}

// ─── A GOOGLE PICK GETS ITS ZIP FROM THE FREE LOOKUP (owner, 12/3/2026) ──────
// "We always want the zip." Google's autocomplete predictions carry no
// postcode, and the place-details call that has one is billed, so it is not
// made. Instead a picked suggestion with no street or ZIP of its own is sent,
// once, to the OpenStreetMap lookup the app already uses: limit 1, US only, no
// retry (Nominatim's usage policy). Its one result counts only when it is an
// address on the same street the label names, so a city never yields a ZIP.
// A miss, or no network, resolves to '': the place is kept, nothing is said.
const OSM_ONE = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=us&q=';
export async function zipForPick(pick) {
  if (!pick) return '';
  if (pick.zip || String(pick.street || '').trim()) return placeZip({ geo: pick });
  // Only a Google prediction is asked: an OpenStreetMap suggestion already
  // carries everything that lookup would return.
  if (pick.source !== 'google') return '';
  const label = String(pick.label || '').trim();
  if (!label) return '';
  try {
    const r = await fetch(OSM_ONE + encodeURIComponent(label));
    const j = await r.json();
    const hit = Array.isArray(j) ? j[0] : null;
    if (!hit) return '';
    const street = nominatimToSuggestion(hit).street;
    const key = streetKey(street);
    const sameStreet = !!key && label.split(',').some((piece) => streetKey(piece) === key);
    return sameStreet ? placeZip({ typed: label, geo: hit }) : '';
  } catch {
    return '';
  }
}
