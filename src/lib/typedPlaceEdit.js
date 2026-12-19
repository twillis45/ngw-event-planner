// ─── A PLACE TYPED WITHOUT A LOOKUP PICK, ONE RULE (owner-approved invite
// renders, frame 2, 12/4/2026) ───────────────────────────────────────────────
// What hostv2's Venue capture (HostShellV2 saveVenue) did inline for a place the
// host typed and saved without picking a lookup result, moved here so the
// guests kit's in-row fix on Your invite saves it the same way. Both call this;
// neither keeps a copy. A picked address stays in saveVenue (setVenue with the
// pick), because only the shell holds the lookup.
//
//   - a real place has letters and substance, or is a ZIP (not "", "1");
//   - AT HOME, the one address ask reads what she typed with the sentence's
//     reader (townFieldsToPersist, owner 11/24/2026): a full address, a city or a
//     ZIP lands where the sentence puts it, and the place stays her home;
//   - A BARE CITY IS A TOWN, NOT A PLACE (cohesion G4, owner 11/24/2026): only the
//     town (or ZIP) is saved, and the name is asked for later;
//   - anything else is the place's name (setVenue, the one venue write path),
//     with the lookup's town when a pick without a street gave one;
//   - A TYPED ADDRESS KEEPS ITS ZIP (owner 12/3/2026, "every place input pulls
//     its zip"; coordinator 12/4/2026): the whole line stays the name, and a
//     trailing ZIP is kept when a US state comes right before it ("…, Annapolis,
//     MD 21401", "…, Maryland 21401"). cityText's readState is the one
//     "<STATE> <ZIP>" reader (its digits through lib/placeZip); the town is the
//     comma part before the state when it reads as one.
//     "Lot 12345" and "Studio 54" keep no ZIP;
//   - naming the place ends "I'll sort this" (50-host run, 11/16/2026).
// Returns { patch, msg } for the caller's save, or { error } in plain words.
import { venueFor, setVenue, abroadPickFields } from './venueFor';
import { placeZip, addressLineZip } from './placeZip';
import { townFieldsToPersist, bareTownFields, bareTownNote } from './townFieldsToPersist';
import { venueParked, unparkVenuePatch } from './venuePark';
import { readState, parseVenueLocation, parseAnyLocation } from './cityText';

/** The town, state and ZIP at the end of a typed address (cityText's readState, the one reader), or {}. */
function addressTail(v) {
  const hit = readState(v);
  if (!hit || !hit.zip) {
    // A street line whose town ends in a ZIP with no state ("100 Example Ln, Annapolis 21401"): the line
    // itself says it is an address, so the ZIP is kept (placeZip's addressLineZip, the one reader).
    const zip = addressLineZip(v);
    if (zip) return { venueZip: zip };
    // No ZIP: "8100 Example Way, Greenbelt, Md" still says its town and state
    // (parseVenueLocation's strict gate; "Md" reads as MD). A street with no
    // "City, ST" at its end says nothing, and nothing is guessed.
    const parts = v.split(',').map((p) => p.trim());
    const town = parts.length >= 3 ? parseAnyLocation(parts.slice(-2).join(', ')) : null;
    if (town && town.country) return { venueState: '', venueCity: town.city, venueCountry: town.country };
    return town && town.city ? { venueState: town.state, venueCity: town.city } : {};
  }
  const head = v.slice(0, hit.index).replace(/[\s,]+$/, '');
  const last = head.split(',').pop().trim();
  const town = last ? parseVenueLocation(last + ', ' + hit.code) : null;
  return { venueZip: hit.zip, venueState: hit.code, ...(town && town.city ? { venueCity: town.city } : {}) };
}

// ─── AN ADDRESS LINE TYPED WITH NO PICK (owner 12/3/2026: every place input
// saves its ZIP) ─────────────────────────────────────────────────────────────
// The old shell's "Add the address" row and the Space sheet's arrival row edit
// only the place's address. A line picked from the lookup keeps the lookup's
// parts (venueFor addressPickFields); a line typed by hand is saved as typed,
// with the ZIP, state and town read from its end by the same tail as a typed
// place. Nothing is guessed when the line has no "<STATE> <ZIP>".
export function typedAddressFields(typed) {
  const v = String(typed == null ? '' : typed).trim();
  return { venueAddress: v, ...(v ? addressTail(v) : {}) };
}

export const PLACE_PROBLEM = 'Give guests a real place — a name or an address, not just a number.';

/** A real place: letters and substance, or a ZIP. Not "", "1" or stray digits. */
export function isRealPlace(v) {
  const t = String(v || '').trim();
  if (/^\d{5}(-\d{4})?$/.test(t)) return true;
  return t.length >= 3 && /[a-zA-Z]/.test(t) && !/^\d+$/.test(t);
}

// A lookup pick with no street (a hall, a park) keeps its town, state and ZIP as
// fields, not only as words in the place's name; venueAddress stays empty because
// there is no street. A ZIP she typed at the end of her line wins (placeZip).
function streetlessPickFields(pick, typed) {
  if (!pick || String(pick.street || '').trim()) return {};
  const stateHit = readState(pick.stateCode, { position: 'whole' });
  const state = stateHit ? stateHit.code : '';
  const cityName = String(pick.cityName || '').trim();
  const zip = placeZip({ typed, geo: pick });
  return { ...(cityName ? { venueCity: cityName } : {}), ...(state ? { venueState: state } : {}), ...(zip ? { venueZip: zip } : {}) };
}

export function typedPlaceEdit(event, typed, { city = '', pick = null } = {}) {
  const ev = event || {};
  if (!isRealPlace(typed)) return { error: PLACE_PROBLEM };
  const v = String(typed).trim();
  const now = venueFor(ev);
  const homeFields = now.isHome && now.needsCityForWeather ? townFieldsToPersist(v) : null;
  const homeRead = homeFields && (homeFields.venueAddress || homeFields.venueCity || homeFields.venueZip) ? homeFields : null;
  const townOnly = !homeRead ? bareTownFields(v) : null;
  // A pick from outside the US, saved as picked (its line unedited): the place's name and where it is as fields, never a
  // state code. A line she retyped is hers, saved as typed below.
  const abroad = !homeRead && !townOnly && pick && !String(pick.street || '').trim() && pick.countryCode && v === String(pick.line || '').trim()
    ? abroadPickFields(pick) : null;
  const named = !homeRead && !townOnly ? setVenue(ev, { name: abroad ? String(pick.name || '') : v, locationText: abroad ? '' : city }) : null;
  const patch = homeRead || townOnly || (abroad ? { ...named, ...abroad } : { ...named, ...streetlessPickFields(pick, v), ...addressTail(v) });
  const after = venueFor({ ...ev, ...patch });
  const msg = townOnly ? bareTownNote(townOnly)
    : (after.address && !after.zip ? 'Saved as typed — we couldn’t find the ZIP.' : 'Venue on the plan — invites, maps, and the rain note now carry it.');
  return { patch: { ...patch, ...(venueParked(ev) ? unparkVenuePatch(ev) : {}) }, msg };
}
