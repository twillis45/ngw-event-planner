// ─── venueRead — a venue's own website, read for its public facts, and OFFERED (owner 12/15/2026: "find nizuc.com") ──
//
// The host pastes a link; the server reads that one page (backend POST /api/venue/read, every SSRF guard there) and
// returns a name, an address, a phone and an email as the page states them. Nothing here writes. The facts become the
// venue only when the host confirms, and then through the ONE venue writer (setVenue / typedPlaceEdit), exactly as a
// picked address does, so the status, the location essential, the hero, the brief and the weather read one record.
//
//   - a phone or email from the venue's own page is shown with its source ("from nizuc.com") and kept with it
//     (venueContactFrom); it is never added to the company directory (companyContacts is verified phones only);
//   - a number is never reshaped, guessed or completed; tel: comes only from the shared phoneHref;
//   - a page that gave no address gives no town: nothing is inferred from a name.
import { countryCodeOf, countryName } from './abroadPlace';
import { readState } from './cityText';
import { phoneHref } from './contactFormat';
import { setVenue } from './venueFor';
import { typedPlaceEdit, typedAddressFields } from './typedPlaceEdit';
import { zip5 } from './placeZip';
import { authedFetch, isSignedIn } from './apiAuth';

export const NOTHING_FOUND = 'We couldn’t read that page. Type the venue instead.';
const SAYS = {
  off: 'Reading a website isn’t switched on here. Type the venue instead.',
  offline: 'We couldn’t reach the app just now. Type the venue instead.',
  slow: 'That site took too long to answer. Type the venue instead.',
  link: 'That needs to be a full link to the venue’s website. Type the venue instead.',
  signedOut: 'Sign in to read a venue’s website. Type the venue instead.',
};
const TLDS = 'com|net|org|edu|gov|info|biz|co|io|us|mx|ca|uk|es|fr|it|de|pt|gr|travel|events|wedding|hotel|hotels|resort|club|life|online|site|app|me|tv|cr|do|jm|bs|aw|br|ar|au|nz|jp';
const SITE = new RegExp('^(?:https?://)?(?:[a-z0-9-]+\\.)+(?:' + TLDS + ')(?::\\d+)?(?:[/?#]\\S*)?$', 'i');

/** Does this text read as a website, not a place's name or a street? A scheme or "www." or a common ending is required. */
export function looksLikeWebsite(text) {
  const t = String(text == null ? '' : text).trim();
  if (!t || /\s/.test(t) || /^[a-z][a-z0-9+.-]*:(?!\/\/)/i.test(t) || /^(?!https?:)[a-z][a-z0-9+.-]*:\/\//i.test(t)) return false;
  return SITE.test(t);
}

/** Ask the server to read one page. Writes nothing. → { ok:true, facts } | { ok:false, reason } */
export async function readVenueSite(link, { base = process.env.REACT_APP_API_BASE_URL, fetchImpl, timeoutMs = 8000 } = {}) {
  if (!looksLikeWebsite(link)) return { ok: false, reason: SAYS.link };
  if (!base) return { ok: false, reason: SAYS.off };
  const url = /^https?:\/\//i.test(String(link).trim()) ? String(link).trim() : 'https://' + String(link).trim();
  // The server reads pages for signed-in hosts only (owner, 12/19/2026): signed out, no request is made; signed in, the
  // ONE account fetch sends the token and renews it once on a 401.
  const f = fetchImpl || (typeof fetch === 'function' ? authedFetch : null);
  if (!f) return { ok: false, reason: SAYS.offline };
  if (!(await isSignedIn())) return { ok: false, reason: SAYS.signedOut };
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await f(`${base}/api/venue/read`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }), ...(ctl ? { signal: ctl.signal } : {}),
    });
    const body = await res.json().catch(() => null);
    if (res.status === 401) return { ok: false, reason: SAYS.signedOut };
    if (!res.ok) {
      const d = body && typeof body.detail === 'string' ? body.detail : '';
      return { ok: false, reason: d ? `${d} Type the venue instead.` : NOTHING_FOUND };
    }
    if (!body || typeof body !== 'object' || !Array.isArray(body.found) || body.found.length === 0) return { ok: false, reason: NOTHING_FOUND };
    return { ok: true, facts: body };
  } catch (err) {
    const timedOut = err && (err.name === 'AbortError' || String(err).includes('aborted'));
    return { ok: false, reason: timedOut ? SAYS.slow : SAYS.offline };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const str = (v) => String(v == null ? '' : v).trim();
// What a page may hand us (the server checks the same shapes; this is the second check). A plain address and a plain number only.
const PLAIN_EMAIL = /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const PLAIN_PHONE = /^[+(]?[0-9][0-9 ()./-]{5,24}[0-9](?:\s?(?:ext\.?|x)\s?[0-9]{1,5})?$/i;
const plainEmail = (v) => (PLAIN_EMAIL.test(str(v)) ? str(v) : '');
const plainPhone = (v) => (PLAIN_PHONE.test(str(v)) ? str(v) : '');

/** The facts as a lookup suggestion (the shape addressSuggest returns), so a confirmed read saves like a picked address. */
function sitePick(f) {
  const cc = countryCodeOf(f.country);
  const abroad = !!cc && cc !== 'US';
  const stateCode = abroad ? '' : ((readState(f.region, { position: 'whole' }) || {}).code || '');
  const countryText = abroad ? (countryName(cc) || str(f.country)) : (cc === 'US' ? '' : str(f.country));
  const cityName = str(f.city);
  const tail = abroad
    ? [cityName, str(f.region), countryText]
    : [cityName && stateCode ? `${cityName}, ${stateCode}` : (cityName || str(f.region)), zip5(f.postcode), countryText];
  const line = [str(f.name), str(f.street), ...tail].filter(Boolean).join(abroad ? ', ' : ', ').replace(/, (\d{5})(?=,|$)/, ' $1');
  return {
    label: line, line, name: str(f.name), street: str(f.street), cityName, stateCode, zip: abroad ? '' : zip5(f.postcode),
    city: cityName + (str(f.region) ? ', ' + str(f.region) : ''), lat: null, lon: null,
    ...(abroad ? { countryCode: cc, countryName: countryText, region: str(f.region), postcode: str(f.postcode) } : {}),
  };
}

/** What the confirm card shows. The address is composed from the page's own parts, or is its one line as written. */
export function siteSummary(f) {
  const pick = sitePick(f);
  const parts = [pick.street, pick.cityName, pick.region || (pick.stateCode ? '' : str(f.region)), pick.countryName].filter(Boolean);
  const structured = pick.street || pick.cityName;
  const address = structured
    ? (pick.countryCode ? parts.join(', ') : [pick.street, [pick.cityName, pick.stateCode].filter(Boolean).join(', ') + (pick.zip ? ' ' + pick.zip : '')].filter((x) => str(x)).join(', '))
    : str(f.addressText);
  return { name: str(f.name), address, phone: plainPhone(f.phone), phoneHref: plainPhone(f.phone) ? phoneHref(f.phone, 'tel') : null, email: plainEmail(f.email), source: str(f.sourceHost) };
}

/**
 * The venue the facts make, or null when they hold no name and no place. { patch, msg } for the caller's save.
 * `phone` is a number the host typed herself when the page gave none: it carries no site as its source.
 */
export function venuePatchFromSite(event, f, { phone = '', website = '' } = {}) {
  const name = str(f.name);
  const pick = sitePick(f);
  if (!name && !pick.street && !pick.cityName && !str(f.addressText)) return null;
  let patch;
  if (pick.street) patch = setVenue(event, { resolved: pick, typed: pick.line });
  else if (pick.cityName) patch = typedPlaceEdit(event, pick.line, { city: pick.city, pick }).patch;
  else if (str(f.addressText)) patch = { ...setVenue(event, { name }), ...typedAddressFields(f.addressText) };
  else patch = setVenue(event, { name });
  const fromPage = plainPhone(f.phone), typed = str(phone), mail = plainEmail(f.email);
  const contact = {
    ...(fromPage || typed ? { venuePhone: fromPage || typed } : {}),
    ...(mail ? { venueEmail: mail } : {}),
    venueContactFrom: fromPage || mail ? str(f.sourceHost) : '',
    ...(str(website) ? { venueWebsite: str(website) } : {}),   // the link she pasted (G6-C4)
  };
  return { patch: { ...patch, ...contact }, msg: `Venue on the plan, read from ${str(f.sourceHost) || 'the page'}.` };
}
