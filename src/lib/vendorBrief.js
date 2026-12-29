// ─── Vendor Brief payload — AUDITED WHITELIST ───────────────────────────────
// The vendor brief is VENDOR-FACING: its payload is base64-encoded into a
// shareable URL/QR that leaves the host's hands. Every field here must be
// explicitly safe for the vendor to see. This is a whitelist by construction —
// the builder never spreads `vendor`/`event`/`profile`, it copies named fields
// only — so a new private field added to the vendor record can never leak into
// a brief by default.
//
// PRIVACY AUDIT (2026-07-05): vendor.notes is the host's PRIVATE bookkeeping —
// seed data shows deposit amounts, payment reminders, and headcount notes in
// it — and it was previously included in the payload AND rendered in the
// brief. It is now excluded, along with every money/ops field:
//   EXCLUDED: notes, cost, depositAmt, depositPaid, balancePaid, payDueDate,
//   backup, contractSigned/contract*, coi*, log, reliability/score fields
//   (eventsCompleted, onTimeRate, incidentCount, …), and anything else not
//   named below.
// Vendor-facing copy belongs in vendor.briefNote — a field the host writes
// KNOWING the vendor will read it (read here when present; nothing writes it
// yet, so including the read is additive and migration-free).

// The run-of-show slice a vendor may see: only cues assigned to them, and only
// the fields a vendor needs to show up in the right place at the right time.
// (Cue-level `notes` are day-of stage directions — written to be read aloud /
// followed on site — not host bookkeeping, so they stay.)
import { venueFor } from './venueFor';
import { guestCountFor } from './guestCountFor';
import { DIET_TAGS, dietCountsFor, briefAllergyExtras, ALLERGY_WORDS, CELIAC_TAG, BRIEF_OTHER, BRIEF_HOST, BRIEF_ASK, BRIEF_NOTE } from './dietRows';
import { hostNameFor } from './hostNameFor';

// ── WHO NEEDS THE HEADCOUNT (board 2026-11-12, follow-up 1, finding 1) ──────
// A caterer cannot size an order without a guest count, and the brief carried
// none. Food & drink vendors (the "Food & Drink" group of App.js
// CATEGORY_GROUPS — catering, bar, cake, grazing, coffee cart, food truck —
// plus the free-text spellings hosts type) and rentals size to it; a DJ does
// not. Kept as two zero-import regexes rather than importing vendorQuestions'
// CATEGORY_MAP: that module pulls the playbooks into whatever imports it, and
// the public brief chunk must stay small. vendorBrief.test.js checks these
// against getVendorCategoryKey so the two cannot drift apart silently.
const FEEDS_GUESTS = /cater|food|\bbar\b|bartend|beverage|drink|cake|baker|bakery|dessert|pastry|grazing|coffee|espresso|specialty cart/i;
const SIZES_TO_GUESTS = /rental|furniture|linen|\btents?\b|structure/i;
export const briefFeedsGuests = (category) => FEEDS_GUESTS.test(String(category || ''));
export const briefShowsHeadcount = (category) => briefFeedsGuests(category) || SIZES_TO_GUESTS.test(String(category || ''));

// The headcount a vendor may be told: a NUMBER, never a name. Only a count the
// host gave (guestCountFor's outward gate) — a playbook typical the app filled
// in is withheld, exactly as the vendor outreach draft withholds it.
export function briefGuestCount(event) {
  const g = guestCountFor(event);
  return g.fromHost ? g.count : null;
}

// Dietary needs as AGGREGATE counts: dietCountsFor, the one diet reader (audit
// 2, lane E P1-2) — the host's own tally wins per tag, her guests' rows and
// invite replies fill the rest: { Vegetarian: 3, 'Nut allergy': 1 }. The fixed
// DIET_TAGS vocabulary passes, plus what briefAllergyExtras lets through: a
// host-typed custom key that is no allergy ("Grandma's no-salt") never leaves.
export function briefDietCounts(event) {
  const dc = dietCountsFor(event || {});
  const out = {};
  for (const tag of DIET_TAGS) {
    const n = Math.floor(Number(dc[tag]) || 0);
    if (n > 0) out[tag] = n;
  }
  return { ...out, ...briefAllergyExtras(event) };
}

// One phrase per need. `asker` is who the vendor asks about a need not named.
const asAllergy = (w) => (ALLERGY_WORDS.test(w) || /celiac/i.test(w) && /allergy/i.test(w) ? w : `${w} allergy`);
const tagWord = (tag) => (tag === 'Shellfish' ? 'shellfish allergy' : (tag === 'Halal' || tag === 'Kosher') ? tag : tag.toLowerCase());
export function dietParts(dietCounts, asker = 'the host') {
  const dc = dietCounts && typeof dietCounts === 'object' ? dietCounts : {};
  const count = (k) => Math.floor(Number(dc[k]) || 0);
  const parts = DIET_TAGS.filter((tag) => count(tag) > 0).map((tag) => `${count(tag)} ${tagWord(tag)}`);
  for (const k of Object.keys(dc).filter((key) => key.startsWith(BRIEF_OTHER) && count(key) > 0)) {
    const n = count(k);
    if (k === BRIEF_ASK) parts.push(`${n} other ${n > 1 ? 'allergies' : 'allergy'}, ask ${asker}`);
    else if (k === BRIEF_NOTE) parts.push(`${n} dietary ${n > 1 ? 'notes' : 'note'}, ask ${asker}`);
    else if (k === CELIAC_TAG) parts.push(`${n} ${k.slice(BRIEF_OTHER.length)}`);
  }
  // The host's own tick has no number: she named it, nobody counted it.
  for (const k of Object.keys(dc).filter((key) => key.startsWith(BRIEF_HOST))) {
    const name = k.slice(BRIEF_HOST.length);
    parts.push(asAllergy(name === 'Shellfish' ? 'shellfish' : name.toLowerCase()));
  }
  return parts;
}

// "3 vegetarian · 1 nut allergy" — the line a caterer reads.
export function briefDietLine(dietCounts) {
  return dietParts(dietCounts).join(' · ');
}

export function vendorRosSlice(ros, vendor) {
  const name = (vendor && vendor.name) || '';
  return (ros || [])
    .filter(r => r && (r.vendorName === name || r.owner === name))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    // `rel` travels with the row. Until 2026-07-14 the run of show manufactured a clock out
    // of a coarse "afternoon" (and, with nothing at all, out of a bare 15:00) — and THIS
    // function shipped those invented hours to a real caterer as their load-in time. The
    // times are now null unless the host actually set a start time; `rel` carries what we
    // genuinely know ("4h before guests arrive"), so the brief stays useful without lying.
    // A vendor reading "4h before guests arrive" can plan. A vendor reading a made-up 11:00
    // shows up at the wrong hour.
    .map(r => ({ time: r.time, rel: r.rel || null, segment: r.segment, location: r.location, notes: r.notes }));
}

const VENUE_PARTS = ['venueAddress', 'venueStreet', 'venueCity', 'venueState', 'venueZip', 'venueKind', 'venueConfirmed'];

export function buildVendorBriefPayload(vendor, event, ros, profile) {
  const v = vendor || {}, e = event || {}, p = profile || {};
  return {
    // vendor identity — safe: it's the vendor's own info
    vendorId:    v.id,
    vendorName:  v.name,
    contactName: v.contactName || '',
    category:    v.category,
    arrivalTime: v.arrivalTime,
    // vendor-facing note ONLY — never v.notes (host-private bookkeeping)
    briefNote:   v.briefNote || '',
    // event basics — what/when/where the vendor is showing up for
    eventId:   e.id,
    eventName: e.name,
    eventDate: e.date,
    // Every day, the hour SHE set, and the parts of the one place line (audit
    // 2, lane E P0-4, P1-2): the same fields the server's brief sends
    // (vendor_brief.py), read on the page through formatVenueAddress.
    endDate:   e.endDate || '',
    startTime: String(e.startTimeSource || '') === 'derived' ? '' : (e.startTime || ''),
    venue:     venueFor(e).name,
    ...Object.fromEntries(VENUE_PARTS.filter((k) => e[k] !== undefined && e[k] !== null && e[k] !== '' && typeof e[k] !== 'object').map((k) => [k, e[k]])),
    // planner contact + branding — intended for vendor use
    plannerName:     p.name  || '',
    plannerPhone:    p.phone || '',
    plannerEmail:    p.email || '',
    plannerBusiness: p.businessName || '',
    plannerWebsite:  p.website   || '',
    plannerIG:       p.instagram || '',
    plannerCity:     p.city      || '',
    plannerLogo:     p.logo      || '',
    brandColor:      p.brandColor || '',
    // THE HOST, NOT "YOUR EVENT PLANNER" (finding 2). Most people who send a
    // brief are hosting their own party. hostName is already on the event (the
    // invite's "Hosted by"); hostNames is the plural the invite whitelist ships.
    hostName: hostNameFor(e),
    // WHO THE VENDOR CALLS ON THE DAY (finding 3), when it is not the host —
    // set per event in the host app. Empty means "call the host".
    briefContactName:  e.briefContactName  || '',
    briefContactPhone: e.briefContactPhone || '',
    // THE HEADCOUNT (finding 1): numbers only — see briefGuestCount/briefDietCounts.
    guestCount: briefGuestCount(e),
    dietCounts: briefDietCounts(e),
    // this vendor's run-of-show slice only
    // THE OUTWARD GATE. The event now arrives with a GROUNDED default start time so the plan
    // runs on a real clock immediately — but a default is OURS, not the host's, until they
    // confirm it, and a caterer who shows up at the wrong hour does not care whose default it
    // was. Until the host says "that's right", the brief carries the RELATIVE schedule it
    // already computes ("4h before guests arrive") and names no hour. That is honest AND
    // useful: a vendor can plan against it. A made-up 11:00 they cannot.
    // Only OUR default is withheld. A host who wrote their own run of show, or set their own
    // start time, owns those hours — nulling them would be the opposite error, hiding the
    // host's real decision from the vendor who needs it. `startTimeSource === 'derived'` is
    // precisely and only "the app picked this and the host has not yet said it's right".
    ros: String(e.startTimeSource || '') === 'derived'
      ? vendorRosSlice(ros, v).map(r => ({ ...r, time: null }))
      : vendorRosSlice(ros, v),
  };
}
