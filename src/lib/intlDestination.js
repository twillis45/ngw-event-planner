// ─── A TRIP ABROAD NAMES ITS PLACE, AND THE PLAN STOPS ASKING FOR YOUR ADDRESS ──
//
// Owner 12/11/2026: "Cancun, Mexico for 2" was heard as a destination with no place at all. The town reader knows
// US towns only ("Napa" → Napa, CA), so the trip fell through to "an unnamed place on a host event is home" and the
// reveal asked "Your address — Where is your place?" for a vacation. The host had named the place.
//
// Read only what she said: "<place>, <country>" after to / in / at / near, where the country is on the list below.
// A place with no country ("trip to Cancun") is not read here, and nothing is guessed from a country on its own.
// The country list is closed on purpose: a name that is not on it is simply not heard, and the app asks as it did.
// "New Mexico" is a state and Georgia is both, so neither is on the list.
const COUNTRIES = [
  'Mexico', 'Canada', 'Costa Rica', 'Belize', 'Guatemala', 'Panama', 'Jamaica', 'Bahamas', 'The Bahamas', 'Barbados',
  'Dominican Republic', 'Puerto Rico', 'Cuba', 'Aruba', 'Bermuda', 'Cayman Islands', 'Turks and Caicos', 'Saint Lucia', 'St. Lucia',
  'Antigua', 'Grenada', 'Trinidad and Tobago', 'Colombia', 'Peru', 'Brazil', 'Argentina', 'Chile', 'Ecuador', 'Uruguay', 'Bolivia',
  'United Kingdom', 'UK', 'England', 'Scotland', 'Wales', 'Ireland', 'France', 'Spain', 'Portugal', 'Italy', 'Germany', 'Netherlands',
  'Belgium', 'Switzerland', 'Austria', 'Greece', 'Croatia', 'Iceland', 'Norway', 'Sweden', 'Denmark', 'Finland', 'Poland',
  'Czech Republic', 'Hungary', 'Turkey', 'Malta', 'Morocco', 'Egypt', 'South Africa', 'Kenya', 'Tanzania', 'Ghana', 'Nigeria',
  'Senegal', 'Israel', 'Jordan', 'United Arab Emirates', 'UAE', 'Dubai', 'Qatar', 'India', 'Sri Lanka', 'Maldives', 'Thailand', 'Vietnam',
  'Japan', 'South Korea', 'Korea', 'China', 'Singapore', 'Indonesia', 'Philippines', 'Malaysia', 'Australia', 'New Zealand', 'Fiji',
];
const ESC = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const COUNTRY_RX = COUNTRIES.slice().sort((a, b) => b.length - a.length).map(ESC).join('|');
const READ = new RegExp(`\\b(?:to|in|at|near)\\s+((?:[a-z][a-z'’.\\-]*)(?:\\s+[a-z][a-z'’.\\-]*){0,2})\\s*,\\s*(?<![Nn]ew )(${COUNTRY_RX})\\b`, 'i');
const STOP = /^(?:the|a|an|my|our|your|his|her|their|town|city|home|house|place|vacation|trip|getaway|party|dinner|lunch|brunch|wedding|celebration)$/i;
const title = (s) => s.split(/\s+/).map((w) => (w.length > 3 || /^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toUpperCase())).join(' ');

/** "couples trip to cancun, mexico for 2" -> { city: 'Cancun', country: 'Mexico' } · anything else -> null */
export function readIntlDestination(text) {
  const t = String(text || '');
  const m = t.match(READ);
  if (!m) return null;
  const words = m[1].trim().split(/\s+/);
  if (STOP.test(words[0]) || words.some((w) => STOP.test(w) && words.length === 1)) return null;
  const country = COUNTRIES.find((c) => c.toLowerCase() === m[2].toLowerCase());
  if (!country) return null;
  const city = title(words.join(' '));
  return city ? { city, country: country.replace(/^The /, '') } : null;
}
