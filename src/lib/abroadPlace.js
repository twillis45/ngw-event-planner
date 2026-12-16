// ─── A PLACE OUTSIDE THE US (owner 12/9/2026 10:24 PM: "Yes" to trips outside the US) ──
//
// The town field read only "City, ST" or a US ZIP, so a group trip to "Cancún, Mexico" was refused as "— which town?"
// and nothing could hold a country. This reads "City, Country" (the country's name or its ISO code) for the countries
// a US host most often travels to, and nothing else: an unknown country is not guessed. The ISO code is what the
// weather geocoder reads ("Cancún, MX"); the name is what the host sees.
const COUNTRIES = [
  ['MX', 'Mexico', ['méxico']], ['CA', 'Canada'], ['BS', 'Bahamas', ['the bahamas']], ['JM', 'Jamaica'],
  ['DO', 'Dominican Republic', ['dr']], ['CR', 'Costa Rica'], ['BZ', 'Belize'], ['AW', 'Aruba'], ['BB', 'Barbados'],
  ['LC', 'Saint Lucia', ['st lucia', 'st. lucia']], ['TC', 'Turks and Caicos', ['turks & caicos']], ['KY', 'Cayman Islands'],
  ['BM', 'Bermuda'], ['CW', 'Curaçao', ['curacao']], ['PA', 'Panama'], ['CO', 'Colombia'], ['BR', 'Brazil'],
  ['AR', 'Argentina'], ['PE', 'Peru'], ['GB', 'United Kingdom', ['uk', 'england', 'scotland', 'wales', 'great britain']],
  ['IE', 'Ireland'], ['FR', 'France'], ['IT', 'Italy'], ['ES', 'Spain'], ['PT', 'Portugal'], ['GR', 'Greece'],
  ['DE', 'Germany'], ['NL', 'Netherlands', ['holland']], ['CH', 'Switzerland'], ['AT', 'Austria'], ['HR', 'Croatia'],
  ['IS', 'Iceland'], ['TR', 'Turkey', ['türkiye']], ['MA', 'Morocco'], ['EG', 'Egypt'], ['ZA', 'South Africa'],
  ['KE', 'Kenya'], ['GH', 'Ghana'], ['NG', 'Nigeria'], ['AE', 'United Arab Emirates', ['uae', 'dubai']], ['JP', 'Japan'],
  ['KR', 'South Korea', ['korea']], ['TH', 'Thailand'], ['VN', 'Vietnam'], ['ID', 'Indonesia', ['bali']],
  ['PH', 'Philippines'], ['IN', 'India'], ['AU', 'Australia'], ['NZ', 'New Zealand'], ['FJ', 'Fiji'],
];
const norm = (s) => String(s || '').trim().toLowerCase().replace(/\.$/, '');
const BY = new Map();
for (const [code, name, alt = []] of COUNTRIES) for (const k of [name, ...alt]) BY.set(norm(k), { code, name });
// A two-letter code alone is taken only where it cannot be a US state (CA, CO, IN, PA… are states).
const CODE_ONLY = new Map(COUNTRIES.map(([code, name]) => [code.toLowerCase(), { code, name }]));
const STATE_LIKE = new Set(['ca', 'co', 'in', 'pa', 'ma', 'de', 'ar', 'id', 'ky', 'ga']);

/** "Cancún, Mexico" → { city: 'Cancún', country: 'MX', countryName: 'Mexico' }; null when it isn't one. */
export function parseAbroadLocation(text) {
  const s = String(text || '').trim();
  const m = s.match(/^([^,\d]{2,60}),\s*([^,\d]{2,40})$/);
  if (!m) return null;
  const city = m[1].trim();
  const c = norm(m[2]);
  const hit = BY.get(c) || (c.length === 2 && !STATE_LIKE.has(c) ? CODE_ONLY.get(c) : null);
  if (!hit || !/[a-zà-ÿ]/i.test(city)) return null;
  return { city, country: hit.code, countryName: hit.name };
}

/** The country's name for a stored ISO code (venueCountry), or ''. */
export function countryName(code) {
  const c = String(code || '').toUpperCase();
  const row = COUNTRIES.find(([k]) => k === c);
  return row ? row[1] : '';
}

/** The ISO code for a country the page or host wrote ("Mexico", "MX", "United States" -> "US"), or '' when it is not one we know. */
export function countryCodeOf(text) {
  const c = norm(text);
  if (!c) return '';
  if (c === 'us' || c === 'usa' || c === 'united states' || c === 'united states of america') return 'US';
  const hit = BY.get(c) || (c.length === 2 ? CODE_ONLY.get(c) : null);
  return hit ? hit.code : '';
}
