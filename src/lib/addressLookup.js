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
/** Shown, and read out, from Find until the answer lands. */
export const LOOKUP_SEARCHING = 'Searching…';
/** Shown there when the lookup answered and found nothing. */
export const LOOKUP_EMPTY = 'No match on the map yet. Add the town, or Save keeps it as you typed it.';

/**
 * The suggestions in a Nominatim response, or a throw when the response is not
 * an answer (not ok, or not a list). An honest empty list returns [].
 */
async function rowsOf(res) {
  if (!res || !res.ok) throw Object.assign(new Error('lookup failed: ' + (res && res.status)), { status: res && res.status });
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error('lookup failed: not a list');
  return rows;
}
// The host's state first (lib/addressSuggest): "Pasadena" otherwise offers California to a host planning in Maryland.
const suggest = (rows, state) => preferState(rows.map(nominatimToSuggestion), state);
export async function nominatimSuggestions(res, state) { return suggest(await rowsOf(res), state); }

// No request waits for ever: past the limit it is aborted and counted as failed.
export const REQUEST_TIMEOUT_MS = 4000;
export async function within(ms, run) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const late = new Promise((_r, rej) => { timer = setTimeout(() => { if (ctl) ctl.abort(); rej(new Error('lookup timed out')); }, ms); });
  try { return await Promise.race([run(ctl ? ctl.signal : undefined), late]); } finally { clearTimeout(timer); }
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
// left of the second since the last request this page made to it. Every request,
// search and /reverse, takes its turn from nominatimTurn, which books the slot.
export const REVERSE_GAP_MS = 1000;
const REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18';
const gate = { lastAt: 0 };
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
export async function pickWithZip(pick, { fetchImpl, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), state = gate, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  if (!pick || pick.zip) return pick;
  if (pick.lat == null || pick.lon == null || !Number.isFinite(Number(pick.lat)) || !Number.isFinite(Number(pick.lon))) return pick;
  try {
    await nominatimTurn({ now, sleep, state });
    const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!doFetch) return pick;
    const url = REVERSE_URL + '&lat=' + encodeURIComponent(pick.lat) + '&lon=' + encodeURIComponent(pick.lon);
    const zip = await within(timeoutMs, async (signal) => {
      const res = await doFetch(url, signal ? { signal } : undefined);
      return res && res.ok ? placeZip({ geo: await res.json() }) : '';
    });
    return zip ? withZip(pick, zip) : pick;
  } catch { return pick; }
}

// ─── A short name is found in the event's town (owner report, 12/30/2026) ───
// "Hamilton", event town Washington, DC, did not find The Hamilton: asked bare, the search answers with counties. So
// when the event says its town, the town is searched first (its box, looked up once), and a name the town answers no
// same-named place for is asked again with "The " in front. Those rows lead; the wider search follows only when the
// town has no place of that name. Answers are kept for the session, and a 429 ends the search (the service's policy).
export const SEARCH_LIMIT = 5;
const SEARCH_URL = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=' + SEARCH_LIMIT;
const US_ONLY = '&countrycodes=us';
const answers = new Map();   // request -> its rows, for the session. A failed ask is not kept.

const bare = (name) => String(name || '').trim().replace(/^the\s+/i, '').toLowerCase();
const placeKey = (s) => [s.line, s.lat, s.lon].join('|');   // the line that would be saved, and where it is
const once = (sugs) => [...new Map(sugs.map((s) => [placeKey(s), s])).values()];

const sameAs = (q) => (s) => bare(s.name) === bare(q);

async function searchTown(q, town, { read, state }) {
  const rows = await read('&q=' + encodeURIComponent(town.q) + (town.abroad ? '' : US_ONLY));
  const b = rows[0] && rows[0].boundingbox;   // [south, north, west, east]
  if (!Array.isArray(b) || b.length !== 4) return [];
  const box = [b[2], b[1], b[3], b[0]].join(',');
  const inBox = async (name) => suggest(await read('&viewbox=' + box + '&bounded=1&q=' + encodeURIComponent(name)), state);
  let found = await inBox(q);
  // A name only: a street (it has a number) and a name already opening "The" are asked as typed.
  if (!/\d/.test(q) && !/^the\s/i.test(q) && !found.some(sameAs(q))) {
    try { found = [...await inBox('The ' + q), ...found]; } catch { /* the bare answers stand */ }
  }
  return once([...found.filter(sameAs(q)), ...found]).slice(0, SEARCH_LIMIT);
}

/**
 * The one OpenStreetMap search every address input makes, only when asked (Find or Enter). Throws when nothing could be
 * looked up. `town` and `state` (the US code) are what the event already holds; `alive` says whether the answer is still
 * wanted: once it is not, nothing more is sent. `fetchImpl`, `cache`, `pace` (nominatimTurn's) and `timeoutMs` are for tests.
 */
export async function findPlaces(query, { town, state, alive = () => true, fetchImpl, cache = answers, pace = {}, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const words = String(query || '').trim();
  let told = false;   // the service answered 429: this search sends nothing more
  const read = async (params) => {
    const key = params.toLowerCase();
    if (cache.has(key)) return cache.get(key);
    const stillWanted = () => { if (told || !alive()) throw Object.assign(new Error('lookup stopped'), { status: told ? 429 : undefined }); };
    stillWanted();
    await nominatimTurn(pace);   // one request a second, every ask and /reverse included
    stillWanted();
    try {
      const rows = await within(timeoutMs, async (signal) => rowsOf(await (fetchImpl || fetch)(SEARCH_URL + params, signal ? { signal } : undefined)));
      cache.set(key, rows);
      return rows;
    } catch (e) { if (e.status === 429) told = true; throw e; }
  };
  const near = town ? await searchTown(words, town, { read, state }).catch(() => []) : [];
  if (near.some(sameAs(words))) return near;
  const q = '&q=' + encodeURIComponent(words);
  try {
    // US first; when the US has nothing, the world (owner 12/10: "Nizuc", a resort in Mexico, found nothing).
    const us = suggest(await read(q + US_ONLY), state);
    return once([...near, ...(us.length ? us : suggest(await read(q), state))]);
  } catch (e) {
    if (near.length) return near;
    throw e;
  }
}
