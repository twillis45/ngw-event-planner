// ─── placeZip — THE ONE ZIP READER (owner, 12/3/2026) ────────────────────────
//
// "Every geocoding search input should pull the zip ... make a single source
// function for everywhere else." Every place input, every lookup shape and
// every typed line gets its ZIP here and nowhere else.
//
// The rules, in order:
//   1. A ZIP the host typed at the end of her line wins (venueFor, 11/21/2026):
//      she knows her ZIP better than the lookup does.
//   2. Else the postcode the lookup returned: OpenStreetMap Nominatim
//      ({ address: { postcode, country_code } }), Google Places
//      ({ address_components: [...postal_code...] }) or a flat suggestion
//      ({ zip | postcode, country }).
//   3. Else ''. A city alone never yields a ZIP, and nothing is guessed.
//
// A ZIP is five digits; ZIP+4 is read as its five. A postcode from outside the
// US is not a ZIP, even when it happens to be five digits (Berlin's 10115).
//
// PURE: no imports, no I/O. Safe to call from cityText and the knowledge layer.

const WHOLE_ZIP = /^(\d{5})(?:[-\s]?\d{4})?$/;
// Five digits at the end of a line, after a space or comma, with ZIP+4 allowed.
const TRAILING_ZIP = /(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$/;

/** The five digits of a whole ZIP or ZIP+4, or ''. "Annapolis, MD 21401" is not whole. */
export function zip5(s) {
  const m = WHOLE_ZIP.exec(String(s == null ? '' : s).trim());
  return m ? m[1] : '';
}

/** A ZIP typed at the end of a line, or ''. A bare ZIP counts; a house number alone never does. */
function typedZip(typed) {
  const t = String(typed == null ? '' : typed).trim();
  if (!t) return '';
  const whole = zip5(t);
  if (whole) return whole;
  const m = TRAILING_ZIP.exec(t);
  // Letters before it: "Annapolis, MD 21401", never "12345" leading "12345 Elm St".
  return m && /[a-z]/i.test(t.slice(0, m.index)) ? m[1] : '';
}

/**
 * The ZIP at the end of a typed ADDRESS LINE that names no state ("100 Example Ln, Annapolis 21401",
 * "100 Example Ln, Annapolis, 21401"), or ''. The line says it is an address by a part that opens with a house
 * number and a street word, then a last part that is the town and its ZIP, or the ZIP alone. Without that
 * street part five trailing digits could be a venue's name or a lot number ("Hangar Annapolis 21401",
 * "Lot 12345", "12345 Elm St" read none). A line with a state before its ZIP is cityText's readState.
 */
export function addressLineZip(typed) {
  const parts = String(typed == null ? '' : typed).split(',').map((p) => p.trim());
  if (parts.length < 2 || !parts.slice(0, -1).some((p) => /^\d+[a-z]?\s+[a-z]/i.test(p))) return '';
  return typedZip(parts[parts.length - 1]);
}

// A postcode field may hold several ("21401;21403", OpenStreetMap's own way of
// saying one place spans two): the first valid ZIP is the one kept.
const firstZip5 = (v) => String(v == null ? '' : v).split(/[;,/]/).map(zip5).find(Boolean) || '';

const isUS = (c) => c == null || c === '' || /^(us|usa|united states)$/i.test(String(c).trim());

/** The postcode a lookup result carries, read from the shape it came in. */
function geoZip(geo) {
  if (!geo || typeof geo !== 'object') return '';
  if (Array.isArray(geo.address_components)) {
    const comp = (type) => geo.address_components.find((c) => c && Array.isArray(c.types) && c.types.includes(type));
    const country = comp('country');
    if (!isUS(country && country.short_name)) return '';
    const postal = comp('postal_code');
    return zip5(postal && (postal.long_name || postal.short_name));
  }
  if (geo.address && typeof geo.address === 'object') {
    if (!isUS(geo.address.country_code)) return '';
    return firstZip5(geo.address.postcode);
  }
  if (!isUS(geo.country != null ? geo.country : geo.countryCode)) return '';
  return firstZip5(geo.zip != null && geo.zip !== '' ? geo.zip : geo.postcode);
}

/**
 * The 5-digit US ZIP for a place, or ''.
 * @param {object} o
 * @param {string} [o.typed] the line the host typed; a ZIP at its end wins
 * @param {object} [o.geo]   a lookup result (Nominatim, Google, or flat)
 */
export function placeZip({ typed = '', geo = null } = {}) {
  return typedZip(typed) || geoZip(geo);
}
