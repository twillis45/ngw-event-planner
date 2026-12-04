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
//     trailing ZIP is kept when a US state typed in capitals comes right before
//     it ("…, Annapolis, MD 21401"). The ZIP is read by lib/placeZip, the one ZIP
//     reader; the town is the comma part before the state when it reads as one.
//     "Lot 12345" and "Studio 54" keep no ZIP;
//   - naming the place ends "I'll sort this" (50-host run, 11/16/2026).
// Returns { patch, msg } for the caller's save, or { error } in plain words.
import { venueFor, setVenue } from './venueFor';
import { townFieldsToPersist, bareTownFields, bareTownNote } from './townFieldsToPersist';
import { venueParked, unparkVenuePatch } from './venuePark';
import { placeZip } from './placeZip';
import { isUsStateAbbr, parseVenueLocation } from './cityText';

// "…, ST 12345" or "… ST 12345-6789" at the end of the line.
const STATE_ZIP_TAIL = /(?:^|[\s,])([A-Z]{2})[\s,]+\d{5}(?:-\d{4})?\s*$/;

/** The town, state and ZIP at the end of a typed address, or null. */
function addressTail(v) {
  const m = STATE_ZIP_TAIL.exec(v);
  if (!m || !isUsStateAbbr(m[1])) return null;
  const zip = placeZip({ typed: v });
  if (!zip) return null;
  const head = v.slice(0, m.index).replace(/[\s,]+$/, '');
  const last = head.split(',').pop().trim();
  const town = last ? parseVenueLocation(last + ', ' + m[1]) : null;
  return { venueZip: zip, venueState: m[1], ...(town && town.city ? { venueCity: town.city } : {}) };
}

export const PLACE_PROBLEM = 'Give guests a real place — a name or an address, not just a number.';

/** A real place: letters and substance, or a ZIP. Not "", "1" or stray digits. */
export function isRealPlace(v) {
  const t = String(v || '').trim();
  if (/^\d{5}(-\d{4})?$/.test(t)) return true;
  return t.length >= 3 && /[a-zA-Z]/.test(t) && !/^\d+$/.test(t);
}

export function typedPlaceEdit(event, typed, { city = '' } = {}) {
  const ev = event || {};
  if (!isRealPlace(typed)) return { error: PLACE_PROBLEM };
  const v = String(typed).trim();
  const now = venueFor(ev);
  const homeFields = now.isHome && now.needsCityForWeather ? townFieldsToPersist(v) : null;
  const homeRead = homeFields && (homeFields.venueAddress || homeFields.venueCity || homeFields.venueZip) ? homeFields : null;
  const townOnly = !homeRead ? bareTownFields(v) : null;
  const named = !homeRead && !townOnly ? setVenue(ev, { name: v, locationText: city }) : null;
  const tail = named ? addressTail(v) : null;
  const patch = homeRead || townOnly || (tail ? { ...named, ...tail } : named);
  const after = venueFor({ ...ev, ...patch });
  const msg = townOnly ? bareTownNote(townOnly)
    : (after.address && !after.zip ? 'Saved as typed — we couldn’t find the ZIP.' : 'Venue on the plan — invites, maps, and the rain note now carry it.');
  return { patch: { ...patch, ...(venueParked(ev) ? unparkVenuePatch(ev) : {}) }, msg };
}
