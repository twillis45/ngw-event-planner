// ─── An address lookup that fails says so (owner report, 12/7/2026) ──────────
// "Some venue geo search outputs aren't showing." The browser asks OpenStreetMap
// Nominatim directly. A 429 (too many requests) or an HTML error page used to
// read as "no results", so the host saw nothing and was never told. These three
// are the shell's one reading of that lookup, shared by the venue capture and
// every AddressField.
import { nominatimToSuggestion, preferState, withZip } from './addressSuggest';
import { placeZip } from './placeZip';

/** Shown, calmly, where the list would be, when the lookup itself failed. */
export const LOOKUP_FAILED = 'We couldn’t look that up. Type the address and we’ll save it as typed.';
/** Shown there when the lookup answered and found nothing. */
export const LOOKUP_EMPTY = 'No match on the map yet. Add the town, or Save keeps it as you typed it.';

/**
 * The suggestions in a Nominatim response, or a throw when the response is not
 * an answer (not ok, or not a list). An honest empty list returns [].
 */
export async function nominatimSuggestions(res, state) {
  if (!res || !res.ok) throw new Error('lookup failed: ' + (res && res.status));
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('lookup failed: not a list');
  // The host's state first (lib/addressSuggest): "Pasadena" otherwise offers
  // California to a host planning in Maryland.
  return preferState(rows.map(nominatimToSuggestion), state);
}

/**
 * A counter for one input's requests. A slower, earlier response must not
 * overwrite a newer list: take `next()` when a request starts, and apply its
 * answer only while `isLatest(id)` still holds.
 */
export function latestOnly() {
  let n = 0;
  return { next: () => ++n, isLatest: (id) => id === n };
}

// ─── A pick with no postcode asks once (owner, 12/17/2026) ───────────────────
// A search result Nominatim returned with no postcode makes ONE /reverse call
// from its own coordinates, and keeps the postcode that comes back, read by
// placeZip like every other ZIP (a non-US postcode is not a ZIP; nothing is
// guessed). Only a PICK can ask: a typed address never reaches here. A pick
// that has its postcode, has no coordinates, or gets no answer (a 429, an
// error page, no network, no postcode, slower than the timeout) comes back as
// the very same object, and the host sees nothing. Google Places picks have no
// coordinates and are not touched here (owner decision pending on billing).
//
// Nominatim's policy is one request a second: a /reverse waits out whatever is
// left of the second since the last request this page made to it. The search
// notes its calls with noteNominatimCall (the shell's lookupAddresses).
export const REVERSE_GAP_MS = 1000;
export const REVERSE_TIMEOUT_MS = 4000;
const REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18';
const gate = { lastAt: 0 };
/** Record that a request went to Nominatim now, so a /reverse after it keeps the one-a-second gap. */
export function noteNominatimCall(state = gate, now = Date.now) { state.lastAt = now(); }

/** Wait out what is left of the second since the last request, and take the slot (two askers never share one). */
export async function nominatimTurn({ now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), state = gate } = {}) {
  const wait = state.lastAt + REVERSE_GAP_MS - now();
  state.lastAt = now() + Math.max(0, wait);
  if (wait > 0) await sleep(wait);
}

/**
 * The pick with the postcode Nominatim's /reverse gave its coordinates, or the
 * pick itself when it has one already or nothing came back. Never throws.
 * `fetchImpl`, `now`, `sleep`, `state` and `timeoutMs` are for tests.
 */
export async function pickWithZip(pick, { fetchImpl, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), state = gate, timeoutMs = REVERSE_TIMEOUT_MS } = {}) {
  if (!pick || pick.zip) return pick;
  if (pick.lat == null || pick.lon == null || !Number.isFinite(Number(pick.lat)) || !Number.isFinite(Number(pick.lon))) return pick;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  try {
    await nominatimTurn({ now, sleep, state });
    noteNominatimCall(state, now);
    const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!doFetch) return pick;
    const url = REVERSE_URL + '&lat=' + encodeURIComponent(pick.lat) + '&lon=' + encodeURIComponent(pick.lon);
    const timedOut = new Promise((_r, rej) => { timer = setTimeout(() => { if (ctl) ctl.abort(); rej(new Error('reverse timed out')); }, timeoutMs); });
    const res = await Promise.race([doFetch(url, ctl ? { signal: ctl.signal } : undefined), timedOut]);
    if (!res || !res.ok) return pick;
    const zip = placeZip({ geo: await Promise.race([res.json(), timedOut]) });
    return zip ? withZip(pick, zip) : pick;
  } catch { return pick; } finally { clearTimeout(timer); }
}
