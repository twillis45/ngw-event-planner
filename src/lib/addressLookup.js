// ─── An address lookup that fails says so (owner report, 12/7/2026) ──────────
// "Some venue geo search outputs aren't showing." The browser asks OpenStreetMap
// Nominatim directly. A 429 (too many requests) or an HTML error page used to
// read as "no results", so the host saw nothing and was never told. These three
// are the shell's one reading of that lookup, shared by the venue capture and
// every AddressField.
import { nominatimToSuggestion, preferState } from './addressSuggest';

/** Shown, calmly, where the list would be, when the lookup itself failed. */
export const LOOKUP_FAILED = 'We couldn’t look that up. Type the address and we’ll save it as typed.';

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
