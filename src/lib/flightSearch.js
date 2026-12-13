// flightSearch — the flights door: Google Flights, opened on the host's own
// answers. A link-out only (owner 12/12/2026: "make sure the search and
// selection of hotels and flights is strong"). Nothing is looked up, scraped
// or estimated here; the host sees fares on Google and types back what she
// actually paid. Like the hotel door, it says only what its URL carries.
import { venueFor } from './venueFor';
import { spanEnd } from './dates';
import { airportSearch } from './airports';

const iso = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : null);
const niceDay = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** flightSearchLink(event) -> { href, said: string[], roundTrip } | null */
export function flightSearchLink(event) {
  const ev = event || {};
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const vf = venueFor(ev) || {};
  // The destination is an airport the host listed (its code) before it is the town.
  const air = (Array.isArray(f.airports) ? f.airports : []).find((a) => a && String(a.code || '').trim());
  const to = air ? String(air.code).trim().toUpperCase() : [vf.city, vf.state].filter(Boolean).join(', ');
  if (!to) return null;                               // no place, no honest search
  const from = String(f.from || '').trim();
  const start = iso(ev.date);
  const endRaw = iso(spanEnd(ev));
  const end = start && endRaw && endRaw !== start ? endRaw : null;
  const q = ['Flights', from ? 'from ' + from : null, 'to ' + to,
    start ? 'on ' + start : null, start && end ? 'returning ' + end : null].filter(Boolean).join(' ');
  return {
    href: 'https://www.google.com/travel/flights?q=' + encodeURIComponent(q),
    said: [from ? from + ' → ' + to : to, start ? niceDay(start) + (end ? '–' + niceDay(end) : '') : null].filter(Boolean),
    roundTrip: !!(start && end),
  };
}

const IATA = /^[A-Z]{3}$/;
const compact = (d) => d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10);

const fold = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** The airport code a search can use: one the host listed, else the trip's town when exactly one airport we hold is in it. Never a guess. */
function destinationCode(ev, lookup) {
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const air = (Array.isArray(f.airports) ? f.airports : []).find((a) => a && String(a.code || '').trim());
  if (air) return String(air.code).trim().toUpperCase();
  const city = String((venueFor(ev) || {}).city || '').trim();
  if (!city) return '';
  const codes = [...new Set((lookup(city) || []).filter((a) => a && fold(a.city) === fold(city)).map((a) => String(a.code).toUpperCase()))];
  return codes.length === 1 ? codes[0] : '';
}

/** Where the plan says the trip is going: its town, and the one airport we hold for it ('' when none, or when two share the town). Never a guess. */
export function destinationPlace(ev, lookup = (n) => airportSearch(n, 8)) {
  const city = String((venueFor(ev || {}) || {}).city || '').trim();
  return { city, code: destinationCode(ev || {}, lookup) };
}

/** The search choices the host can open: Google whenever there is a place; Kayak and Skyscanner only with both airport codes and a start date. */
export function flightSearchChoices(event, lookup = (n) => airportSearch(n, 8)) {
  const g = flightSearchLink(event);
  if (!g) return [];
  const out = [{ name: 'Google Flights', href: g.href }];
  const ev = event || {};
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const to = destinationCode(ev, lookup);
  const from = String(f.from || '').trim().toUpperCase();
  const start = iso(ev.date);
  const endRaw = iso(spanEnd(ev));
  const end = start && endRaw && endRaw !== start ? endRaw : null;
  if (IATA.test(from) && IATA.test(to) && start) {
    out.push({ name: 'Kayak', href: 'https://www.kayak.com/flights/' + from + '-' + to + '/' + start + (end ? '/' + end : '') });
    out.push({ name: 'Skyscanner', href: 'https://www.skyscanner.com/transport/flights/' + from.toLowerCase() + '/' + to.toLowerCase() + '/' + compact(start) + '/' + (end ? compact(end) + '/' : '') });
  }
  return out;
}

/** What is still needed for Kayak and Skyscanner to appear, in words for the screen. Empty when nothing is. */
export function flightSearchMissing(event, lookup = (n) => airportSearch(n, 8)) {
  const ev = event || {};
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const out = [];
  if (!IATA.test(String(f.from || '').trim().toUpperCase())) out.push('your home airport');
  if (!IATA.test(destinationCode(ev, lookup))) out.push('the airport you are flying into');
  if (!iso(ev.date)) out.push('a start date');
  return out;
}
