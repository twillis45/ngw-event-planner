// flightSearch — the flights door: Google Flights, opened on the host's own
// answers. A link-out only (owner 12/12/2026: "make sure the search and
// selection of hotels and flights is strong"). Nothing is looked up, scraped
// or estimated here; the host sees fares on Google and types back what she
// actually paid. Like the hotel door, it says only what its URL carries.
import { venueFor } from './venueFor';
import { spanEnd } from './dates';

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

/** The search choices the host can open: Google whenever there is a place; Kayak and Skyscanner only with both airport codes and a start date. */
export function flightSearchChoices(event) {
  const g = flightSearchLink(event);
  if (!g) return [];
  const out = [{ name: 'Google Flights', href: g.href }];
  const ev = event || {};
  const f = (ev.flights && typeof ev.flights === 'object') ? ev.flights : {};
  const air = (Array.isArray(f.airports) ? f.airports : []).find((a) => a && String(a.code || '').trim());
  const to = air ? String(air.code).trim().toUpperCase() : '';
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
