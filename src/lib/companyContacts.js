// ─── COMPANY CONTACTS: ONE ANSWER TO "HOW DO I REACH THEM" (owner 12/15/2026) ───
// "I don't want the user having to do extra google searches to find websites, contact information, email, phone, address."
// Every company a trip names (an airline, the stay, a table or a tour, an airport, a rental car or a shuttle) gets its contact from
// THIS function, and every surface draws it through <CompanyContacts> (hostv2/src/CompanyContacts.jsx). PURE.
//
// HONESTY, in order of trust. Nothing is ever invented, looked up through a search engine, or sent anywhere.
//   1. What the HOST typed or pasted into her own plan (the record the company already lives in).
//   2. OFFICIAL, below: a small reviewed table of well-known companies' own customer-service pages. A row exists only when its
//      number was read off the company's own page in a session, and it carries that page and the day. A value not read stays out;
//      the surface then shows the typed-entry control ("Add a phone"), never a search link.
import { phoneHref, emailProblem } from './contactFormat';
import { stayAddressPatch } from './lodgingArrival';

const str = (v) => String(v == null ? '' : v).trim();
export const FIELDS = ['website', 'phone', 'email', 'address'];

/** The airlines a picker offers: the ONE list (both flight cards read it). Spirit ceased operations 5/2/2026
 *  (https://www.opb.org/article/2026/05/02/spirit-airlines-says-it-will-cease-operations/); a saved "Spirit" still shows. */
export const AIRLINE_CHOICES = Object.freeze(['American', 'Delta', 'United', 'Southwest', 'JetBlue', 'Frontier', 'Alaska']);

/** Reviewed official contacts. `keys` are the lower-case first words / names a plan types. `site`-only rows have no phone because none was read. */
export const OFFICIAL = Object.freeze([
  { keys: ['delta', 'delta air lines'], name: 'Delta Air Lines', website: 'https://www.delta.com', phone: '800-221-1212', source: 'https://www.delta.com/us/en/need-help/overview', verifiedOn: '2026-12-15' },
  { keys: ['frontier', 'frontier airlines'], name: 'Frontier Airlines', website: 'https://www.flyfrontier.com', phone: '602-333-5925', source: 'https://www.flyfrontier.com/contact-us/', verifiedOn: '2026-12-15' },
  { keys: ['amtrak'], name: 'Amtrak', website: 'https://www.amtrak.com', phone: '800-872-7245', source: 'https://www.amtrak.com/contact-us/helpful-links-and-phone-numbers', verifiedOn: '2026-12-15' },
  // The airlines the flights card offers whose own help pages did not print a number to a plain read (script-drawn): site only.
  { keys: ['american', 'american airlines'], name: 'American Airlines', website: 'https://www.aa.com', source: 'https://www.aa.com', verifiedOn: null },
  { keys: ['united', 'united airlines'], name: 'United Airlines', website: 'https://www.united.com', source: 'https://www.united.com', verifiedOn: null },
  { keys: ['southwest', 'southwest airlines'], name: 'Southwest Airlines', website: 'https://www.southwest.com', source: 'https://support.southwest.com/helpcenter/s/', verifiedOn: '2026-12-15' },
  { keys: ['jetblue'], name: 'JetBlue', website: 'https://www.jetblue.com', source: 'https://www.jetblue.com/contact-us', verifiedOn: '2026-12-15' },
  { keys: ['alaska', 'alaska airlines'], name: 'Alaska Airlines', website: 'https://www.alaskaair.com', source: 'https://www.alaskaair.com/content/about-us/contact-us', verifiedOn: '2026-12-15' },
]);

const norm = (n) => str(n).toLowerCase().replace(/\s+/g, ' ');
export const companyKey = (name) => norm(name).replace(/[^a-z0-9]+/g, '');
// The company's WHOLE name, never its first word ("Delta Tent Rentals" is not Delta Air Lines). Only the words a carrier's name is
// written with, and a flight number, may follow it: "Delta Airlines", "Delta flight 204".
const FLIGHT_TAIL = /( (air lines|airlines|airways|flight))*( [a-z]{0,2} ?\d{1,4})?$/;
const official = (name) => {
  const n = norm(name);
  return OFFICIAL.find((r) => r.keys.includes(n)) || OFFICIAL.find((r) => r.keys.includes(n.replace(FLIGHT_TAIL, ''))) || null;
};

/** @returns {{name, website, phone, email, address, source:{[field]:string}, verifiedOn:string|null}} typed values first; the table fills only what is blank. */
export function companyContact(name, typed = {}) {
  const t = typed || {};
  const o = official(name);
  const out = { name: str(name), website: '', phone: '', email: '', address: '', source: {}, verifiedOn: null };
  for (const f of FIELDS) {
    const mine = str(f === 'website' ? (t.website || t.url) : f === 'phone' ? (t.phone || t.dayOfPhone) : t[f]);
    if (mine) { out[f] = mine; out.source[f] = 'host'; }
    else if (o && o[f]) { out[f] = o[f]; out.source[f] = o.source; if (o.verifiedOn && !out.verifiedOn) out.verifiedOn = o.verifiedOn; }
  }
  return out;
}

const withId = (c, extra) => ({ ...c, ...extra });
/** Every company the plan names, once, in the order a trip is booked. Each carries `kind`, a stable `id`, its contact, and `where` (the record it lives in). */
export function tripCompanies(event) {
  const e = event || {};
  const out = [];
  const seen = new Set();
  const add = (kind, id, name, typed, where) => {
    const n = str(name); if (!n) return;
    const k = kind + ':' + companyKey(n); if (seen.has(k)) return; seen.add(k);
    out.push(withId(companyContact(n, typed), { kind, id, where }));
  };
  const f = (e.flights && typeof e.flights === 'object') ? e.flights : {};
  const contacts = (f.contacts && typeof f.contacts === 'object') ? f.contacts : {};
  const fares = (Array.isArray(f.options) ? f.options : []).filter((o) => o && o.airline);
  [...fares.filter((o) => o.status === 'chosen'), ...fares.filter((o) => o.status !== 'chosen')]
    .forEach((o) => add('airline', companyKey(o.airline), o.airline, contacts[companyKey(o.airline)], 'flights'));
  const lodgingList = Array.isArray(e.lodging) ? e.lodging.filter(Boolean) : (e.lodging && typeof e.lodging === 'object' ? [e.lodging] : []);
  // The stay cockpit saves who to reach under lodging.contact ({ name, phone, email, url }) and the street address under lodging.address: read THERE.
  const stayTyped = (l) => { const c = (l.contact && typeof l.contact === 'object') ? l.contact : {}; return { website: c.url || l.website || l.url, phone: c.phone || l.phone, email: c.email || l.email, address: l.address }; };
  lodgingList.forEach((l, i) => add('stay', 'stay' + i, l.hotelName || l.name || l.title, stayTyped(l), 'lodging'));
  (Array.isArray(e.vendors) ? e.vendors : []).filter((v) => v && !v.isInformal)
    .forEach((v) => add('booking', v.id, v.name || v.category, v, 'vendors'));
  (Array.isArray(e.airportOptions) ? e.airportOptions : []).filter(Boolean)
    .forEach((a, i) => add('airport', 'ap' + i, a.name || a.code, a, 'airportOptions'));
  const gt = e.groundTransport && typeof e.groundTransport === 'object' ? e.groundTransport : {};
  (Array.isArray(gt.providers) ? gt.providers : []).filter(Boolean).forEach((p) => add('ground', p.id, p.name, p, 'groundTransport'));
  if (e.insurance && typeof e.insurance === 'object') add('insurance', 'insurance', e.insurance.name, e.insurance, 'insurance');
  return out;
}

/** How many of the plan's companies have no value for a field ("3 companies still missing a phone"). */
export const missingCount = (list, field) => (list || []).filter((c) => !str(c[field])).length;

/** The event patch that saves one typed value into the record the company lives in. Pure. */
export function contactPatch(event, company, field, value) {
  const e = event || {}; const v = str(value); const c = company || {};
  if (!FIELDS.includes(field)) return {};
  const key = field === 'website' ? 'website' : field;
  if (c.where === 'flights') {
    const f = (e.flights && typeof e.flights === 'object') ? e.flights : {};
    const contacts = (f.contacts && typeof f.contacts === 'object') ? f.contacts : {};
    return { flights: { ...f, contacts: { ...contacts, [c.id]: { ...(contacts[c.id] || {}), [key]: v } } } };
  }
  if (c.where === 'lodging') {
    if (Array.isArray(e.lodging)) { const i = Number(String(c.id).replace('stay', '')) || 0; return { lodging: e.lodging.map((l, j) => (j === i ? { ...l, [key]: v } : l)) }; }
    if (field === 'address') return stayAddressPatch(e, v);    // the cockpit's own writer: it also fills an empty venue address
    const lo = e.lodging || {}; const ct = (lo.contact && typeof lo.contact === 'object') ? lo.contact : {};
    return { lodging: { ...lo, contact: { ...ct, [field === 'website' ? 'url' : field]: v } } };
  }
  if (c.where === 'vendors') return { vendors: (e.vendors || []).map((x) => (x && x.id === c.id ? { ...x, [key]: v } : x)) };
  if (c.where === 'airportOptions') { const i = Number(String(c.id).replace('ap', '')) || 0; return { airportOptions: (e.airportOptions || []).map((a, j) => (j === i ? { ...a, [key]: v } : a)) }; }
  if (c.where === 'insurance') return { insurance: { ...(e.insurance || {}), [key]: v } };
  if (c.where === 'groundTransport') {
    const gt = e.groundTransport || {};
    return { groundTransport: { ...gt, providers: (gt.providers || []).map((p) => (p && p.id === c.id ? { ...p, [key]: v } : p)) } };
  }
  return {};
}

/** The tel:/mailto:/map targets a surface needs, so no surface builds its own. null where the value is blank or malformed. */
export const contactTargets = (c) => ({
  web: /^https?:\/\//i.test(c.website) ? c.website : (c.website && /\./.test(c.website) && !/\s/.test(c.website) ? 'https://' + c.website : null),
  call: c.phone ? phoneHref(c.phone, 'tel') : null,
  email: c.email && !emailProblem(c.email) ? c.email : null,
  map: c.address || null,
});
