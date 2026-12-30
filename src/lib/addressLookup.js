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
// notes its calls with noteNominatimCall (findPlaces below).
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

// ─── A short name is found in the event's town (owner report, 12/30/2026) ───
// "Hamilton", event town Washington, DC, did not find The Hamilton: asked bare, the search answers with counties. So
// when the event says its town, the town is searched first (its box, looked up once), and a name the town answers no
// same-named place for is asked again with "The " in front. Those rows lead; the wider search follows, as it was.
export const SEARCH_LIMIT = 5;
const SEARCH_URL = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=' + SEARCH_LIMIT;
const US_ONLY = '&countrycodes=us';
const townBoxes = new Map();   // town query -> its viewbox, or '' when the map has none. A failed ask is not kept.

const bare = (name) => String(name || '').trim().replace(/^the\s+/i, '').toLowerCase();
const placeKey = (s) => [s.line, s.lat, s.lon].join('|');   // the line that would be saved, and where it is
const once = (sugs) => [...new Map(sugs.map((s) => [placeKey(s), s])).values()];

async function searchTown(q, town, { ask, read, boxes }) {
  if (!boxes.has(town.q)) {
    const rows = await read('&q=' + encodeURIComponent(town.q) + (town.abroad ? '' : US_ONLY));
    const b = rows[0] && rows[0].boundingbox;   // [south, north, west, east]
    boxes.set(town.q, Array.isArray(b) && b.length === 4 ? [b[2], b[1], b[3], b[0]].join(',') : '');
  }
  const box = boxes.get(town.q);
  if (!box) return [];
  const inBox = (name) => ask('&viewbox=' + box + '&bounded=1&q=' + encodeURIComponent(name));
  let found = await inBox(q);
  const same = (s) => bare(s.name) === bare(q);
  // A name only: a street (it has a number) and a name already opening "The" are asked as typed.
  if (!/\d/.test(q) && !/^the\s/i.test(q) && !found.some(same)) {
    try { found = [...await inBox('The ' + q), ...found]; } catch { /* the bare answers stand */ }
  }
  return once([...found.filter(same), ...found]).slice(0, SEARCH_LIMIT);
}

/**
 * The one OpenStreetMap search every address input makes, only when asked (Find or Enter). Throws when nothing could be
 * looked up. `town` and `state` are what the event already holds; `fetchImpl`, `boxes` and `pace` are for tests.
 */
export async function findPlaces(query, { town, state, fetchImpl, boxes = townBoxes, pace = {} } = {}) {   // state: the US code; pace: nominatimTurn's
  // Nominatim's one request a second, every ask included; a /reverse after a pick keeps it too.
  const get = async (params) => {
    await nominatimTurn(pace);
    noteNominatimCall(pace.state, pace.now);
    return (fetchImpl || fetch)(SEARCH_URL + params);
  };
  const ask = async (params) => nominatimSuggestions(await get(params), state);
  const read = async (params) => {
    const res = await get(params);
    if (!res || !res.ok) throw new Error('lookup failed: ' + (res && res.status));
    return res.json();
  };
  const near = town ? await searchTown(query, town, { ask, read, boxes }).catch(() => []) : [];
  const q = '&q=' + encodeURIComponent(query);
  try {
    // US first; when the US has nothing, the world (owner 12/10: "Nizuc", a resort in Mexico, found nothing).
    const us = await ask(q + US_ONLY);
    return once([...near, ...(us.length ? us : await ask(q))]);
  } catch (e) {
    if (near.length) return near;
    throw e;
  }
}
