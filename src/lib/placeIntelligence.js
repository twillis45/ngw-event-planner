// ─── Place Intelligence (LOCATION-VENUE-1) ────────────────────────────────────
// ONE Place Core, two questions:
//   Location Intelligence — "what does this place change about the event plan?"
//   Venue Intelligence    — "what must be confirmed with this venue before event day?"
// (Intelligence Engine Doctrine §10 — never two competing place engines.)
//
// Deterministic rules over EXISTING event fields only — no maps, no geocoding,
// no invented parking/backup/access/venue-rule facts. Every section is one of
// handled / needs / risk / na, and na (not-applicable) is SUPPRESSED work,
// never a failure: at-home events aren't punished for venue-only fields,
// vendorless events aren't punished for load-in gaps.
//
// This helper is the single source for the Event Details "Location check"
// card. It does not compute readiness scores — whole-event readiness stays
// with wholeEventReadinessScore (PROGRESS doctrine). Counts, not percentages.

import { vendorKind } from './vendorKinds';
import { rainPlanStatus, RAIN_PLAN_TARGET, isLikelyOutdoor } from './weather';
import { guestSafeText } from './guestFacing';
import { venueFor, formatVenueAddress, OUTDOOR_PLACE_KINDS } from './venueFor';
import { bookedVendorIn } from './workstreams';
import { ASK_KINDS } from './heroAsk';

export const PLACE_STATES = {
  HANDLED: 'handled',
  NEEDS: 'needs',
  RISK: 'risk',
  NA: 'na',
};

// Deep-link targets — every CTA this engine emits lands on a real anchor in
// the Event Details tab (same id-wrapper pattern as rain-plan / event-date).
// Renaming an anchor in App.js without updating this map breaks the deep
// link, which the placeIntelligence tests pin.
export const PLACE_TARGETS = {
  venue:   { tab: 'Event Details', focusField: 'event-venue' },
  parking: { tab: 'Event Details', focusField: 'parking-notes' },
  loadIn:  { tab: 'Event Details', focusField: 'loadin-notes' },
  rain:    RAIN_PLAN_TARGET, // one rain target, shared with lib/weather.js
  contact: { tab: 'Event Details', focusField: 'venue-contact' },
  rules:   { tab: 'Event Details', focusField: 'house-rules' },
};

const has = (v) => !!String(v || '').trim();

// Event types that usually happen outside. ONE list: startTime and
// phaseProgress each carried an identical private copy until 11/18/2026.
// Whole words (11/20/2026): a bare "day party" made every Holiday Party an
// outdoor event, so a party at home was told to add a rain backup.
export const OUTDOOR_TYPE = /\b(?:cookout|bbq|barbecue|fish fry|crab feast|crawfish|boil|picnic|day party|block party|tailgate|luau|beach|garden party|graduation|juneteenth|family reunion|reunion)\b/i;

// An outdoor kind of place (a park, a beach, a yard), as venueFor reads it: the
// one kind reader, not `vf.kind`, which is only home or venue.
const kindIsOutdoor = (vf) => OUTDOOR_PLACE_KINDS.includes(vf.placeKind);

// What to ask a place about, by the kind of place the one reader says it is
// (NYE-25 #11: a restaurant's room is about the room fee, the minimum, the
// deposit and when the room ends). Words only: the answer is saved in the same
// house-rules note as any venue's. A kind with no entry gets the general ask.
const RULES_ASK = Object.freeze({
  restaurant: 'Ask the restaurant about the room fee, the minimum spend, the deposit, and when the room ends.',
});

// ─── THE APP'S OWN GUESS, AS A PROPOSAL (owner, 11/18/2026: DIFM) ────────────
// "Don't remove how we infer that it's outside. Should be part of DIFM." The
// inference is offered to the host with its reason and accepted in one tap;
// nothing is stored until she does. null once she has answered, or when
// nothing about the event sounds outdoor.
export function outdoorsGuess(event = {}) {
  if (!event || event.indoorOutdoor) return null;
  const vf = venueFor(event);
  if (kindIsOutdoor(vf)) return { guess: 'outdoor', because: `from the name “${vf.name}”` };
  if (vf.name && isLikelyOutdoor(vf.name, '')) return { guess: 'outdoor', because: `from the name “${vf.name}”` };
  if (isLikelyOutdoor('', event.notes || '')) return { guess: 'outdoor', because: 'from your notes' };
  const type = String(event.type || '').trim();
  if (OUTDOOR_TYPE.test(type)) return { guess: 'outdoor', because: `${/^the\s/i.test(type) ? type.replace(/^the\s+/i, 'a ').toLowerCase() : 'a ' + type.toLowerCase()} usually is` };
  return null;
}

// ─── IS ANY OF IT OUTSIDE? — ONCE (11/18/2026) ───────────────────────────────
// The place checks' own outdoors rule, published so the day-of list asks the
// same question instead of depending on which playbook was authored with a
// weather row (6 of 46 were). Existing fields only: an outdoor venue kind, the
// host's indoor/outdoor answer, or an outdoor word in the venue name or notes.
export function placeIsOutdoors(event = {}) {
  const vf = venueFor(event || {});
  // The host's own answer outranks what the name says: "Indoors" at "The Garden Room" is indoors.
  return event.indoorOutdoor === 'outdoor'
    || event.indoorOutdoor === 'both'
    || (!event.indoorOutdoor && (kindIsOutdoor(vf) || isLikelyOutdoor(vf.name, event.notes || '')));
}

// MAY ANY OF IT BE OUTSIDE? (owner, 11/26/2026: "Yes rain backup"). What asks
// for a rain backup the day before: the place says outdoors, or nothing answers
// the question yet and the app's own guess (outdoorsGuess) says outdoors. The
// host's answer wins: an event marked indoor never asks.
export function mayBeOutdoors(event = {}) {
  return placeIsOutdoors(event) || !!outdoorsGuess(event);
}

// HELD OUTSIDE, FOR THUNDER AND COLD (review w3-b6 rounds 2 and 3). Her answer wins. A restaurant, hotel, hall, office,
// courthouse or bar is indoors unless its name or her notes name a space outside. Not "garden" alone ("Olive Garden"), and a
// park, beach or lake only where the name ends in it ("Town Hall Park", never "Park Hyatt"). Other places: mayBeOutdoors.
const INDOOR_ROOMS = Object.freeze(['restaurant', 'hotel', 'hall', 'office', 'courthouse', 'bar']);
const SPACE_OUTSIDE = /\b(outdoors?|outside(?! (food|drinks?|alcohol|catering|caterers?|vendors?|cake|decor))|patio|terrace|rooftop|lawn|(back ?|court)?yard(?! games)|(roof|pool|the) ?deck(?! of)|beer garden|estate grounds|poolside|gazebo|tent)\b/i;
const SITE_NAMED = /\b(park|beach|lake|lakeside|riverside|pavilion|pool|courthouse steps)\s*$/i;
const SITE_NOTED = /\b(in|at|on) the (park|beach|lake)\b/i;
const NEGATED = /\b(no|not|without)( an?| the| any)? (outdoors?|outside|patio|terrace|rooftop|lawn|yard|courtyard)\b/gi;
const roomSaysOutside = (name, notes) => [name, notes].map((t) => String(t || '').replace(NEGATED, '').replace(/\bcourtyard by marriott\b/gi, '')).some((t) => SPACE_OUTSIDE.test(t))
  || SITE_NAMED.test(name) || SITE_NOTED.test(notes);

// Said by her answer or the place, never guessed from the kind of party: what lets a guest line say "we'll be outside".
export function isSaidOutside(event = {}) {
  if (event.indoorOutdoor) return placeIsOutdoors(event);
  const vf = venueFor(event);
  if (!INDOOR_ROOMS.includes(vf.placeKind)) return placeIsOutdoors(event);
  // A winery or an estate is a "bar" kind whose own name reads outdoors for rain too.
  return roomSaysOutside(vf.name, String(event.notes || '')) || (vf.placeKind === 'bar' && placeIsOutdoors(event));
}

export function mayBeHeldOutside(event = {}) {
  if (event.indoorOutdoor || INDOOR_ROOMS.includes(venueFor(event).placeKind)) return isSaidOutside(event);
  return mayBeOutdoors(event);
}

export function derivePlaceIntelligence(event = {}) {
  // ONE venue reader (venueFor) — kind rule, at-home carve-out, and the
  // CITY-LEAK gate all live there now instead of a local copy.
  const vf = venueFor(event);
  const kind = vf.kind;
  const atHome = vf.isHome;
  const isPublic = vf.isPublic;
  const venueResolved = vf.isSet;
  // ONE "ADDRESS SETTLED" RULE (Renna audit P0-14, 11/22/2026): the board read
  // venueFor's addressSettled ("handled") while this asked "Add the address…"
  // under the same named hall. A named venue IS the address here too; a home
  // still needs its street, because "our place" is not somewhere guests can find.
  // venueFor's outward verdict, the one the ledger's venueaddress part reads.
  const hasAddress = vf.findable;
  const outdoors = placeIsOutdoors(event);
  const indoorOnly = event.indoorOutdoor === 'indoor';
  const hasVendors = (event.vendors || []).some((v) => v && has(v.name));
  // Only someone who comes to set up is told where: the hall itself, a stay or a policy never loads in (vendorKinds).
  const hasLoadIn = (event.vendors || []).some((v) => v && has(v.name) && vendorKind(v).time && vendorKind(v).time.arrives);
  const rain = rainPlanStatus(event);

  const sections = [];
  const add = (key, label, state, detail, actionLabel) => {
    sections.push({
      key, label, state, detail,
      action: (state === PLACE_STATES.NEEDS || state === PLACE_STATES.RISK) && actionLabel
        ? { id: `place-${key}`, label: actionLabel, route: PLACE_TARGETS[key] }
        : null,
    });
  };

  // 1 · Venue / location — the foundation everything else hangs on.
  if (!venueResolved) {
    add('venue', 'Venue / location', PLACE_STATES.NEEDS,
      'Add it so guest directions and vendor plans stay accurate.',
      atHome ? ASK_KINDS.town.replace(/\.$/, '') : 'Add the location');
  } else {
    add('venue', 'Venue / location', PLACE_STATES.HANDLED, `Set: ${formatVenueAddress(event) || vf.name}`);
  }

  // 2 · Guest arrival — guests need an exact address, not just a name.
  if (!venueResolved) {
    add('arrival', 'Guest arrival', PLACE_STATES.NEEDS,
      'Guests need to know where to go — start with the location above.', null);
  } else if (hasAddress) {
    add('arrival', 'Guest arrival', PLACE_STATES.HANDLED, vf.address
      ? 'Address entered — guests can be sent exact directions.'
      : `Guests are sent to ${formatVenueAddress(event) || vf.name}.`);
  } else {
    sections.push({
      key: 'arrival', label: 'Guest arrival', state: PLACE_STATES.NEEDS,
      detail: atHome
        ? 'Add your street address so guests know exactly where to go.'
        : 'Add the address so guest directions are exact.',
      action: { id: 'place-arrival', label: 'Add the address', route: PLACE_TARGETS.venue },
    });
  }

  // 3 · Parking / access — host-authored notes only; never invented.
  //
  // THE COMMENT WAS TRUE OF THE INTENT AND FALSE OF THE CODE (2026-09-18).
  // `has()` accepted ANY text, including this app's OWN bracketed template,
  // which the frozen CRA shell writes into the field with one tap. So the app
  // drafted a note, saved it, and then told the host "Parking notes saved —
  // HANDLED" about its own placeholder. The host then reasonably stops thinking
  // about parking, and the invite shows guests the blanks.
  //
  // guestSafeText is the same gate the three guest-facing readers now use, so
  // "handled" and "safe to show a guest" cannot drift apart: a note that is not
  // fit to send is not a note that is done.
  if (guestSafeText(event.parkingNotes)) {
    add('parking', 'Parking & access', PLACE_STATES.HANDLED, 'Parking notes saved.');
  } else if (has(event.parkingNotes)) {
    // Drafted but still carrying our blanks. NOT handled, and say why rather
    // than silently reverting to "needs" — the host did tap the button, and
    // being told nothing happened would be its own small lie.
    add('parking', 'Parking & access', PLACE_STATES.NEEDS,
      'A parking note is drafted, but it still has blanks we left for you — guests are not shown it until they are filled in.');
  } else if (isPublic) {
    // No one to confirm parking with at a public place, and no neutral wording on file: no ask (owner wording needed).
    add('parking', 'Parking & access', PLACE_STATES.NA, '');
  } else {
    add('parking', 'Parking & access',
      outdoors ? PLACE_STATES.RISK : PLACE_STATES.NEEDS,
      atHome
        ? 'Where do guests park — street, driveway, a lot nearby?'
        : 'Confirm parking with the venue so guests aren’t guessing.',
      'Add parking notes');
  }

  // 4 · Rain backup — indoor-only venues genuinely don't need one (na, not
  // failure). Everyone else: a saved plan is handled; outdoors without one
  // is a real risk; unknown gets an honest nudge, not a warning.
  // The host's own "Indoors" answer (asked in hostv2 since 11/18/2026) holds at
  // home too; before it was asked, a home event's rain need was only guessed.
  if (indoorOnly) {
    add('rain', 'Rain backup', PLACE_STATES.NA, 'Indoor venue — a rain backup isn’t required.');
  } else if (rain.hasPlan) {
    add('rain', 'Rain backup', PLACE_STATES.HANDLED, 'Rain plan saved.');
  } else if (outdoors) {
    add('rain', 'Rain backup', PLACE_STATES.RISK,
      atHome
        ? 'Pick the indoor or covered spot everything moves to if weather turns.'
        : isPublic
          ? 'If any part of the day is outside, note the backup spot.'
          : 'Confirm the venue’s indoor backup space before weather becomes a problem.',
      'Add rain backup');
  } else {
    add('rain', 'Rain backup', PLACE_STATES.NEEDS,
      'If any part of the day is outside, note the backup spot.', 'Add rain backup');
  }

  // 5 · Vendor setup / load-in — only exists when vendors exist.
  if (!hasLoadIn) {
    add('loadIn', 'Vendor setup', PLACE_STATES.NA, 'No vendors yet — load-in instructions aren’t needed.');
  } else if (has(event.loadInNotes)) {
    add('loadIn', 'Vendor setup', PLACE_STATES.HANDLED, 'Load-in notes saved — vendors can see where and when to set up.');
  } else {
    add('loadIn', 'Vendor setup', PLACE_STATES.NEEDS,
      'Vendors will look here for arrival and load-in instructions.', 'Add load-in notes');
  }

  // 6 · Venue contact — venue events only; at-home hosts ARE the contact.
  // A BOOKED VENUE'S OWN CONTACT ANSWERS IT (Renna audit follow-up, 11/22/2026;
  // owner: "Make sure ask is not repeated"). Her hall's vendor record names
  // its contact, and Space still asked her to confirm who it is. Her own entry
  // wins; a venue still being considered answers nothing.
  const bookedVenueContact = (() => {
    const v = atHome ? null : bookedVendorIn(event, 'venue');
    return v ? String(v.contact || v.contactName || '').trim() : '';
  })();
  if (atHome) {
    add('contact', 'Venue contact', PLACE_STATES.NA, 'You’re the point of contact at home.');
  } else if (isPublic) {
    // A public place has no venue to ask, and no neutral wording on file: no ask (owner wording needed).
    add('contact', 'Venue contact', PLACE_STATES.NA, '');
  } else if (has(event.venueContact) || has(event.venuePhone)) {
    add('contact', 'Venue contact', PLACE_STATES.HANDLED, 'Day-of contact entered.');
  } else if (bookedVenueContact) {
    add('contact', 'Venue contact', PLACE_STATES.HANDLED, `${bookedVenueContact} (from your booked venue).`);
  } else {
    add('contact', 'Venue contact', PLACE_STATES.NEEDS,
      'Confirm with the venue who your day-of contact is.', 'Add venue contact');
  }

  // 7 · Rules / restrictions — venue events only; a home has no venue rules
  // to confirm (house notes stay optional, never a gap).
  if (atHome) {
    add('rules', 'Venue rules', PLACE_STATES.NA, 'Your house, your rules.');
  } else if (isPublic) {
    // No venue to ask about its rules, and no neutral wording on file: no ask (owner wording needed).
    add('rules', 'Venue rules', PLACE_STATES.NA, '');
  } else if (has(event.houseRules)) {
    add('rules', 'Venue rules', PLACE_STATES.HANDLED, 'Rules noted.');
  } else {
    add('rules', 'Venue rules', PLACE_STATES.NEEDS,
      RULES_ASK[vf.placeKind] || 'Ask the venue about end time, decor limits, and outside-vendor rules.', 'Add venue rules');
  }

  // A TRIP IS NOT A PARTY AT A VENUE. Parking, a rain backup, load-in, a day-of
  // contact and house rules are hosting questions; a stay is booked, not run.
  // The place itself (the stay) is still asked above; these seven are not.
  const tripPlace = /trip/i.test(String(event.type || ''));
  if (tripPlace) {
    sections.forEach((x) => {
      if (['arrival', 'parking', 'rain', 'loadIn', 'contact', 'rules'].includes(x.key)) {
        x.state = PLACE_STATES.NA; x.detail = 'Not needed on a trip.'; x.action = null;
      }
    });
  }

  const open = sections.filter((x) => x.state === PLACE_STATES.NEEDS || x.state === PLACE_STATES.RISK);
  const missingItems = open.map((x) => x.label);
  // Each open item's key, in the same order, so a row can land on its own editor.
  const missingKeys = open.map((x) => x.key);
  const risks = sections.filter((x) => x.state === PLACE_STATES.RISK).map((x) => x.detail);
  const actions = open.map((x) => x.action).filter(Boolean);

  // Honest, non-specific extras (kept from the prior gaps card — nudges to
  // check, never asserted facts).
  const notes = [];
  const bigGuests = Number(event.guestCount) >= 50 || Number(event.guestEstimate) >= 50;
  if ((outdoors && (bigGuests || kindIsOutdoor(vf))) || isPublic) {
    notes.push('Public or large outdoor events often need a city or park permit — check with your city.');
  }
  if (event.coiNeeded === 'required' && hasVendors) {
    notes.push('COI required — collect certificates from your vendors.');
  }

  // Status headline — count/status language, never a percentage.
  let status, headline;
  if (!venueResolved) {
    status = 'missing';
    headline = 'Location is missing. Add it so guest directions and vendor plans stay accurate.';
  } else if (open.length > 0) {
    status = 'attention';
    const list = missingItems.slice(0, 3).map((l) => l.toLowerCase());
    const lead = atHome ? 'You’re hosting at home.' : isPublic ? '' : 'Your venue is set.';
    headline = `${lead ? lead + ' ' : ''}Confirm ${list.join(', ')}${missingItems.length > 3 ? ', and more' : ''}.`;
  } else {
    status = 'handled';
    headline = tripPlace ? 'The stay is set.' : (atHome ? 'Home logistics look handled.' : 'Venue details look handled.');
  }

  return {
    kind, atHome, outdoors, status, headline,
    summary: open.length > 0
      ? `${open.length} location detail${open.length === 1 ? '' : 's'} need${open.length === 1 ? 's' : ''} attention`
      : 'Location looks handled',
    sections, missingItems, missingKeys, risks, actions, notes,
  };
}
