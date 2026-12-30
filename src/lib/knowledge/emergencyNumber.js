// ─── WHICH NUMBER A SAFETY LINE TELLS THE HOST TO CALL ─────────────────────
// One rule for every host-facing emergency line. 911 is said bare only when the event is clearly in the United States.
// Outside it, "the local emergency number"; no number is ever supplied. A country nobody has said gets both, plainly.
import { venueFor } from '../venueFor';
import { METRO_GEO } from '../eventGeoQuery';
import { marketFor } from '../marketFor';
import { parseAnyLocation } from '../cityText';
import { countryCodeOf } from '../abroadPlace';

export const EMERGENCY_WORDS = Object.freeze({
  us: '911',
  abroad: 'the local emergency number',
  unknown: 'your local emergency number (911 in the US)',
});

export function emergencyCountry(event) {
  const ev = event || {};
  const vf = venueFor(ev);
  // venueFor names a country only outside the US ('US' is published as usSaid).
  if (vf.country) return countryCodeOf(vf.country) === 'US' ? 'us' : 'abroad';
  if (vf.usSaid || vf.state || vf.zip) return 'us';
  // A venue or town line that ends in "City, ST" says it too.
  for (const line of [vf.name, vf.townLine, vf.address]) {
    const tail = String(line || '').split(/,|\s[—–-]\s/).map((p) => p.trim()).filter(Boolean).slice(-2);
    const at = tail.length === 2 ? parseAnyLocation(tail.join(', ')) : null;
    if (at) return at.country && at.country !== 'US' ? 'abroad' : (at.state ? 'us' : 'unknown');
  }
  // A price area says where prices are read from: it counts only when the plan names no town or venue of its own.
  return !(vf.name || vf.city || vf.address) && METRO_GEO[marketFor(ev)] ? 'us' : 'unknown';
}

export const emergencyWords = (event) => EMERGENCY_WORDS[emergencyCountry(event)];
