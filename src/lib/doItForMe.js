// "Do it for me" — the leap from advising to DOING. Instead of asking the host to
// write the invitation / the vendor inquiry / the thank-yous, the app WRITES them
// from the event facts it already has, and hands the host a ready-to-send message
// they share or copy in one tap. Pure, offline, no API key, no invented facts — it
// only ever uses what the host already told us (name, type, date, time, place,
// honoree, head count). An AI key can polish later; the honest baseline is here.

import { vendorKind, vendorSearchWord, rideFrom } from './vendorKinds';
import { eventClock, eventTimeLine } from './eventWhen';
import { isSolemnEvent, isWorkEvent } from './solemn';
import { personNeeds, hostAllergyNames, hostDietNames, CELIAC_TAG, allergyChoicesOf, briefAllergyExtras, hostFoodNotes, BRIEF_ASK } from './dietRows';
import { isCeliacWord } from './dietOptions';
import { isVendorBooked } from './workstreams';
import { vendorBalance } from './vendorMoney';
import { transportDecision } from './travelPlan';
import { venueFor } from './venueFor';
import { placeSetting } from './placeRule';
import { aOccasion } from './occasionWords';
import { guestNeedsFor } from './accessNeeds';
import { retailerById, retailerSearchUrl } from './retailers';
import { clock12 } from './clock';
import { secondPlaceLine } from './secondPlace';
import { guestSafeText } from './guestFacing';
import { guestCountFor, guestCountIsConfirmed, guestCountNotice } from './guestCountFor';
import { arrivalLines } from './lodgingArrival';
import { STAY_FROM_PICK, STAY_FROM_PLAN, lodgingIsHeld, guestsBookTheBlock, stayTotals, dollarsText } from './lodgingIntel';
import { readSplit, settle, formatCents } from './costSplit';
import { normalizeCvbContact } from './cvbIntel';
import { incidentPlanFor } from './knowledge/incidentContext';
// vendorDetailsMessage imports fmtLongDate from here; both sides only call the
// other at run time, so the cycle resolves (ES live bindings).
import { vendorGreetingName } from './vendorDetailsMessage';
import { rainVendorLine } from './rainDate';
import { greetingName } from './inviteBatch';
import { vendorDisplayName } from './vendorDisplayName';
import { hashtagLine } from './eventHashtag';
import { hostNameFor } from './hostNameFor';
import { inviteMessage, suggestedInviteLine } from './inviteDeck';
import { spanEnd, daysUntil, isPastEvent } from './dates';
import { AIR_BOOKING } from './knowledge/travelLeadTime';
import { guestTally } from './guestTally';

// A gathering that must carry a somber, respectful tone — never the festive template.

const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

// "Sunday, July 7" — explicit arrays so output is stable across locales/tests.
export function fmtLongDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return '';
  return `${WD[dt.getDay()]}, ${MO[m - 1]} ${d}`;
}

// ─── ONE DATE RANGE FOR EVERY OUTWARD SURFACE (audit 2, D-05 / E P1-1) ───────
// "Sunday, December 13 – Tuesday, December 15" for a multi-day event, the
// first day alone otherwise (spanEnd ignores an end on or before the start).
// The invite text, the invite card, the family page, the helper page and ask,
// and the vendor brief read this; the emails read its server copy
// (backend/app/outward.py event_days), pinned by outwardLines.fixture.json.
export function fmtLongSpan(event) {
  const start = fmtLongDate(event && event.date);
  if (!start) return '';
  let end = '';
  try { end = spanEnd(event) || ''; } catch { end = ''; }
  return end && end !== String(event.date).slice(0, 10) ? `${start} – ${fmtLongDate(end)}` : start;
}

// The time the host actually gave us — an explicit start time if present, else the
// rough part-of-day from create. Never invented.
//
// RE-AUDIT HOLE (2026-07-14, fresh-eyes pass): "never invented" was false. Every new event
// now arrives with a DERIVED default startTime (startTimeSource:'derived' — the app's own
// grounded guess, not the host's word), and this read it raw. Seven outward drafts —
// draftInvite, draftGuestBrief, draftRsvpChase, draftDayBeforeDetails, draftVendorReconfirm,
// draftGuestUpdate, draftGettingHereNote — were naming OUR invented hour to guests and
// vendors, while the vendor-brief payload and the invitation carefully stripped it. The UI
// literally promises "your invite and your vendor briefs won't name an hour until you say
// it's right"; the message drafts said the hour anyway. A derived hour now falls through to
// the bucket phrase ("in the afternoon") — which IS the host's own word.
export function timePhrase(event) {
  const derived = !!(event && String(event.startTimeSource || '') === 'derived');
  const t = (!derived && event && event.startTime) ? String(event.startTime).trim() : '';
  // A meal-centered event's typed time is the meal; guests are told when to
  // arrive and when it is served (lib/eventWhen.eventClock, cause 5).
  if (t) {
    const c = eventClock(event);
    // The wording is the guest page's own line (eventWhen.eventTimeLine, owner
    // 12/1/2026: "2:00 PM, dinner at 3:00 PM"), read from it, never a copy.
    if (c.serveMin != null && c.arrivalMin != null && c.arrivalMin !== c.serveMin) return eventTimeLine(event);
    return t;
  }
  const tod = (event && event.timeOfDay ? String(event.timeOfDay) : '').toLowerCase().trim();
  if (['morning', 'afternoon', 'evening', 'night'].includes(tod)) return `in the ${tod}`;
  return '';
}

// Place line: a real venue string, or "our place" for an at-home event. Empty when
// the host hasn't said where yet (we won't guess — we just leave it off).
// ONE PLACE LINE (Renna audit P0-14, 11/22/2026): the invite printed the hall's
// name with no town while every other screen read formatVenueAddress. A named
// place now carries the same line, in sentence form ("Freedom Hall at VFW Post
// 1847, Upper Marlboro, MD"). A bare town is still not a place.
// HER HOME IS venueFor's ANSWER (audit 2, D-08): the invite used its own
// /\bhome\b/ test, so "Marshall Funeral Home" read as "our place" and a home
// "Backyard" read as "Backyard". venueFor's kind is the only rule; the write
// path (setVenue) stores venueKind 'home' for a home phrase.
export function placePhrase(event) {
  const vf = venueFor(event);
  const v = vf.name;
  if (!v) return '';
  // "Our place" stands in only for a GENERIC home phrase. A home she named
  // ("Nessa's place", "my mom's") is printed in her words: it says whose home
  // it is, and it may not be hers (CI on #232, 11/22/2026).
  if (vf.isHome) return GENERIC_HOME.test(String(v).trim().replace(/\s+/g, ' ')) ? 'our place' : String(v).trim();
  return String(vf.displayLine || v).split(' · ').join(', ');
}
const GENERIC_HOME = /^(?:at\s+)?(?:home|back\s?yard|(?:my|our|(?:the\s+)?host['’]s)\s+(?:back\s?yard|yard|home|house|place|garden|apartment|condo)|the\s+(?:back\s?yard|yard|house|home))$/i;

// The place line a guest reads: placePhrase, and at home the street when the
// host gave one ("our place, 12 Elm St, Bowie, MD"), so "our place" never
// costs a guest the way there. A home she named ("Mom's house") and a home
// with no name at all keep the street too, ZIP included (owner's invite,
// 11/24/2026: the invite text named the house and never the address).
export function placeLine(event) {
  const p = placePhrase(event);
  const vf = venueFor(event);
  if (!vf.isHome && p) return p;
  const a = vf.fullAddress;
  if (!a) return p;
  // A home named by its own street ("12 Elm St") prints the street once.
  if (p && String(a).toLowerCase().startsWith(String(p).trim().toLowerCase())) return a;
  return [p, a].filter(Boolean).join(', ');
}

// What to wear, as the host wrote it — only when it is fit for a guest.
function dressLine(event) {
  const d = guestSafeText(event && event.dressCode);
  return d ? `Dress: ${d}` : '';
}

// THE SECOND OCCASION, FROM HER OWN FIELDS (Renna audit P1-8, 11/22/2026): a
// retirement that is also her 50th read as a retirement only. A milestone
// birthday the event records rides along; nothing is guessed.
function alsoBirthday(event) {
  if (!/birthday/i.test(String((event && event.secondaryType) || ''))) return '';
  const n = Number(event && event.milestoneBirthday);
  if (!Number.isFinite(n) || n <= 0) return 'birthday';
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]} birthday`;
}

function hostName(profile) {
  const n = (profile && profile.name ? String(profile.name) : '').trim();
  return n;
}

function headCount(event) {
  return guestCountFor(event).count;
}

// ─── THE OUTWARD HEADCOUNT — ONLY A NUMBER THE HOST ACTUALLY GAVE ────────────
//
// Measured 2026-09-18: a host who types "Cookout on June 12, 2027" and nothing
// else gets a STORED headcount of 40, substituted from the playbook's typical by
// the creation seam — and `draftVendorOutreach` told a caterer "for about 40
// guests". Of everything this app derives, that was the only measured case of an
// invented number leaving the app in the host's name. A caterer quotes against it.
//
// `timePhrase` two hundred lines above already does exactly this for the derived
// start time (startTimeIsConfirmed). The headcount had no equivalent because it
// had no provenance field at all. It has one now; this is its gate.
//
// WITHHOLDS, NEVER GUESSES DOWN. A vendor inquiry with no headcount is a normal
// inquiry — the caterer asks. A vendor inquiry with OUR number in it is us
// speaking for the host to a third party.
export const outwardHeadCount = (event) => (guestCountIsConfirmed(event) ? headCount(event) : null);

// Possessive that reads right: "Maya's" / "the family's". Falls back to the event
// name when there's no honoree.
function subjectThing(event) {
  // A mourning day goes by its own name, never "Dad’s celebration".
  if (isSolemnEvent(event) && hostedName(event)) return hostedName(event);
  const honoree = (event && event.honoree ? String(event.honoree) : '').trim();
  const type = (event && event.type ? String(event.type) : 'celebration').toLowerCase();
  if (honoree) return `${honoree}’s ${type}`;
  const name = hostedName(event) ? String(event.name).trim() : '';
  return name || `our ${type || 'celebration'}`;
}

// The event's own name inside the host's sentence: "My Cookout" reads "our Cookout".
function hostedName(event) {
  // "Event" is the stored placeholder for an unnamed plan; it is never said to a guest.
  return String((event && event.name) || '').trim().replace(/^event$/i, '').replace(/^my\s+/i, 'our ');
}

// HER OWN PARTY IS NOT SOMEONE ELSE'S (12/30/2026): when the host is the one honored, the words to guests do not
// name her as a third person ("We’re celebrating Sam" signed Sam).
function asHerOwn(event, profile) {
  const who = String((event && event.honoree) || '').trim();
  const host = String((event && hostNameFor(event, profile)) || '').trim();
  if (!who || who.toLowerCase() !== host.toLowerCase()) return event;
  const name = String(event.name || '').trim();
  const lead = [who + '’s ', who + "'s "].find((p) => name.toLowerCase().startsWith(p.toLowerCase()));
  return { ...event, honoree: '', name: lead ? 'My ' + name.slice(lead.length) : name };
}

// The plan as her sentence names it, in the nudge and the thank-you: the honoree's
// event, else the plan's own name as the invite uses it ("My Friendsgiving" reads
// "our Friendsgiving"), else the type. Seen in the 11/28/2026 real-delivery check:
// the invite said "Thanksgiving at ours" and the nudge "our thanksgiving hosting".
function planThing(event, honoree, type) {
  if (isSolemnEvent(event)) return subjectThing(event);
  if (honoree) return `${honoree}’s ${type}`;
  return hostedName(event) || `our ${type}`;
}

// Per-type warmth for the invite. Generic fallback always reads naturally.
function inviteVoice(event) {
  const type = (event && event.type ? String(event.type) : '').toLowerCase();
  const honoree = (event && event.honoree ? String(event.honoree) : '').trim();
  const who = honoree || 'us';
  // CRITICAL cultural guard: a somber gathering (memorial, shiva, funeral, celebration
  // of life) must NEVER get the festive template — no "🎉 You're invited!", no "come
  // celebrate," no party emoji. A generic festive invite here is the worst kind of miss.
  if (isSolemnEvent(event)) {
    // No heading (owner, 12/30/2026: "Remove you're invited"): the line below says it.
    return { sombre: true, emoji: '', head: '',
      line: honoree
        ? `We’re gathering to remember ${honoree}. It would mean a great deal to have you with us.`
        : `We’re gathering to remember and support one another. It would mean a great deal to have you with us.` };
  }
  const T = (re, v) => re.test(type) && v;
  return (
    T(/graduat/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating ${honoree ? honoree + '’s' : 'a'} graduation and would love you there.` }) ||
    T(/wedding/, { emoji: '', head: 'Save the date — you’re invited!', line: `We’re getting married and can’t imagine the day without you.` }) ||
    // Cultural / faith milestones — named specifically, never flattened into "a party."
    T(/(quince)/, { emoji: '', head: '¡Están invitados! You’re invited!', line: `We’re celebrating ${honoree ? honoree + '’s' : 'a'} quinceañera — fifteen years — and we’d be honored to have you and your family there.` }) ||
    T(/(bar ?mitzvah|bat ?mitzvah|b['’]?nai ?mitzvah)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating ${honoree || 'our child'} becoming a${/bat/i.test(type) ? ' bat' : ' bar'} mitzvah — please join us for this milestone.` }) ||
    T(/(baptism|christening|first ?communion|confirmation|dedication)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating ${honoree ? honoree + '’s' : 'a'} ${/communion/i.test(type) ? 'First Communion' : /confirm/i.test(type) ? 'Confirmation' : /christen/i.test(type) ? 'christening' : 'baptism'} — we’d love to share the day with you.` }) ||
    T(/(diwali)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating Diwali and would love for you to join us for light, food, and family.` }) ||
    T(/(eid)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating Eid and would be delighted to have you join us.` }) ||
    T(/(lunar ?new ?year|chinese ?new ?year|tết|tet)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating the Lunar New Year and would love for you to join us.` }) ||
    T(/(sweet ?16|sweet ?sixteen)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating ${honoree || 'a milestone'} and would love you there.` }) ||
    T(/(^|\b)(birthday|bday)\b/, { emoji: '', head: 'You’re invited!', line: `We’re throwing ${honoree ? honoree + ' a birthday party' : 'a birthday party'} and want you there.` }) ||
    T(/anniversary/, { emoji: '', head: 'You’re invited!', line: `We’re marking a special anniversary and would love to celebrate with you.` }) ||
    T(/(baby ?shower)/, { emoji: '', head: 'You’re invited!', line: `We’re showering ${honoree || 'the parents-to-be'} with love before the baby arrives — join us!` }) ||
    T(/(bridal ?shower|bachelorette)/, { emoji: '', head: 'You’re invited!', line: `We’re celebrating ${honoree || 'the bride-to-be'} — come join us!` }) ||
    T(/(retire)/, { emoji: '', head: 'You’re invited!', line: (() => {
      const bday = alsoBirthday(event);
      if (bday) return `We’re celebrating ${honoree ? honoree + '’s retirement and ' + bday : 'a retirement and a ' + bday} — come raise a glass.`;
      return `We’re celebrating ${honoree ? honoree + '’s retirement' : 'a well-earned retirement'} — come raise a glass.`;
    })() }) ||
    T(/(reunion)/, { emoji: '', head: 'You’re invited!', line: `It’s been too long — we’re getting everyone back together.` }) ||
    // G61 (11/19/2026): a trip is not "hosted" — the generic line read "We’re hosting a group trip".
    T(/(group ?trip)/, { emoji: '', head: 'You’re invited!', line: `We’re planning a trip together, and we want you on it.` }) ||
    // G83 (live invite, 11/19/2026): the note named nothing; it now names the event.
    T(/(dinner|cookout|bbq|barbecue|cocktail|party|gathering|housewarm)/, { emoji: '', head: 'You’re invited!', line: hostedName(event) ? `We’re hosting ${hostedName(event)} and would love to have you over.` : `We’re hosting and would love to have you over.` }) ||
    T(/(holiday|christmas|thanksgiving|hanukkah|new ?year)/, { emoji: '', head: 'You’re invited!', line: `We’re gathering for the holidays and hope you’ll join us.` }) ||
    { emoji: '', head: 'You’re invited!', line: `We’re hosting ${subjectThing(event)} and would love you there.` }
  );
}

// Cultural/voice metadata for analytics + readers — a stable occasion slug + the
// sombre flag, computed from the SAME regexes as the invite voice (one source of
// truth). Used as PostHog props on event_qualified and by the analytics readers.
export function eventCulturalMeta(event) {
  const type = (event && event.type ? String(event.type) : '').toLowerCase();
  if (isSolemnEvent(event)) return { sombre: true, voice: 'remembrance' };
  const V = [
    [/graduat/, 'graduation'], [/wedding/, 'wedding'], [/quince/, 'quinceanera'],
    [/bar ?mitzvah|bat ?mitzvah|b['’]?nai ?mitzvah/, 'mitzvah'],
    [/baptism|christen|communion|confirmation|dedication/, 'faith_milestone'],
    [/diwali/, 'diwali'], [/eid/, 'eid'], [/lunar ?new ?year|chinese ?new ?year|tết|tet/, 'lunar_new_year'],
    [/sweet ?16|sweet ?sixteen/, 'sweet_sixteen'], [/birthday|bday/, 'birthday'],
    [/anniversary/, 'anniversary'], [/baby ?shower/, 'baby_shower'],
    [/bridal ?shower|bachelorette/, 'bridal'], [/retire/, 'retirement'],
    [/reunion/, 'reunion'], [/holiday|christmas|thanksgiving|hanukkah|new ?year/, 'holiday'],
    [/dinner|cookout|bbq|barbecue|cocktail|party|gathering|housewarm/, 'gathering'],
  ];
  for (const [re, slug] of V) if (re.test(type)) return { sombre: false, voice: slug };
  return { sombre: false, voice: 'other' };
}

// isAtHome — the location signal used in invites and analytics (mirrors placePhrase).
// A home she named is still a home: venueFor's kind decides, not the wording.
export function isAtHome(event) {
  const p = placePhrase(event);
  return p === 'our place' || (!!p && venueFor(event).isHome);
}

// #1 — the guest invite. { subject, body } ready to drop into a text or email.
// opts.rsvpUrl closes the loop: when present, the invite carries a one-tap RSVP link
// so guests reply on the hosted page and the headcount flows back to the host (instead
// of the host chasing replies in a group text). That's what turns the invite from a
// dead-end message into the product's front door.
// ── EACH VOICE IS ITS OWN INVITE (owner, 11/19/2026) ─────────────────────────
// "Check copy for text, each version doesn't change much." The voices were word
// swaps on one fixed draft, and Tighter dropped the date and the place. Each is
// now written from the same facts: the day, the time, the place, the reply link
// and the host. Nothing is invented and nothing is dropped. A solemn gathering
// gets no festive voice: its versions stay quiet, and Playful is not offered.
// A stored 24-hour time reads as a US guest says it: "16:00" is "4:00 PM"
// (owner copy check, 11/19/2026: every invite printed "16:00"). Used by the
// drafts that print the time as it stands: the invite, the guest brief, the
// day-before details and the vendor reconfirm. timePhrase itself stays raw,
// because helperAsk and the CRA shell format it themselves.
const inviteTime = (event) => { const t = timePhrase(event); return fmtClock(t) || t; };
export const INVITE_VOICES = ['as-written', 'tighter', 'warmer', 'playful', 'formal'];
export function inviteVoicesFor(event) {
  return inviteVoice(event).sombre ? INVITE_VOICES.filter((x) => x !== 'playful') : INVITE_VOICES;
}

// ─── THE INVITE CARRIES THE TRIP (owner 12/9/2026 11:11 PM: "Missing invite with destination info. Look in code for
// previous build") ──────────────────────────────────────────────────────────────────────────────────────────────
// The guest's RSVP page has carried the Trip Brief since e142adda9 (Stay, Fly into), and the booking window since
// 102eb734f, but the words that go OUT (this draft) carried none of it: a guest flying to Cancún read a date and a
// town. A destination invite now says, from host data only: where everyone stays (only once it is really held:
// lodgingIsHeld, the same gate as the page), the airports she listed, and when to book flights (AIR_BOOKING, cited:
// CheapAir 2024 and Frommers). Nothing here is shown for a local event.
export function tripLines(event) {
  const ev = event || {};
  if (ev.isDestination !== true) return [];
  const out = [];
  const lo = (ev.lodging && typeof ev.lodging === 'object' && !Array.isArray(ev.lodging)) ? ev.lodging : null;
  const stay = lo ? String(lo.hotelName || '').trim() : '';
  let held = false; try { held = !!stay && lodgingIsHeld(ev); } catch { held = false; }
  if (held) out.push('Staying at ' + stay + (lo.code && guestsBookTheBlock(ev) ? ' · code ' + String(lo.code).trim() : ''));
  const airports = (Array.isArray(ev.airportOptions) ? ev.airportOptions : [])
    .filter((a) => a && (String(a.code || '').trim() || String(a.name || '').trim())).slice(0, 3)
    .map((a) => { const c = String(a.code || '').trim(); const n = String(a.name || '').trim(); return c && n ? `${n} (${c})` : (n || c); });
  if (airports.length) out.push('Fly into ' + airports.join(' or '));
  let days = null; try { days = ev.date ? daysUntil(ev.date) : null; } catch { days = null; }
  if (Number.isFinite(days) && days > 0) {
    out.push(days > AIR_BOOKING.primeClosesDays
      ? `Book flights soon: fares are lowest ${AIR_BOOKING.primeOpensDays}–${AIR_BOOKING.primeClosesDays} days out and climb inside ${AIR_BOOKING.primeClosesDays}.`
      : `Book flights now: fares climb inside ${AIR_BOOKING.primeClosesDays} days of travel.`);
  }
  return out;
}

// ONE RULE FOR A DATE THAT HAS PASSED: a draft that asks someone to come says only that it has passed (batch 3, J7).
function passedDraft(event, profile) {
  if (!isPastEvent(spanEnd(event))) return null;
  const thing = subjectThing(event);
  const date = fmtLongDate(event.date);
  const host = hostNameFor(event, profile);
  const body = `${thing.charAt(0).toUpperCase()}${thing.slice(1)}${date ? ` on ${date}` : ''} has passed.`;
  return { subject: `About ${thing}`, body: host ? `${body}\n\n— ${host}` : body };
}

// THE OPENING STEP of every outgoing draft (one, so no draft can take one rule and miss the other): her own party is
// worded as hers, and a date that has passed says only that.
function opening(given, profile) {
  const event = given && asHerOwn(given, profile);
  return { event, past: event ? passedDraft(event, profile) : null };
}

export function draftInvite(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const voice = (opts && opts.voice) || 'as-written';
  if (voice !== 'as-written') {
    const out = inviteInVoice(event, profile, opts, voice);
    if (out) return out;
  }
  const v = inviteVoice(event);
  const date = fmtLongSpan(event);
  const time = inviteTime(event);
  const place = placeLine(event);
  // Signed by the host line every screen reads (D-14), the profile only as fallback.
  const host = hostNameFor(event, profile);
  const rsvpUrl = (opts && opts.rsvpUrl) ? String(opts.rsvpUrl).trim() : '';
  const when = [date, time].filter(Boolean).join(' · ');
  const dress = dressLine(event);
  // HER PAGE MESSAGE OPENS THE DRAFT (owner, 11/24/2026): when she wrote one
  // (deckLine, not our suggestion), it stands in for the stock line.
  const hers = (() => {
    const t = String(event.deckLine || '').trim();
    try { return t && t !== suggestedInviteLine(event) ? t : ''; } catch { return ''; }
  })();
  const lines = [v.emoji ? `${v.emoji} ${v.head}` : v.head, hers || v.line, ''].filter((l, i) => i || l);
  if (when)  lines.push(when);
  if (place) lines.push(place);
  if (secondPlaceLine(event)) lines.push(secondPlaceLine(event));
  if (dress) lines.push(dress);
  if (when || place || dress) lines.push('');
  const trip = tripLines(event);
  if (trip.length) { lines.push(...trip); lines.push(''); }
  // Closer follows the TONE. Somber gatherings never get "hope you can make it!"; and
  // when there's a real RSVP page, we point them to it (one place, headcount comes back).
  lines.push(v.sombre
    ? (rsvpUrl ? 'Please let us know if you’ll be joining us:' : 'Please join us.')
    : (rsvpUrl ? 'Tap to let us know if you can make it:'
              : (place ? 'Hope you can make it — let us know!' : 'Hope you can make it — details to follow. Let us know!')));
  if (rsvpUrl) lines.push(rsvpUrl);
  if (host) { lines.push(''); lines.push(`— ${host}`); }
  const honoree = (event.honoree || '').trim();
  const subject = v.sombre
    ? `In remembrance${honoree ? ' of ' + honoree : ''}`
    : `You’re invited — ${subjectThing(event)}`;
  return { subject, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// The host's message, the line under the name on her invite (owner,
// 11/24/2026): her words, or the suggested line for the event. Ends as a
// sentence. This voice used to hard-code "It wouldn’t be the same without you."
function messageSentence(event) {
  let t = '';
  try { t = inviteMessage(event).text; } catch { t = ''; }
  t = String(t || '').trim();
  return t ? (/[.!?…”"’)]$/.test(t) ? t : t + '.') : null;
}

function inviteInVoice(event, profile, opts, voice) {
  const v = inviteVoice(event);
  const date = fmtLongSpan(event);
  const time = inviteTime(event);
  const place = placeLine(event);
  const host = hostNameFor(event, profile);
  const url = (opts && opts.rsvpUrl) ? String(opts.rsvpUrl).trim() : '';
  const thing = subjectThing(event);
  const when = [date, time].filter(Boolean).join(' · ');
  const facts = [when, place, secondPlaceLine(event), dressLine(event), ...tripLines(event)].filter(Boolean);
  const honoree = (event.honoree || '').trim();
  const join = (parts) => parts.filter((p) => p != null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (v.sombre) {
    const whom = honoree ? ` ${honoree}` : '';
    if (voice === 'tighter') return { subject: `In remembrance${whom ? ' of' + whom : ''}`,
      body: join([`We’re gathering to remember${whom || ' together'}.`, facts.length ? facts.join(', ') + '.' : '', url ? `Please let us know if you can come: ${url}` : '', host ? `— ${host}` : '']) };
    if (voice === 'warmer') return { subject: `In remembrance${whom ? ' of' + whom : ''}`,
      body: join([`We’d be grateful to have you with us as we remember${whom || ' and support one another'}.`, 'Your being there would mean a great deal to the family.', '', ...facts, '', url ? 'When you can, please let us know if you’ll join us:' : '', url, '', host ? `With love, ${host}` : '']) };
    if (voice === 'formal') return { subject: `In remembrance${whom ? ' of' + whom : ''}`,
      body: join([`Please join us in remembering${whom || ' those we have lost'}.`, '', ...facts, '', url ? 'Kindly let us know whether you will attend:' : '', url, '', host ? `Respectfully, ${host}` : '']) };
    return null;   // no playful voice for a solemn gathering: the invite as written
  }
  if (voice === 'tighter') return { subject: `You’re invited — ${thing}`,
    body: join([facts.length ? `${thing}: ${facts.join(', ')}.` : `${thing}.`, url ? `Can you make it? ${url}` : 'Can you make it?', host ? `— ${host}` : '']) };
  if (voice === 'warmer') return { subject: `We’d love to see you — ${thing}`,
    body: join([`We’d love to have you with us for ${thing}.`, messageSentence(event), '', ...facts, '', url ? 'Let us know you’re coming, so we can save you a seat:' : 'Let us know you’re coming, so we can save you a seat.', url, '', host ? `Can’t wait to see you,\n${host}` : 'Can’t wait to see you!']) };
  if (voice === 'playful') return { subject: `Clear your calendar — ${thing}`,
    body: join([`Clear your calendar! ${thing} is happening, and you’re on the list.`, '', ...facts, '', url ? 'Tap here so we know to count you in:' : 'Tell us you’re in!', url, '', host ? `See you there!\n${host}` : 'See you there!']) };
  if (voice === 'formal') return { subject: `Invitation — ${thing}`,
    body: join([`You are cordially invited to ${thing}.`, '', ...facts, '', url ? 'Kindly reply at your earliest convenience:' : 'Kindly reply at your earliest convenience.', url, '', host ? `With warm regards,\n${host}` : 'With warm regards.']) };
  return null;
}

// The gift-wish line, tone-aware. Somber events never say "registry"/"contribution".
function giftWishLine(gw, v) {
  if (!gw || !gw.mode) return '';
  const detail = (gw.detail || '').trim();
  switch (gw.mode) {
    case 'no_gifts':     return 'Your presence is the gift — no gifts, please.';
    case 'registry':     return v.sombre ? '' : (detail ? `Registry: ${detail}` : '');
    case 'charity':      return detail ? `In lieu of gifts, a donation to ${detail} means the world.` : 'In lieu of gifts, a donation to a cause we love means the world.';
    case 'contribution': return v.sombre ? '' : (detail ? `We’re splitting costs — about ${detail.startsWith('$') ? detail : '$' + detail}/person.` : '');
    default:             return '';
  }
}

// The GUEST BRIEF — everything a guest needs to show up right (the OUT list): a superset of the
// invite. DERIVED from event facts + playbook signals, HONEST-EMPTY (a line prints only when real),
// tone-gated by inviteVoice (a somber event never gets a festive brief). Host overrides live in
// event.guestBrief / giftWish; the host confirms + shares. Spec: docs/ecosystem/INVITE_RSVP_MODEL.md.
export function draftGuestBrief(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const v = inviteVoice(event);
  const date = fmtLongDate(event.date);
  const time = inviteTime(event);
  const place = placePhrase(event);
  const host = hostName(profile);
  const atHome = isAtHome(event);
  const gb = (event.guestBrief && typeof event.guestBrief === 'object') ? event.guestBrief : {};
  const gw = (event.giftWish && typeof event.giftWish === 'object') ? event.giftWish : null;
  const when = [date, time].filter(Boolean).join(' · ');

  const lines = [v.emoji ? `${v.emoji} ${v.head}` : v.head].filter(Boolean);
  if (v.line) lines.push(v.line);
  lines.push('');
  if (when) lines.push(when);
  if (place) lines.push(place);
  if (secondPlaceLine(event)) lines.push(secondPlaceLine(event));

  // Parking — override wins; else a light at-home default. Never invented for a real venue.
  const parking = (gb.parking || '').trim() || (atHome ? 'Street parking; a rideshare can drop right at the door.' : '');
  if (parking) lines.push(`Parking: ${parking}`);
  // Arrival window — override only (we don't guess come-anytime vs seated-start).
  if ((gb.arrival || '').trim()) lines.push(`Arrival: ${gb.arrival.trim()}`);
  // Dress / vibe — override, else casual only for an at-home, non-somber gathering.
  const dress = (gb.dress || '').trim() || (atHome && !v.sombre ? 'Come as you are — it’s casual.' : '');
  if (dress) lines.push(`Dress: ${dress}`);

  // What to bring — reuse the host's existing bring fields; potluck gift-wish cross-wires here.
  const bring = (event.whatToBring || event.guestBring || event.bringNote || '').trim();
  if (bring) lines.push(`Bring: ${bring}`);
  else if (gw && gw.mode === 'potluck') lines.push(`Potluck — bring a dish to share${(gw.detail || '').trim() ? ` (${gw.detail.trim()})` : ''}.`);

  // Gift wish — the host's one answer to "do I bring a gift?" Silence when unset.
  if (gw && gw.mode && gw.mode !== 'potluck') { const gl = giftWishLine(gw, v); if (gl) lines.push(gl); }

  // Kids / +1 — only when the host set a real stance (defaults need no words).
  if (event.kidsPolicy === 'adults_only') lines.push('Adults-only, please.');
  else if (event.kidsPolicy === 'kids_welcome') lines.push('Kids are welcome.');
  if (event.plusOnePolicy === 'plus_one_ok') lines.push('Feel free to bring a plus-one.');
  else if (event.plusOnePolicy === 'no_plus_ones') lines.push('Named guests only, please.');

  // Rain plan + accessibility — overrides only, never guessed.
  if ((gb.rainPlan || '').trim()) lines.push(`Rain plan: ${gb.rainPlan.trim()}`);
  if ((gb.accessibility || '').trim()) lines.push(`Accessibility: ${gb.accessibility.trim()}`);

  // The host's photo tag, when on (11/16/2026).
  const tagLine = hashtagLine(event);
  if (tagLine) { lines.push(''); lines.push(tagLine); }

  // Day-of contact — override, else point them to the host by name.
  const contact = (gb.contact || '').trim() || (host ? `Text ${host} if you’re running late or can’t find us.` : '');
  if (contact) { lines.push(''); lines.push(contact); }

  const rsvpUrl = (opts && opts.rsvpUrl) ? String(opts.rsvpUrl).trim() : '';
  if (rsvpUrl) { lines.push(''); lines.push(v.sombre ? 'Please let us know if you’ll be joining us:' : 'Let us know if you can make it:'); lines.push(rsvpUrl); }
  if (host) { lines.push(''); lines.push(`— ${host}`); }

  const subject = v.sombre ? `Details${event.honoree ? ' — ' + String(event.honoree).trim() : ''}` : `The details — ${subjectThing(event)}`;
  return { subject, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// WHAT A VENDOR OR A VENUE IS TOLD IT IS. On a mourning day the saved type is only
// the plan we lent it ("Repast", "Dinner Party"), so it is never the word used.
export const eventWord = (event, fallback) => (isSolemnEvent(event) ? 'memorial gathering' : (event.type ? String(event.type) : fallback).toLowerCase());
export const planningLine = (event, kind) => (isSolemnEvent(event) ? `I’m arranging a ${kind}` : `I’m planning ${/^[aeiou]/i.test(kind) ? 'an' : 'a'} ${kind}`);
export const thanksLine = (event) => (isSolemnEvent(event) ? 'Thank you.' : 'Thanks so much!');

// #2 — the vendor inquiry. Drafts the "are you available + what's your pricing" note
// from the event facts. `vendor` is optional (category + name personalize it).
export function draftVendorOutreach(given, vendor, profile) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  if (vendor && vendorKind(vendor).card === 'plan') return draftRideLine(event, vendor);
  const cat = (vendor && vendor.category ? String(vendor.category) : 'help').toLowerCase();
  const type = eventWord(event, 'event');
  const date = fmtLongDate(event.date);
  // OUTWARD: our own typical never goes to a vendor. See outwardHeadCount.
  const count = outwardHeadCount(event);
  const place = placePhrase(event);
  const host = hostName(profile);
  // WHO IT GREETS (#138, owner's demo 11/15/2026): the contact person's first
  // name (a role like "Post Quartermaster" whole), else the business without its
  // " — City, ST" — the same reader as the "Send the details" text.
  const greet = vendorGreetingName({ ...(vendor || {}), name: vendor ? vendorDisplayName(vendor) : '' });
  const greeting = greet ? `Hi ${greet},` : 'Hi there,';
  // A BOOKED VENDOR IS NOT ASKED FOR A QUOTE (#138). The draft went to a
  // contracted caterer asking "are you available that date … your pricing?".
  // Once booked (Contracted / Deposit Paid / Confirmed / Booked / Paid) the note
  // confirms the details the host has on record; every line is optional and only
  // states a fact the event or vendor record holds.
  if (vendor && isVendorBooked(vendor)) {
    const lines = [greeting, ''];
    const what = [`Confirming the details for the ${type}`];
    if (date) what.push(`on ${date}`);
    if (place && place !== 'our place') what.push(`at ${place}`);
    lines.push(`${what.join(' ')}:`);
    const start = timePhrase(event);
    if (start) lines.push(`• Start: ${/^in the /.test(start) ? start.replace(/^in the /, '') : fmtClock(start) || start}`);
    if (count) lines.push(`• Guests: about ${count}`);
    const arrival = fmtClock(vendor.arrivalTime) || String(vendor.arrivalTime || '').trim();
    if (arrival) lines.push(`• Your arrival: ${arrival}`);
    const open = [];
    if (['required', 'requested'].includes(vendor.coiStatus) && vendor.coiWaived !== true) open.push('the certificate of insurance');
    if (Number(vendor.depositAmt) > 0 && !vendor.depositPaid) open.push('the deposit');
    if (open.length) lines.push('', `Still to sort out: ${open.join(' and ')}.`);
    if (/cater|food|bar|beverage|bak|cake|chef/i.test(cat)) lines.push(`I’ll send the final guest count closer to the date.`);
    guestNeedsFor(event).forEach((n) => lines.push('', n.note));
    if (rainVendorLine(event)) lines.push('', rainVendorLine(event));
    lines.push('', `Does all of that match what you have? ${thanksLine(event)}`);
    if (host) lines.push(host);
    return {
      subject: `${type[0].toUpperCase()}${type.slice(1)}${date ? ' · ' + date : ''} — confirming the details`,
      body: lines.join('\n').trim(),
      notice: guestCountNotice(event),
    };
  }
  const bits = [planningLine(event, type)];
  if (date)  bits.push(`on ${date}`);
  if (count) bits.push(`for about ${count} guests`);
  if (place && place !== 'our place') bits.push(`at ${place}`);
  const ask = `I’m looking for ${cat}. Are you available that date, and could you share your pricing and what’s included?`;
  const needs = guestNeedsFor(event).map((n) => n.note);
  const lines = [greeting, '', [`${bits.join(' ')}.`, rainVendorLine(event), ask].filter(Boolean).join(' '), '', ...(needs.length ? [...needs, ''] : []), thanksLine(event)];
  if (host) lines.push(host);
  // The other half of withholding: silently dropping the headcount would leave
  // the host believing the vendor was told one. `notice` is null when there is
  // nothing to say, so a surface can render it without a branch.
  return {
    subject: `${type[0].toUpperCase()}${type.slice(1)}${date ? ' · ' + date : ''} — ${cat} inquiry`,
    body: lines.join('\n').trim(),
    notice: guestCountNotice(event),
  };
}

// ── HELP ME FIND A VENUE (owner, 11/16/2026) ───────────────────────────────
// "Handle this for me", made honest. The app holds no venue listings, so it does
// the two things it truly can: search the event's own town on Google Maps, and
// write the inquiry the host sends to the places she finds — from facts she
// already gave, through the same outward headcount gate as every vendor note.

/** "Find local help near you" (ported from the frozen CRA host, 12/10/2026): a
 *  Google Maps search for a kind of vendor near the event's place. HONEST: it
 *  opens real search results, never a name, address or distance we made up.
 *  The anchor is eventGeoQuery's, the one place the list and weather read.
 *  null with no place to search near. */
export function vendorSearchUrl(category, anchor) {
  const what = vendorSearchWord(String(category || ''));
  const near = String(anchor || '').trim();
  if (!what || !near) return null;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(what + ' near ' + near);
}

/** Google Maps search for event venues in the event's town; null with no town. */
export function venueSearchUrl(event) {
  const vf = venueFor(event || {});
  const town = vf.city && !/^\d{5}$/.test(vf.city) ? (vf.state ? `${vf.city}, ${vf.state}` : vf.city) : (vf.zip || '');
  if (!town || vf.isPublic) return null; // no venues to search for at a park or a beach
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('event venues near ' + town);
}

/** The note she sends a venue she found. Null for an at-home event. */
export function draftVenueInquiry(given, profile) {
  if (!given) return null;
  const { past, event } = opening(given, profile);
  if (past) return past;
  const vf = venueFor(event);
  if (vf.isHome || vf.isPublic) return null;
  const type = eventWord(event, 'event');
  const date = fmtLongDate(event.date);
  const count = outwardHeadCount(event);
  const town = vf.city ? (vf.state ? `${vf.city}, ${vf.state}` : vf.city) : '';
  const bits = [planningLine(event, type)];
  if (date) bits.push(`on ${date}`);
  if (count) bits.push(`for about ${count} guests`);
  if (town) bits.push(`in ${town}`);
  // A restaurant, a bar or a hotel is asked for a table, not for a hall (W6; words approved 12/31/2026).
  const at = placeSetting(event);
  const table = ['restaurant', 'bar', 'hotel'].includes(at) && date && count;
  // "at 7:00 PM", never "at 19:00".
  const time = table ? inviteTime(event) : '';
  const ask = table
    ? `I’m planning ${aOccasion(type)} on ${date}${time ? ` ${/^(at|in) /i.test(time) ? time : `at ${time}`}` : ''} for about ${count} guests. Do you have a table or a private room open? Could you tell me about a set menu${isSolemnEvent(event) ? ' and any minimum' : ', any minimum, and whether we can bring a cake'}?`
    : `${bits.join(' ')}. I’m looking for a venue. Is that date open, and could you share your pricing, how many people the space holds, and what’s included?`;
  const needs = [...guestNeedsFor(event).map((n) => n.note), ...(event.venueStepFree === false ? ['Is there a ramp or another step-free door we can use?'] : [])];
  const lines = ['Hi there,', '', ask, '', ...(needs.length ? [...needs, ''] : []), thanksLine(event)];
  const host = hostName(profile);
  if (host) lines.push(host);
  return {
    subject: `${type[0].toUpperCase()}${type.slice(1)}${date ? ' · ' + date : ''} — venue inquiry`,
    body: lines.join('\n').trim(),
    notice: guestCountNotice(event),
  };
}

// #3 — the thank-yous. One warm note the host sends to guests / anyone who helped.
export function draftThankYou(given, profile) {
  if (!given) return { subject: '', body: '' };
  const event = asHerOwn(given, profile);
  const honoree = (event.honoree ? String(event.honoree) : '').trim();
  const type = (event.type ? String(event.type) : 'celebration').toLowerCase();
  const host = hostName(profile);
  // Somber events get gratitude for PRESENCE, never for "celebrating."
  if (isSolemnEvent(event)) {
    const lines = [
      `Thank you for being with us as we remembered ${honoree || 'our loved one'}.`,
      'Your presence and kindness meant more to us than words can say.',
    ];
    if (host) lines.push('', `With heartfelt thanks,\n${host}`);
    return { subject: `Thank you${honoree ? ' — remembering ' + honoree : ''}`, body: lines.join('\n').trim() };
  }
  if (isWorkEvent(event)) {
    const body = [`Thank you for joining us for the ${type}. We appreciate your time.`, ...(host ? ['', `Best,\n${host}`] : [])].join('\n');
    return { subject: 'Thank you for joining us', body };
  }
  const thing = planThing(event, honoree, type);
  const lines = [
    `Thank you so much for celebrating ${thing} with us.`,
    'It meant the world to have you there — we’re so grateful for you.',
  ];
  const tagLine = hashtagLine(event);
  if (tagLine) lines.push('', tagLine);
  if (host) lines.push('', `With love,\n${host}`);
  return { subject: `Thank you — ${thing}`, body: lines.join('\n').trim() };
}

// RSVP chase — a gentle nudge to the people who haven't replied yet. The single
// highest-leverage do-it-for-me: replies grow the headcount that sizes everything.
// opts.rsvpUrl points them back to the hosted page (so the count comes back).
export function draftRsvpChase(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const v = inviteVoice(event);
  const date = fmtLongDate(event.date);
  const time = timePhrase(event);
  const host = hostName(profile);
  const rsvpUrl = (opts && opts.rsvpUrl) ? String(opts.rsvpUrl).trim() : '';
  const honoree = (event.honoree ? String(event.honoree) : '').trim();
  const type = (event.type ? String(event.type) : 'get-together').toLowerCase();
  const thing = planThing(event, honoree, type);
  // "on Tuesday, December 1 at 4:00 PM", never "December 1 16:00" (owner copy check, 11/19/2026).
  const whenBit = date ? ` on ${date}${time ? (fmtClock(time) ? ' at ' + fmtClock(time) : ' ' + time) : ''}` : '';
  const lines = [];
  if (v.sombre) {
    lines.push(`Hi — just a gentle note: we’re gathering for ${thing}${whenBit}.`);
    lines.push('If you’re able to join us it would mean a great deal — please let us know when you can.');
  } else {
    lines.push(`Hi! Just a friendly nudge — we’d love to have you at ${thing}${whenBit}.`);
    lines.push('Could you let us know if you can make it when you get a sec?');
  }
  // A NOTE FROM HER, NOT A CAMPAIGN (owner decisions 12/1/2026): the nudge
  // landed in Gmail's Promotions tab while the invite landed in Updates. The
  // subject asks the way she would ("Can you make it to ...?", not "Quick RSVP
  // nudge — ...") and the one link is introduced plainly, not "Tap here".
  if (rsvpUrl) { lines.push('', 'You can reply here:', rsvpUrl); }
  if (host) { lines.push('', v.sombre ? `— ${host}` : `Thanks!\n${host}`); }
  return { subject: v.sombre ? `A note about ${thing}` : `Can you make it to ${thing}?`, body: lines.join('\n').trim() };
}

// "16:00" or "4:00 PM" → "4:00 PM"; blank or unreadable → ''. The shared
// reader (lib/clock): this copy read only "16:00", so the RSVP nudge wrote
// "November 21 4:00 PM" with no "at" for a plan made from a sentence.
const fmtClock = clock12;

// Day-of helper brief — from the run-of-show, the app writes "here's everyone's part"
// the host drops in the group chat the night before. Grounded in the ROS owners + cues.
export function draftHelperBrief(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ros = Array.isArray(event.ros) ? event.ros : (Array.isArray(opts.ros) ? opts.ros : []);
  const date = fmtLongDate(event.date);
  const host = hostName(profile);
  const name = (event.name ? String(event.name) : '').trim() || subjectThing(event);
  // group cues by owner, preserving time order
  const order = [];
  const byOwner = new Map();
  for (const r of ros) {
    if (!r) continue;
    const seg = (r.segment ? String(r.segment) : '').trim();
    if (!seg) continue;
    const owner = (r.owner ? String(r.owner) : '').trim() || 'Everyone';
    if (!byOwner.has(owner)) { byOwner.set(owner, []); order.push(owner); }
    byOwner.get(owner).push({ t: fmtClock(r.time), seg });
  }
  // The subject names the event; the shell shows it as the first line, so the
  // body does not name it again (owner live check 12/5/2026, D9: "(copy)" twice).
  const lines = [`Thanks for helping out${date ? ` on ${date}` : ''} — here’s everyone’s part:`, ''];
  if (order.length === 0) {
    lines.push('(The run of the day isn’t filled in yet — I’ll send it once it is.)');
  } else {
    for (const owner of order) {
      lines.push(`${owner}:`);
      for (const c of byOwner.get(owner)) lines.push(`  • ${c.t ? c.t + ' — ' : ''}${c.seg}`);
      lines.push('');
    }
    lines.push(isSolemnEvent(event) ? 'Text me if anything comes up.' : 'You’ve got this — text me if anything comes up!');
  }
  // Incident lines (host ask 2026-07-28) — the two facts helpers most need in a
  // bad moment, from the SAME sourced composer the Day stage renders (ONE
  // source of truth, incidentPlanFor): the words for 911, and the water-watcher
  // rule when the event has water + kids. Never a diagnosis, never invented.
  try {
    const ip = incidentPlanFor(event);
    const call = (ip.lines || []).find((l) => l.key === 'call');
    const water = (ip.lines || []).find((l) => l.key === 'water');
    if (call || water) {
      lines.push('', 'If something goes wrong:');
      if (call) lines.push(`  • ${call.text}`);
      if (water) lines.push(`  • ${water.text}`);
    }
  } catch { /* incident plan is additive — the brief stands without it */ }
  if (host) lines.push('', `— ${host}`);
  return { subject: `The plan for ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// ─── THE ONE HELPER MESSAGE (owner, 12/18/2026: "we shouldn't have several
// paths doing different things") ──────────────────────────────────────────────
// ONE person's own message: who they are, what the day is and where, what they
// are helping with AND what they bring, their own times, and (when there is
// one) their confirm link. Every door that writes to a helper — "Draft helper
// messages", "Send <name> their job", "Email <name> their job" — reads this and
// nothing else. It replaces three composers (draftHelperConfirm, buildHelperAsk,
// the checklist row's server-composed email).
//
// `helper` is one deduped entry from deriveHelperResponsibilities(event).helpers.
// `responsibilities` is that SAME person's rows from .responsibilities (the one
// reader; explicit param so this stays a pure formatter). `dayRows` are the
// run-of-show rows that carry their name (helperDayRows). `link` is the helper's
// own confirm page (?helper=CODE), or '' when none was made.
// Never invents what they are covering, nor an hour the host did not give.

// The invite's allergen chips (InviteV2 ALLERGENS) and the host's own diet
// counts (dietRows DIET_TAGS), each to the word a cook uses. Diets that are
// preferences, not allergies (Gluten-free, Dairy-free, Vegan…), are left out:
// "a guest is allergic" must be true when it is said.
const GUEST_ALLERGEN = {
  peanut: 'nut', 'tree nuts': 'nut', milk: 'dairy', egg: 'egg', fish: 'fish',
  shellfish: 'shellfish', soy: 'soy', 'wheat / gluten': 'gluten', sesame: 'sesame',
  // what the host types on a guest (the plan's own tag names, and "dairy")
  dairy: 'dairy', 'nut allergy': 'nut', 'egg allergy': 'egg', 'soy allergy': 'soy',
  'fish allergy': 'fish', 'sesame allergy': 'sesame', 'milk allergy': 'dairy',
};
const DIET_ALLERGEN = { 'Nut allergy': 'nut', Shellfish: 'shellfish', 'Egg allergy': 'egg', 'Soy allergy': 'soy',
  'Fish allergy': 'fish', 'Sesame allergy': 'sesame', 'Milk allergy': 'dairy' };
const joinAnd = (xs) => (xs.length <= 1 ? xs.join('')
  : xs.length === 2 ? `${xs[0]} and ${xs[1]}`
    : `${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]}`);

/** "keep it nut-free, a guest is allergic" — or '' when the plan knows of none. Names the allergen, never the guest. */
export function helperAllergyNote(event) {
  const ev = event || {};
  const words = new Set();
  let guestsWith = 0;
  for (const g of (Array.isArray(ev.guests) ? ev.guests : [])) {
    const mine = (Array.isArray(g && g.allergens) ? g.allergens : [])
      .map((a) => GUEST_ALLERGEN[String(a || '').trim().toLowerCase()]).filter(Boolean);
    // Typed in her notes, or a plus-one's (audit 12/19): the plan's one reader, per person.
    const people = g && !/^n/i.test(String(g.rsvp || ''))
      ? personNeeds(g).map((p) => [...p.tags.map((t) => DIET_ALLERGEN[t]).filter(Boolean),
        ...(p.otherAllergies.includes(CELIAC_TAG) ? ['gluten'] : [])]) : [];
    people[0] = [...mine, ...(people[0] || [])];
    for (const theirs of people) {
      if (theirs.length) guestsWith += 1;
      theirs.forEach((w) => words.add(w));
    }
  }
  let counted = 0;
  const dc = (ev.dietCounts && typeof ev.dietCounts === 'object') ? ev.dietCounts : {};
  for (const [tag, word] of Object.entries(DIET_ALLERGEN)) {
    const n = Number(dc[tag]) || 0;
    if (n > 0) { counted += n; words.add(word); }
  }
  // The host's own ticks (a copied plan's wait for her word).
  if (!ev.allergiesAskAgain) for (const c of allergyChoicesOf(ev)) if (DIET_ALLERGEN[c]) words.add(DIET_ALLERGEN[c]);
  // A count named "Celiac" is gluten, said once: it is no second allergy.
  if ((!ev.allergiesAskAgain && allergyChoicesOf(ev).includes('Celiac')) || Object.entries(dc).some(([k, n]) => isCeliacWord(k) && Number(n) > 0)) words.add('gluten');
  for (const [k, n] of Object.entries(dc)) if (isCeliacWord(k)) counted += Number(n) || 0;
  // One the words above cannot name is never left out in silence, and never named to the helper.
  const rest = Object.fromEntries(Object.entries(dc).filter(([k]) => !isCeliacWord(k)));
  const more = briefAllergyExtras({ ...ev, dietCounts: rest })[BRIEF_ASK] > 0;
  // The host's own typed count the list cannot read is a food need, never called an allergy; guests' unread notes stay out.
  const need = !more && hostFoodNotes(ev).length > 0;
  if (!words.size) return more ? 'a guest has a food allergy, ask me what to leave out' : need ? 'a guest has a food need, ask me before you make it' : '';
  const people = Math.max(guestsWith, counted);
  const free = joinAnd([...words].sort().map((w) => `${w}-free`));
  return `keep it ${free}, ${people > 1 ? 'guests are' : 'a guest is'} allergic${more ? '; there’s another allergy too, ask me what to leave out' : ''}${need ? '; there’s another food need too, ask me before you make it' : ''}`;
}
const CARRY = { hot: 'bring it hot, wrapped in towels', cold: 'bring it cold, in a cooler' };

const rowText = (r) => String((r && (r.segment || r.label || r.title)) || '').trim();

/**
 * The run-of-show rows with THIS helper's name on them: the exact name, or an
 * unambiguous first name (4+ letters) on a row the host authored. Host times
 * only. `rows` is effectiveRos(event).
 */
export function helperDayRows(rows, helper) {
  const hn = String((helper && helper.name) || '').trim().toLowerCase();
  const first = hn.split(/\s+/)[0] || '';
  return (Array.isArray(rows) ? rows : []).filter((r) => {
    const o = String((r && r.owner) || '').trim().toLowerCase();
    return !!o && !!rowText(r) && (o === hn || (first.length >= 4 && o === first));
  });
}

export function draftHelperMessage(given, profile, helper, { responsibilities, dayRows, link } = {}) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  if (!event || !helper) return { subject: '', body: '' };
  const host = hostName(profile);
  const name = (event.name ? String(event.name) : '').trim() || subjectThing(event);
  // The one first-name reader (inviteBatch.greetingName): "Aunt Rose" is
  // "Aunt Rose", never "Aunt".
  const who = greetingName(helper.name) || 'there';

  // WHEN and WHERE, once. The place is placeLine (the guest-facing line: the
  // venue with its address once, never "Hall, 12 Elm St (12 Elm St)").
  const date = fmtLongSpan(event);
  const tp = timePhrase(event);
  const when = [date ? `on ${date}` : '', clock12(tp) ? `at ${clock12(tp)}` : tp].filter(Boolean).join(' ');
  const place = placeLine(event);
  const opener = `Hi ${who} — you’re helping out${when ? ` ${when}` : ''}${place ? `${when ? ',' : ''} at ${place}` : ''}.`;

  // THEIR TIMES: a job that is a run-of-show row carries its hour on its own
  // line; a row with their name that is not already one of their jobs goes
  // under "Your times on the day". The row's text is `segment`.
  const rows = (Array.isArray(dayRows) ? dayRows : []).filter((r) => rowText(r));
  const usedRow = new Set();
  const timeFor = (r) => {
    const i = rows.findIndex((d, ix) => !usedRow.has(ix) && ((r.itemId != null && d.id != null && String(d.id) === String(r.itemId)) || rowText(d).toLowerCase() === String(r.label || '').trim().toLowerCase()));
    if (i < 0) return '';
    usedRow.add(i);
    return clock12(rows[i].time || rows[i].when);
  };
  const allergy = helperAllergyNote(event);
  const seen = new Set();
  const items = [];
  for (const r of (Array.isArray(responsibilities) ? responsibilities : [])) {
    const label = String((r && r.label) || '').trim();
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const notes = [];
    if (r.itemType === 'food' || r.kind === 'food') {
      if (allergy) notes.push(allergy);
      if (CARRY[r.carry]) notes.push(CARRY[r.carry]);
    }
    const t = timeFor(r);
    items.push(`  • ${label}${t ? ` — ${t}` : ''}${notes.length ? ` — ${notes.join('; ')}` : ''}`);
  }
  const times = rows.filter((_r, ix) => !usedRow.has(ix))
    .map((r) => { const t = clock12(r.time || r.when); return `  • ${t ? `${t} — ` : ''}${rowText(r)}`; })
    .filter((line, ix, all) => all.indexOf(line) === ix);

  const lines = [opener];
  if (items.length) { lines.push('', 'You’re on for:'); items.forEach((i) => lines.push(i)); }
  if (times.length) { lines.push('', 'Your times on the day:'); times.forEach((t) => lines.push(t)); }
  const url = String(link || '').trim();
  if (items.length + times.length) {
    lines.push('', url
      ? 'Can you do it? Tap “I can do it” or “I can’t” here: ' + url
      : `Can you confirm you’re still good for ${items.length + times.length === 1 ? 'this' : 'these'}?`);
  } else {
    lines.push('', url
      ? 'Can you do it? Tap “I can do it” or “I can’t” here: ' + url
      : 'Just confirming you’re still able to help out.');
  }
  lines.push('', 'Thanks so much for helping out!');
  if (host) lines.push('', `— ${host}`);
  return { subject: `Quick confirm for ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// Dietary note to the cook/caterer — from the guests' own dietary/needs fields, the app
// writes the "here's what the table needs" note. Never invents needs; honest when none.
export function draftDietaryNote(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const guests = Array.isArray(event.guests) ? event.guests : (Array.isArray(opts.guests) ? opts.guests : []);
  const host = hostName(profile);
  const coming = guestTally({ guests }).coming; // people, not replies
  // One reader of needs: chosen allergens, diets, and a plus-one are named too.
  const withNeeds = guests.filter(Boolean).flatMap((g) => personNeeds(g))
    .map((p) => ({ name: p.name, text: [...p.items, ...(p.tags.length && p.meal && !p.items.some((i) => i.toLowerCase() === p.meal.toLowerCase()) ? [p.meal] : [])].join(', ') }))
    .filter((p) => p.text);
  const lines = [];
  // The host's own allergies (chips, counts) are needs too: a note that said "none" with a Nut allergy picked would be false.
  const hostA = hostAllergyNames(event);
  // Her diets too (GAPS4 #4, 12/30/2026): four vegans counted, and the cook read "no special dietary needs".
  const hostD = hostDietNames(event);
  if (withNeeds.length === 0 && (hostA.length || hostD.length)) {
    lines.push(`Quick note for the food${coming ? ` — we’re expecting about ${coming}` : ''}.`);
    if (hostA.length) lines.push(`Allergies to plan for: ${hostA.join(', ')}.`);
    if (hostD.length) lines.push(`Diets to plan for: ${hostD.join(', ')}.`);
    lines[lines.length - 1] += ' I’ll let you know if that changes.';
  } else if (withNeeds.length === 0) {
    lines.push(`Quick note for the food${coming ? ` — we’re expecting about ${coming}` : ''}.`);
    lines.push('No special dietary needs to flag so far — I’ll let you know if that changes.');
  } else {
    lines.push(`A few dietary notes for the food${coming ? ` (about ${coming} guests)` : ''}:`);
    for (const g of withNeeds) lines.push(`• ${g.name || 'A guest'}: ${g.text}`);
    if (hostA.length) lines.push(`• Allergies to plan for: ${hostA.join(', ')}`);
    if (hostD.length) lines.push(`• Diets to plan for: ${hostD.join(', ')}`);
    lines.push('', 'Thanks so much for accommodating these!');
  }
  if (host) lines.push('', host);
  return { subject: 'Dietary notes for the food', body: lines.join('\n').trim() };
}

// Recap keepsake — a warm, shareable few lines the host WANTS to send round after the
// event ("Maya's Graduation — thank you"). Grounded in the event + its heart; tone
// follows the occasion (somber events get remembrance, not "it was everything!").
export function draftRecap(given, profile) {
  if (!given) return { subject: '', body: '' };
  const event = asHerOwn(given, profile);
  const v = inviteVoice(event);
  const name = (event.name ? String(event.name) : '').trim() || subjectThing(event);
  const date = fmtLongDate(event.date);
  const honoree = (event.honoree ? String(event.honoree) : '').trim();
  const host = hostName(profile);
  const mh = (event.must_have_moment ? String(event.must_have_moment) : '').trim();
  const mhMeaningful = mh && mh.split(/\s+/).filter(Boolean).length >= 2;
  const lines = [v.emoji ? `${v.emoji} ${name}` : name];
  if (date) lines.push(date);
  lines.push('');
  if (v.sombre) {
    lines.push(honoree ? `We came together to remember ${honoree}.` : 'We came together to remember and hold each other close.');
    if (mhMeaningful) lines.push(`At the heart of it: ${mh.replace(/\.$/, '')}.`);
    lines.push('Thank you to everyone who was there — it meant everything.');
  } else if (isWorkEvent(event)) {
    lines.push(`Thank you for being part of the ${String(event.type).toLowerCase()}.`);
  } else {
    if (mhMeaningful) lines.push(`At the heart of it: ${mh.replace(/\.$/, '')}.`);
    lines.push('What a day — and getting to share it with the people we love made it.');
    lines.push('Thank you for being part of it.');
  }
  if (host) { lines.push(''); lines.push(`— ${host}`); }
  return { subject: v.sombre ? `Remembering — ${name}` : `${name} — thank you`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// Shopping list — the clearest "do, don't advise" win. The food plan already computes
// every item AND quantity; instead of making the host read it off a screen, we WRITE
// the list they take to the store or hand to whoever's shopping. But a flat checklist
// makes the host re-plan their route in their head; a STORE-GROUPED, logically-ordered
// list does that thinking for them. opts.items is the richer food-plan spread (see
// buildShoppingPlan). Pure, no invention; we never name a real store, price, or distance.

const CATEGORY_ORDER = ['food', 'beverage', 'cleanup', 'logistics', 'rental', 'other'];
const WAREHOUSE_RE = /costco|sam'?s|warehouse|bj'?s/i;

// HONEST integrations for the shopping list. We NEVER fabricate a store name, address,
// or distance. Instead we emit LIVE LINKS that resolve to real stores/distances at tap
// time — a Maps search ("grocery near <host's address>") opens the actual nearby stores
// WITH their real distances, and grocery-delivery entry points let the host send the
// list off for pickup/delivery. NOTE: these order links open each retailer's storefront;
// they do NOT pre-fill a cart — a true one-tap pre-filled cart requires each retailer's
// own API (Instacart/Walmart/Amazon), which is future work.
// The retailers and URLs are the ONE table's (lib/retailers.js, P4-1 12/17/2026); only the choice of three lives here.
const ORDER_LINKS = ['instacart', 'walmart', 'amazon-fresh'].map((id) => ({ label: retailerById(id).label, url: retailerSearchUrl(id, 'grocery') }));

function catRank(c) {
  const i = CATEGORY_ORDER.indexOf((c ? String(c) : 'other').toLowerCase());
  return i === -1 ? CATEGORY_ORDER.indexOf('other') : i;
}

// localityAnchor — sanitize a place string into a clean, geocodable locality for a maps
// "near X" search. Host-facing venue labels often carry chrome the user should never see
// in a search query or a copyable list, e.g. "My place — Atlanta, Georgia" or
// "Backyard – Pasadena, MD". Strip the chrome and keep the geographic segment (the part
// that reads like "City, ST"). If no segment looks geographic (e.g. "Hartwell Legal Aid —
// Main Conference Room"), leave the string untouched — never guess a location.
export function localityAnchor(raw) {
  const s = String(raw || '').trim();
  if (!s || !/\s[—–-]\s/.test(s)) return s;
  const parts = s.split(/\s[—–-]\s/).map((p) => p.trim()).filter(Boolean);
  const geo = [...parts].reverse().find((p) => /,\s*[A-Za-z]/.test(p) || /\b[A-Z]{2}\b/.test(p));
  return geo || s;
}

// buildShoppingPlan — the pure engine. Takes the richer item spread and returns a
// structured store-grouped plan, collapsed onto as few stores as possible (fewest
// trips). Never invents a store name/price/distance — distance stays null for a later
// caller to fill once we actually compute it.
export function buildShoppingPlan(items, opts = {}) {
  const all = (Array.isArray(items) ? items : []).filter((x) => x && String(x.name || '').trim());
  // anchor = the host's address or "City, ST" (may be empty). When present, each store
  // section gets a real Maps search link that opens the actual nearby stores of that type
  // WITH distances. When empty, we degrade to null — never a fabricated "Kroger 1.2 mi".
  // Sanitize first so venue chrome ("My place — Atlanta, GA") never leaks into the query
  // or the copyable list as an ugly percent-encoded blob.
  const anchor = localityAnchor(String((opts && opts.anchor) || '').trim());
  const mapLinkFor = (storeType) => anchor
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(storeType) + ' near ' + anchor)
    : null;
  // 1. partition day-of (grab the morning of) from the rest.
  const dayOf = all.filter((i) => i.buyAt === 'T0');
  const rest = all.filter((i) => i.buyAt !== 'T0');

  // 2. FEWEST-TRIPS store assignment. Score each store-type by coverage (how many items
  // list it anywhere), tie-break by earliest position seen, then alphabetical.
  const coverage = new Map();   // store -> count of items listing it
  const earliest = new Map();   // store -> best (lowest) index seen in a where[]
  for (const it of rest) {
    const where = Array.isArray(it.where) ? it.where.filter((w) => String(w || '').trim()) : [];
    where.forEach((w, idx) => {
      const s = String(w).trim();
      coverage.set(s, (coverage.get(s) || 0) + 1);
      if (!earliest.has(s) || idx < earliest.get(s)) earliest.set(s, idx);
    });
  }
  const rank = (a, b) => {
    const ca = coverage.get(a) || 0, cb = coverage.get(b) || 0;
    if (cb !== ca) return cb - ca;                              // coverage desc
    const ea = earliest.has(a) ? earliest.get(a) : 99, eb = earliest.has(b) ? earliest.get(b) : 99;
    if (ea !== eb) return ea - eb;                              // earliest position
    return a < b ? -1 : a > b ? 1 : 0;                          // alphabetical
  };
  // Greedily assign each item to the highest-ranked store that appears in its own where[].
  const buckets = new Map();    // store -> [items]
  for (const it of rest) {
    const where = Array.isArray(it.where) ? it.where.filter((w) => String(w || '').trim()).map((w) => String(w).trim()) : [];
    let store = 'Anywhere';
    if (where.length) {
      store = where.slice().sort(rank)[0];
    }
    if (!buckets.has(store)) buckets.set(store, []);
    buckets.get(store).push(it);
  }

  // 3. order stores by item count desc, then store name; within a store: forgotten desc,
  // category order, name asc.
  const itemSort = (a, b) => {
    const fa = a.forgotten ? 1 : 0, fb = b.forgotten ? 1 : 0;
    if (fb !== fa) return fb - fa;
    const ra = catRank(a.category), rb = catRank(b.category);
    if (ra !== rb) return ra - rb;
    const na = String(a.name).trim().toLowerCase(), nb = String(b.name).trim().toLowerCase();
    return na < nb ? -1 : na > nb ? 1 : 0;
  };
  const stores = Array.from(buckets.entries())
    .map(([store, its]) => ({ store, distance: null, mapLink: mapLinkFor(store), items: its.slice().sort(itemSort) }))
    .sort((a, b) => {
      if (b.items.length !== a.items.length) return b.items.length - a.items.length;
      return a.store < b.store ? -1 : a.store > b.store ? 1 : 0;
    });

  // 4. day-of order: forgotten desc, then name asc.
  const dayOfSorted = dayOf.slice().sort((a, b) => {
    const fa = a.forgotten ? 1 : 0, fb = b.forgotten ? 1 : 0;
    if (fb !== fa) return fb - fa;
    const na = String(a.name).trim().toLowerCase(), nb = String(b.name).trim().toLowerCase();
    return na < nb ? -1 : na > nb ? 1 : 0;
  });

  const storeCount = stores.length;

  // 5. decisions — max 3, only when genuinely applicable.
  const decisions = [];
  if (storeCount >= 2) {
    const [a, b] = stores;
    decisions.push(`This is a ${storeCount}-store run: ${a.store} (${a.items.length} item${a.items.length === 1 ? '' : 's'}) + ${b.store} (${b.items.length}). Costco-type stops save the most.`);
  }
  const bulky = all.find((i) => Array.isArray(i.where) && i.where.some((w) => WAREHOUSE_RE.test(String(w || ''))) && Number(i.qty) >= 10);
  if (bulky) {
    decisions.push(`${String(bulky.name).trim()} is cheaper in bulk — a warehouse run pays off when the quantity is this large.`);
  }
  if (opts.headcountLoose === true) {
    const g = (opts.guests != null && opts.guests !== '') ? opts.guests : 'your';
    decisions.push(`Quantities assume ${g} guests — final headcount changes proteins + ice the most.`);
  }
  const trimmed = decisions.slice(0, 3);

  // 6. est total range — MODELED, only when enough items carry both costLow + costHigh.
  const withCost = all.filter((i) => i.costLow != null && i.costHigh != null && i.costLow !== '' && i.costHigh !== '');
  let estTotalRange = null;
  if (withCost.length && withCost.length >= Math.ceil(all.length / 2)) {
    const low = withCost.reduce((s, i) => s + Number(i.costLow), 0);
    const high = withCost.reduce((s, i) => s + Number(i.costHigh), 0);
    if (Number.isFinite(low) && Number.isFinite(high)) estTotalRange = [low, high];
  }

  return { stores, dayOf: dayOfSorted, decisions: trimmed, estTotalRange, storeCount, orderLinks: ORDER_LINKS };
}

export function draftShoppingList(event, profile, opts = {}) {
  if (!event) return { subject: '', body: '' };
  const items = Array.isArray(opts.items) ? opts.items.filter((x) => x && String(x.name || '').trim()) : [];
  const name = (event.name ? String(event.name) : '').trim() || subjectThing(event);
  const count = headCount(event);
  const qtyOf = (i) => {
    // When the engine computed a bulk recommendation (e.g. "1 bushel" instead of "9 dozen
    // for crabs"), prefer that unit for the shopping list so the host sees what to actually
    // order — not a raw serving-unit quantity they'd have to convert themselves.
    if (i.bulkRecommendation) {
      const r = i.bulkRecommendation;
      return r.unitLabel || `${r.qty} ${r.unit}`;
    }
    const q = i.qty; const u = (i.unit ? String(i.unit) : '').trim();
    return (q != null && q !== '' && Number(q) > 0) ? `${q}${u ? ' ' + u : ''}` : '';
  };
  // honest-empty: menu not set yet (preserve existing behavior).
  if (items.length === 0) {
    const lines = [`Shopping List — ${name}`, '', 'Your menu isn’t set yet — pick your food and I’ll build the list.'];
    return { subject: `Shopping list — ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  }
  // everything already checked off → ready.
  if (items.every((i) => i.got)) {
    const lines = [`Shopping List — ${name}`, '', 'Everything’s checked off — you’re ready.'];
    return { subject: `Shopping list — ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  }
  // build from the structured plan, rendering only what's still needed.
  const need = items.filter((i) => !i.got);
  const plan = buildShoppingPlan(need, opts);
  const renderItem = (i) => {
    const q = qtyOf(i);
    const star = i.forgotten ? '  (often forgotten)' : '';
    // The "because" — the per-person rate this quantity was scaled from (authored
    // in the playbook, never invented). Only shown alongside a real quantity, so a
    // bare item never reads "· ½ lb/guest" with nothing to explain.
    const basis = q && i.basis ? `  · ${String(i.basis).trim()}` : '';
    return `[ ] ${String(i.name).trim()}${q ? ` — ${q}` : ''}${basis}${star}`;
  };
  const header = `Shopping List — ${name}${count ? ` (${count} guests)` : ''}`;
  const lines = [header, ''];
  // single most useful decision line for text.
  if (plan.decisions.length) { lines.push(plan.decisions[0]); lines.push(''); }
  for (const s of plan.stores) {
    lines.push(String(s.store).toUpperCase());
    // Honest store finder: a live Maps link that opens the real nearby stores of this
    // type WITH distances — only when the host gave us an anchor. Never a fake address.
    if (s.mapLink) lines.push(`Find one near you: ${s.mapLink}`);
    for (const it of s.items) lines.push(renderItem(it));
    lines.push('');
  }
  if (plan.dayOf.length) {
    lines.push('DAY-OF (grab the morning of)');
    for (const it of plan.dayOf) lines.push(renderItem(it));
    lines.push('');
  }
  // Send-to-store: one clean delivery/pickup entry point in the text (Instacart). The
  // other retailers ride along in the structured orderLinks for the UI to surface.
  if (plan.orderLinks && plan.orderLinks.length) {
    const ic = plan.orderLinks.find((l) => l.label === 'Instacart') || plan.orderLinks[0];
    if (ic) { lines.push(`Order for pickup/delivery: ${ic.label} ${ic.url}`); lines.push(''); }
  }
  if (plan.estTotalRange) {
    lines.push(`Estimated total ~$${plan.estTotalRange[0]}–$${plan.estTotalRange[1]} (modeled, not live prices)`);
  }
  return { subject: `Shopping list — ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// Day-before details — the logistics blast every host sends the night before (where,
// when, what to bring). Kills the day-of "what's the address?" texts. From venue/date/
// time the host already gave us; opts.rsvpUrl optional. Never invents parking/bring info.
export function draftDayBeforeDetails(given, profile, opts = {}) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const v = inviteVoice(event);
  const name = subjectThing(event);
  const date = fmtLongDate(event.date);
  const time = inviteTime(event);
  // The street rides along (owner, 12/11/2026: "Our place" alone costs a guest
  // the way there) — placeLine, the same line the invite prints.
  const place = placeLine(event);
  const host = hostName(profile);
  const when = [date, time].filter(Boolean).join(' · ');
  // Only a real, host-provided "bring" note — never invented.
  const bring = String((event.guestBring || event.whatToBring || event.bringNote || '')).trim();
  const lines = [v.sombre ? `A few details for ${name}` : `See you soon! A few details for ${name}:`, ''];
  if (when)  lines.push(when);
  if (place) lines.push(place.charAt(0).toUpperCase() + place.slice(1));
  if (secondPlaceLine(event)) lines.push(secondPlaceLine(event));
  if (bring) lines.push(`Bring: ${bring}`);
  lines.push('');
  lines.push(v.sombre ? 'Thank you for being with us.' : 'Can’t wait to see you!');
  if (host) { lines.push(''); lines.push(`— ${host}`); }
  return { subject: v.sombre ? `Details — ${name}` : `See you soon — ${name}`, body: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// Vendor reconfirm — the day-before "still on for Saturday?" note to a BOOKED vendor.
// Reuses the vendor + event facts; name optional (a no-name note reads "Hi there," so
// one card can serve several vendors). Practical, anxiety-reducing.
export function draftVendorReconfirm(given, vendor, profile) {
  if (!given) return { subject: '', body: '' };
  const { past, event } = opening(given, profile);
  if (past) return past;
  const name = (vendor && vendor.name ? String(vendor.name) : '').trim();
  const date = fmtLongDate(event.date);
  const time = inviteTime(event);
  const place = placePhrase(event);
  const host = hostName(profile);
  const arrival = String((vendor && (vendor.arrivalTime || vendor.loadIn || vendor.arrival)) || '').trim();
  const kind = vendorKind(vendor || {});
  if (kind.card === 'plan') return draftRideLine(event, vendor);
  const greeting = name ? `Hi ${name},` : 'Hi there,';
  const where = place && place !== 'our place' ? ` at ${place}` : '';
  // With no time on the card the note ASKS for it, and never says all is set (12/28/2026).
  const asking = !arrival && kind.time && kind.time.question;
  const lines = [greeting, '', asking
    ? `About ${date || 'the event'}${where}: ${kind.time.question}`
    : `Just confirming we’re all set for ${date || 'the event'}${where}.`];
  if (arrival) lines.push(`Planned arrival/setup: ${arrival}.`);
  else if (time) lines.push(isSolemnEvent(event) ? `We begin at ${time}.` : `Things kick off ${time}.`);
  // The closing: the question for her vendor when the time is known, and nothing cheerful on a mourning day.
  const closing = [asking ? '' : 'Anything you need from us beforehand?', isSolemnEvent(event) ? '' : 'Looking forward to it.'].filter(Boolean).join(' ');
  if (closing) lines.push(closing);
  lines.push('', thanksLine(event));
  if (host) lines.push(host);
  return { subject: `Confirming ${date || 'our date'}${name ? ' — ' + name : ''}`, body: lines.join('\n').trim() };
}

// Rides home: the reader is the guest, not a vendor. Only what the host saved.
export function draftRideLine(given, ride) {
  if (!given) return { subject: '', body: '' };
  const { past } = opening(given, null);
  if (past) return past;
  const r = ride || {};
  const spot = String(r.ridePickup || '').trim();
  const from = clock12(rideFrom(r)) || '';
  const pays = r.ridePays === 'host' ? 'I’m paying for rides.' : r.ridePays === 'guests' ? 'Please order your own ride.' : '';
  const lines = ['Getting home:'];
  if (spot) lines.push(`Pickup spot: ${spot}.`);
  if (from) lines.push(`Rides home from ${from}.`);
  lines.push(`You can try Uber or Lyft.${pays ? ' ' + pays : ''}`);
  lines.push('Tell me if you need a ride.');
  return { subject: 'Getting home', body: lines.join('\n') };
}

// hasToastMaterial — does the host's own words give us anything to shape a toast from?
// (We never fabricate a speech; the card only appears when there's real material.)
export function hasToastMaterial(event) {
  if (!event) return false;
  return !!(String(event.honoree || '').trim() || String(event.honoree_story || '').trim()
    || String(event.meaning_why || '').trim() || String(event.feeling_words || '').trim());
}

// The toast — the one thing hosts dread. We draft a SHORT starting point from the host's
// OWN words (honoree, the story, why it matters) — shaping, never inventing, never a
// generated monologue. Hard cap: 5 spoken lines. The host edits/polishes from here.
export function draftToast(event, profile) {
  if (!event) return { subject: '', body: '' };
  const honoree = String(event.honoree || '').trim();
  // MID-SENTENCE, A LEADING ARTICLE IS LOWER CASE (owner, 12/8/2026): the host
  // typed "The whole family" as the answer to "Who is it for?", which is right
  // at the start of a field and wrong inside a sentence — the toast read
  // "Tonight is about The whole family." Only the article moves; the name
  // after it ("the Johnsons", "the Class of 2007") keeps its own capitals.
  const inLine = honoree.replace(/^(The|A|An)(?=\s)/, (a) => a.toLowerCase());
  // Trim a host line to one short, speakable beat: first sentence, or ~120 chars on a
  // word boundary. Never lengthen, never invent — just shorten.
  const speakable = (raw) => {
    let s = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!s) return '';
    const stop = s.search(/[.!?]/);
    if (stop !== -1 && stop <= 120) s = s.slice(0, stop + 1);
    else if (s.length > 120) {
      let cut = s.slice(0, 120);
      const sp = cut.lastIndexOf(' ');
      if (sp > 40) cut = cut.slice(0, sp);
      s = cut;
    }
    return s.replace(/\s+$/, '').replace(/[.!?,;:]*$/, '') + '.';
  };
  const story = speakable(event.honoree_story);
  const why = speakable(event.meaning_why);
  const feeling = String(event.feeling_words || '').trim().replace(/\.$/, '');
  const sombre = isSolemnEvent(event);
  // Build at most 5 lines: opener, the host's own 1–2 lines, a closer.
  const lines = [];
  if (sombre) {
    lines.push('If I could say a few words…');
    lines.push(honoree ? `We’re here because of ${inLine} — and what ${inLine} meant to all of us.` : 'We’re here to remember, and to hold each other close.');
    if (story) lines.push(story);
    if (why) lines.push(why);
    lines.push('Thank you for being here.');
  } else {
    lines.push('A few words, if I can…');
    lines.push(honoree ? `Tonight is about ${inLine}.` : 'Thank you all for being here — it means the world.');
    if (story) lines.push(story);
    if (why) lines.push(why);
    // Feeling is the soft option: only when we have room and no story+why pair already.
    if (feeling && lines.length < 4 && !(story && why)) lines.push(`Here’s to ${feeling}.`);
    lines.push(honoree ? `So raise your glass — to ${inLine}.` : 'So raise your glass — to all of us, and to nights like this.');
  }
  // Hard cap at 5 lines: keep opener (first) + closer (last) + the most meaningful
  // host material in between (story/why win over a separate feeling line).
  if (lines.length > 5) {
    const opener = lines[0];
    const closer = lines[lines.length - 1];
    const middle = lines.slice(1, -1).slice(0, 3); // story, why, [feeling]
    while (1 + middle.length + 1 > 5) middle.pop(); // drop feeling first, then trim tail
    lines.length = 0;
    lines.push(opener, ...middle, closer);
  }
  if (hostName(profile)) { /* a toast is spoken, not signed */ }
  const what = sombre ? 'A few words' : 'A toast';
  return { subject: honoree ? `${what} ${sombre ? 'for' : 'to'} ${inLine}` : what, body: lines.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// One-tap hand-off: native share sheet on mobile, clipboard everywhere else.
// Returns 'shared' | 'copied' | 'cancelled' | 'failed' so the caller can confirm
// honestly ("Shared" vs "Copied — paste it anywhere").
// ── PAY-COPY-1 — vendor payment-details reminder (explicit data ONLY) ─────────
// Money copy is higher-risk than any other DIFM output, so this helper is
// deliberately narrow: it produces an amount-bearing reminder ONLY when the
// vendor is booked (contract signed or a booked-tier status) AND the explicit
// payment fields support it (depositAmt/depositPaid/balancePaid/cost/
// payDueDate). Estimates and considering/quoted vendors NEVER produce owed
// language — they get the confirm-the-details ask instead. Framing is always
// "our notes show … can you confirm this is still correct" — a question, not
// a status claim. The words paid/unpaid/overdue never appear (test-banned).
// No collections tone. Editable before copy; never sent; never public.
// ── SIGNED, LIKE EVERY OTHER DRAFT HERE (host, 2026-09-28) ─────────────────
// "need host carried to anything outgoing". Seven drafts in this file took no
// profile and therefore COULD NOT sign, while the invite, the run-of-show and
// the vendor notes have ended `— ${host}` since they were written. Every one
// of the seven goes to a guest or a vendor: payment details, a brief ask,
// a guest update, parking, rides, getting here, and where to stay.
// `profile` is optional and the sign-off conditional, as everywhere else, so a
// host with no name on file loses nothing.
export function draftVendorPaymentReminder(event, vendor, profile = null) {
  // Three return points, each composing its body from an array literal
  // rather than the `lines` accumulator the rest of this file uses — so the
  // sign-off is a tail appended to each, not a push. `sign` keeps that in
  // one place; three copies of the same two lines is how one of them ends up
  // forgotten.
  const signTail = (() => { const h = hostName(profile); return h ? ['', `— ${h}`] : []; })();
  const v = vendor || {};
  const name = String(v.name || '').trim();
  const evName = String((event && event.name) || '').trim() || 'our event';
  // POP-1C: isVendorBooked is the canonical vendor-status reader (workstreams.js) —
  // consolidates what this inline regex checked (contracted/confirmed/booked/deposit paid).
  const booked = !!v.contractSigned || isVendorBooked(v);
  const dep = Number(v.depositAmt) || 0;
  const cost = Number(v.cost) || 0;
  const due = String(v.payDueDate || v.depositDueDate || '').trim();
  const dueStr = due ? (() => { try { return fmtLongDate(due) || due; } catch { return due; } })() : '';
  const money = (n) => '$' + Math.round(n).toLocaleString();
  const greeting = `Hi ${name || 'there'} — I’m confirming payment details for ${evName}.`;
  const closer = 'Can you confirm this is still correct and let us know the preferred payment method?';
  // Amount-bearing reminder: explicit pending deposit, or explicit remaining
  // balance (cost minus deposit — both host-entered fields), booked only.
  if (booked && dep > 0 && v.depositPaid !== true) {
    return { subject: `Payment details — ${evName}`, body: [greeting, '', `Our notes show a deposit of ${money(dep)}${dueStr ? ` due by ${dueStr}` : ''}.`, '', closer, '', 'Thanks.', ...signTail].join('\n') };
  }
  if (booked && cost > 0 && v.depositPaid === true && v.balancePaid !== true) {
    const bal = vendorBalance(v);
    if (bal > 0) {
      return { subject: `Payment details — ${evName}`, body: [greeting, '', `Our notes show a remaining balance of ${money(bal)}${dueStr ? ` due by ${dueStr}` : ''}.`, '', closer, '', 'Thanks.', ...signTail].join('\n') };
    }
  }
  // Everything else — including estimate-only and unbooked vendors — asks
  // instead of asserting.
  return {
    subject: `Payment details — ${evName}`,
    body: [greeting, '', 'Can you confirm:', '', '- Any deposit or balance due', '- Due date', '- Preferred payment method', '- Any invoice or document we should have on file', '', 'Thanks.', ...signTail].join('\n'),
  };
}

// ── BRIEF-ASSIST-1 — vendor-category ask for missing brief details ────────────
// The brief share panel can SEE what's missing (arrival, on-site contact,
// vendor-facing note); this turns that gap into a short, editable, vendor-safe
// ask grounded in the accountability playbooks' authored question style.
// ASK-ONLY discipline: it asks for what's missing, it never asserts anything —
// no invented times, staff, power, load-in, payment, insurance, or "you
// confirmed" claims (test-banned). Internal draft copy; never enters the
// public brief payload; never auto-sends.
export function draftVendorBriefAsk(given, vendor, profile = null) {
  const { past } = opening(given, profile);
  if (past) return past;
  const v = vendor || {};
  const name = String(v.name || '').trim();
  const cat = String(v.category || '').toLowerCase();
  const bullets = [];
  // The brief's own basics — asked only when actually missing.
  if (!String(v.arrivalTime || '').trim()) bullets.push('Your arrival/setup time');
  if (!String(v.onSiteContactName || '').trim() && !String(v.onSitePhone || '').trim()) bullets.push('The best on-site contact and phone number for the day');
  // Category-grounded asks (playbook question style — questions, never claims).
  if (/cater|food|bbq|chef|bake|dessert|cake/.test(cat)) {
    bullets.push('The final guest count or serving count you’re planning for');
    bullets.push('Any setup, table, or service-timing needs we should know');
  } else if (/photo|video|film|media/.test(cat)) {
    bullets.push('Any shot list, timeline, or location details you need from us');
  } else if (/dj|entertain|music|band|mc\b/.test(cat)) {
    bullets.push('Your power and setup-space needs, and when you want the run of the day');
  } else if (/venue|hall|post|club|logistic/.test(cat)) {
    bullets.push('Load-in access — what time and through which entrance');
    bullets.push('Any vendor access rules or curfew we should pass along');
  } else if (/rental|tent|decor|linen|equipment/.test(cat)) {
    bullets.push('Delivery and pickup windows, and where things should be staged');
  }
  bullets.push('Anything you need from the venue or host before event day');
  const lines = [
    `Hi ${name || 'there'} — I’m getting the event brief ready. Can you confirm:`,
    '',
    ...bullets.map((b) => `- ${b}`),
    '',
    'Thanks.',
  ];
  const host = hostName(profile);
  if (host) lines.push('', `— ${host}`);
  return { subject: `Event brief details${name ? ` — ${name}` : ''}`, body: lines.join('\n').trim() };
}

// ── GUEST-UPDATE-1 — guest-safe "something changed" update drafts ─────────────
// The host needs to tell guests about a change (parking, rain, time, location)
// without leaking internal logistics or overclaiming. Deterministic templates
// from known event data only; every unknown is a bracketed [add it here]
// prompt, never an asserted fact. STRUCTURALLY guest-safe: no branch can emit
// vendor/load-in/COI/payment/budget/planner content (test-banned). Editable in
// the existing DraftSheet before the host copies/sends — never auto-sent.
export function draftGuestUpdate(given, opts = {}, profile = null) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ev = event || {};
  const type = opts.type || 'general';
  const name = hostedName(ev);
  const forName = name ? ` for ${name}` : '';
  // venueFor constitution (ratchet shrink): name + gated city from the one
  // accessor — a polluted venueCity can no longer leak into guest drafts.
  const vf = venueFor(ev);
  const venueName = vf.name;
  const city = vf.city;
  // GUEST-SAFE ONLY (2026-09-18). parkingNotes can hold THIS MODULE'S OWN
  // bracketed template — the frozen CRA shell writes draftParkingInstructions
  // straight into the field with one tap and no review — and this line printed
  // it verbatim to every guest. An unfilled blank is our handwriting, not the
  // host's, and withholding beats sending "[street / driveway — pick what fits]"
  // to forty people. The empty branch below already handles no-parking, and it
  // brackets ITS blank inside a draft the host reviews, which is the honest
  // place for one.
  const parking = guestSafeText(ev.parkingNotes);
  const rain = String(ev.rainPlan || '').trim();
  const when = (() => { try { return fmtLongDate(ev.date); } catch { return ''; } })();
  const tp = (() => { try { return timePhrase(ev); } catch { return ''; } })();
  const outro = 'We’ll send another note if anything changes.';
  let subject; let lines;
  if (type === 'parking') {
    subject = `Parking update${forName}`;
    lines = parking
      ? [`Hi everyone — parking details${forName}:`, '', parking, '', 'Please give yourself a few extra minutes when you arrive.']
      : [`Hi everyone — a quick parking update${forName}:`, '', '[Add parking details here]', '', 'Please check this note before you head out.'];
  } else if (type === 'rain') {
    subject = `Weather update${forName}`;
    lines = [`Hi everyone — weather update${forName}:`, '', 'We’re still on.'];
    if (rain) lines.push('', 'If rain comes through, here’s the plan:', rain);
    else lines.push('', '[Add the backup plan here]');
    lines.push('', outro);
  } else if (type === 'location') {
    subject = `Location reminder${forName}`;
    lines = [`Hi everyone — location reminder${forName}:`, ''];
    lines.push(venueName ? `The event is at ${venueName}${city ? ` in ${city}` : ''}.` : '[Add the location here]');
    if (secondPlaceLine(ev)) lines.push(secondPlaceLine(ev));
    lines.push('', parking ? `Parking: ${parking}` : '[Add entrance or parking details here if needed]');
  } else if (type === 'time') {
    subject = `Time reminder${forName}`;
    lines = [`Hi everyone — a quick time reminder${forName}:`, ''];
    lines.push((when || tp) ? [when, tp].filter(Boolean).join(', ') + '.' : '[Add the date and time here]');
    lines.push('', outro);
  } else if (type === 'arrival') {
    subject = `Arrival details${forName}`;
    lines = [`Hi everyone — arrival details${forName}:`, ''];
    lines.push(venueName ? `We’re at ${venueName}${city ? ` in ${city}` : ''}.` : '[Add where to come here]');
    if (parking) lines.push('', `Parking: ${parking}`);
    lines.push('', '[Add anything else guests should know when they arrive]');
  } else {
    subject = `Event update${forName}`;
    lines = [`Hi everyone — a quick event update${forName}. Please review the details below before you head out.`, '', '[Add the update here]', '', outro];
  }
  // The host's photo tag on the notes guests read on the way or on the day.
  const tagLine = (type === 'general' || type === 'arrival') ? hashtagLine(ev) : '';
  if (tagLine) lines.push('', tagLine);
  const host = hostName(profile);
  if (host) lines.push('', `— ${host}`);
  return { subject, body: lines.join('\n').trim() };
}

// ── PLACE-DIFM-1 — parking/arrival starter for the Location check card ────────
// Turns the Place card's "parking needs info" from a routed gap into a CLOSED
// one: a conservative, editable starter the host finishes in the parkingNotes
// field. Deterministic, event-data-only. NEVER invents logistics — anything we
// don't know is a bracketed [fill-in / confirm] prompt, never an asserted fact
// (no "free parking", no "main entrance", no valet/shuttle/staff/accessible
// claims unless the host already wrote them). Host/planner field content only;
// nothing here is sent anywhere.
export function draftParkingInstructions(given) {
  const { past, event } = opening(given, null);
  if (past) return past;
  const ev = event || {};
  // venueFor constitution: the old `(venueKind || 'home')` defaulted a NAMED
  // venue with no explicit kind to at-home copy — the accessor's kind rule
  // (named venue ⇒ 'venue') is the ratified fix for exactly that drift.
  const vf = venueFor(ev);
  const atHome = vf.isHome;
  const venueName = vf.name;
  const city = vf.city;
  const rain = String(ev.rainPlan || '').trim();
  const lines = [];
  if (atHome) {
    lines.push('Guests can park [street / driveway / nearby lot — pick what fits].');
    lines.push('Come to [front door / side gate / backyard — pick one].');
  } else if (vf.isPublic) {
    // A public place: no parking or entrance line. The repo holds no neutral wording for one (the only other fallback says the
    // location is not set yet), so the draft carries only the host's rain plan, and the Day page does not offer it without one.
  } else if (venueName) {
    lines.push(`Parking at ${venueName}${city ? ` in ${city}` : ''}: [lot / street / garage — confirm with the venue].`);
    lines.push('Enter through [main entrance / event entrance — confirm with the venue].');
  } else {
    lines.push('Parking: [where guests park — fill in once the location is set].');
  }
  // Rain-aware tail uses the host's OWN saved plan verbatim — never a guess.
  if (rain) lines.push(`If weather turns: ${rain}`);
  return lines.join(' ');
}

// ── DESTINATION-2 · slice 1 — the where-to-stay note ─────────────────────────
// Guest-facing DRAFT (UX_07 Level 5: the host reviews and sends it themselves —
// the button says Draft, never Send). Reads ONLY event.lodging, the same
// host-entered fields lib/travelPlan normalizes: place name, nightly rate,
// booking code, deadline, up to 2 backup options. Missing fields are OMITTED —
// a line is never invented to fill the gap. Without a place name there is
// nothing real to point guests at, so the body comes back empty and the UI's
// standard "nothing to draft yet" guard fires. Plain host language throughout:
// "the group rate ends", never industry jargon.
// ── AND IT IS SIGNED (host, 2026-09-28: "need host carried to anything
// outgoing"). This took `event` alone, so it COULD NOT sign: the one draft in
// the lodging cockpit that a host copies into a group chat went out unsigned
// while every other draft in this file — invite, run-of-show, the vendor
// notes at 190, 266, 407, 443 — already ended `— ${host}`. A note telling
// sixteen people where to stay and what to pay, from nobody in particular.
// `profile` is optional and the sign-off is conditional, exactly as it is
// everywhere else here, so a host who has not given a name loses nothing.
export function draftLodgingNote(given, profile = null) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ev = event || {};
  const lo = (ev.lodging && typeof ev.lodging === 'object') ? ev.lodging : {};
  const hotel = String(lo.hotelName || '').trim();
  if (!hotel) return { subject: '', body: '' };
  const name = String(ev.name || '').trim();
  const forName = name ? ` for ${name}` : '';
  const rate = Number(lo.rate);
  const hasRate = Number.isFinite(rate) && rate > 0;
  const code = String(lo.code || '').trim();
  const deadline = (() => { try { return fmtLongDate(lo.deadline); } catch { return ''; } })();
  const backups = (Array.isArray(lo.backupOptions) ? lo.backupOptions : [])
    .filter(b => b && String(b.name || '').trim())
    .slice(0, 2);
  // ── ONLY A NEGOTIATED RATE IS A "GROUP RATE" (2026-08-06, review board) ───
  // `stayFromPick` fills `lodging.rate` from the chosen option's nightly price
  // — which, for a hotel row, was READ off a Google card. This note then told
  // the guests "The group rate is $X a night", asserting a negotiation that
  // never happened, on the one artifact that leaves the app. A rate the host
  // typed off a confirmation is a group rate; a rate we read off a listing is
  // just the rate. `from === STAY_FROM_PICK` is exactly that distinction, and
  // it is already stored.
  // Same rule as lodgingIsHeld: a picked listing's price and a stated PLAN are
  // not negotiated rates; anything else came off the host's own confirmation.
  const rateWasNegotiated = String(lo.from || '') !== STAY_FROM_PICK
    && String(lo.from || '') !== STAY_FROM_PLAN;
  const rateWord = rateWasNegotiated ? 'group rate' : 'rate';
  // ALL THREE SENTENCES, not one. The first gate shipped on the "The group rate
  // is $X" line alone and left "to get the group rate" and "the group rate goes
  // away" asserting the same un-negotiated claim two lines below it. A gate
  // that covers one of three renderings of a lie is not a gate.
  const rateNoun = rateWasNegotiated ? 'the group rate' : 'the rate';  // 'that rate' read "after that that rate" (audit 2026-12-14)
  const lines = [`Hi everyone — here’s where to stay${forName}:`, ''];
  // ── A HOUSE THE HOST RENTED IS NOT A ROOM BLOCK (audit 2026-12-14, G4) ────
  // The host books it once. So no rate per night (that is the whole house), no code (it is the host's own
  // confirmation), no "book by" (guests book nothing): where we are staying, and what each person owes when
  // the host typed a total. Only typed fields; a missing share or address is left out, never invented.
  if (!guestsBookTheBlock(ev)) {
    lines.push(`We’re staying at ${hotel}.`);
    const t = stayTotals(ev);
    if (t.each != null) lines.push(`Each person’s share is about $${t.each.toLocaleString('en-US')} (the stay is $${t.total.toLocaleString('en-US')} for ${t.guests}).`);
    if (t.deposit != null || t.payBy) {
      const by = t.payBy ? (() => { try { return fmtLongDate(t.payBy); } catch { return ''; } })() : '';
      lines.push(t.deposit != null ? `A ${dollarsText(t.deposit)} deposit${by ? ` is due by ${by}` : ' is due'}.` : `Please have your share in by ${by}.`);
    }
    lines.push(...arrivalLines(ev));
    if (backups.length) {
      lines.push('', 'If it fills up, or you’d rather stay somewhere else:');
      backups.forEach((b) => { const note = String(b.note || '').trim(); lines.push(`- ${String(b.name).trim()}${note ? ` — ${note}` : ''}`); });
    }
    lines.push('', 'Questions? Just reply here.');
    const hostR = hostName(profile);
    if (hostR) lines.push('', `— ${hostR}`);
    return { subject: `Where to stay${forName}`, body: lines.join('\n').trim() };
  }
  lines.push(rateWasNegotiated ? `We’ve lined up rooms at ${hotel}.` : `We’re staying at ${hotel}.`);
  lines.push(...arrivalLines(ev));
  if (hasRate && code) lines.push(`The ${rateWord} is $${rate} a night — give them the code ${code} when you book.`);
  else if (hasRate) lines.push(`The ${rateWord} is $${rate} a night.`);
  else if (code) lines.push(`Give them the code ${code} when you book to get ${rateNoun}.`);
  if (deadline) lines.push(`Book by ${deadline} — after that ${rateNoun} goes away and rooms may cost more.`);
  // ── THE NUMBER THEY NEED TO ACTUALLY BOOK (2026-08-06, Grandmother seat) ──
  // "I have told ten people to go book, with a code, and given them no way to
  // do it. Every one of them texts me back asking how. That is the whole day,
  // on my phone, one person at a time — which is exactly the thing I bought
  // this to stop." The host types this contact on the same screen that renders
  // this note, and the note was omitting it.
  const contact = normalizeCvbContact(lo.contact);
  if (contact && contact.phone) {
    lines.push(`Call ${contact.name ? `${contact.name} — ` : ''}${contact.phone} to book${code ? `, and give them the code ${code}` : ''}.`);
  }
  if (backups.length) {
    lines.push('', 'If it fills up, or you’d rather stay somewhere else:');
    backups.forEach(b => {
      const note = String(b.note || '').trim();
      lines.push(`- ${String(b.name).trim()}${note ? ` — ${note}` : ''}`);
    });
  }
  lines.push('', 'Questions about rooms? Just reply here.');
  const host = hostName(profile);
  if (host) lines.push('', `— ${host}`);
  return { subject: `Where to stay${forName}`, body: lines.join('\n').trim() };
}

// ── DESTINATION-2 · slice 2 — the getting-around note ─────────────────────────
// Guest-facing DRAFT (UX_07 Level 5: the host reviews and sends it themselves).
// Reads ONLY event.groundTransport (the host's own words: the late-night
// reliability note VERBATIM, up to 2 pickup points) plus the dest_transport
// decision answer via lib/travelPlan's transportDecision — the single source
// Phase 1 already owns. Missing pieces are OMITTED; an undecided shuttle is
// silence, never a guess. Nothing real to say → empty body (the UI's standard
// "nothing to draft yet" guard). Ride matching stays HOST-MEDIATED: the note
// invites replies for the host to pair up — it never assigns anyone a car.
export function draftRidesNote(given, profile = null) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ev = event || {};
  const gt = (ev.groundTransport && typeof ev.groundTransport === 'object') ? ev.groundTransport : {};
  const note = String(gt.lastReturnNote || '').trim();
  const points = (Array.isArray(gt.pickupPoints) ? gt.pickupPoints : [])
    .filter(p => p && String(p.name || '').trim())
    .slice(0, 2);
  const td = (() => { try { return transportDecision(ev); } catch { return { providing: null }; } })();
  if (!note && !points.length && td.providing == null) return { subject: '', body: '' };
  const name = String(ev.name || '').trim();
  const forName = name ? ` for ${name}` : '';
  const blocks = [`Hi everyone — here’s how getting around works${forName}:`];
  if (td.providing === true) blocks.push('We’re arranging a shuttle or van for the group — you won’t need a car of your own unless you want one.');
  else if (td.providing === false) blocks.push('There’s no group shuttle — plan on a rental car, or pair up with someone who has seats to spare.');
  if (points.length) {
    blocks.push(['Pickup spots:', ...points.map(p => {
      const n = String(p.note || '').trim();
      return `- ${String(p.name).trim()}${n ? ` — ${n}` : ''}`;
    })].join('\n'));
  }
  if (note) blocks.push(`Getting back at night: ${note}`);
  blocks.push(td.providing === true
    ? 'Questions about getting around? Just reply here.'
    : 'Need a ride, or have seats to spare? Reply here and I’ll pair people up.');
  // Signed like the rest. This one is wired to a real button in the
  // shell (openDraft) and a host copies it straight to the group.
  const host = hostName(profile);
  if (host) blocks.push(`— ${host}`);
  return { subject: `Getting around${forName}`, body: blocks.join('\n\n').trim() };
}

// ── DESTINATION-2 · slice 3 — the getting-here note ───────────────────────────
// Guest-facing DRAFT (UX_07 Level 5: the host reviews and sends it themselves —
// the button says Draft, never Send). Reads ONLY the host's own fields: the
// airport options WITH their honest tradeoff notes (event.airportOptions, the
// same rows lib/travelPlan normalizes, cap 3), the event's real date window,
// and the dest_transport decision answer via transportDecision (Phase 1's
// single source). Arrive-by guidance derives from the event's own date/time
// fields — a time is NEVER invented. Missing pieces are OMITTED; an undecided
// shuttle is silence. No airports means there is nothing real to point guests
// at, so the body comes back empty (the UI's standard "nothing to draft yet"
// guard). Block-join structure, same as draftRidesNote.
export function draftGettingHereNote(given, profile = null) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ev = event || {};
  const airports = (Array.isArray(ev.airportOptions) ? ev.airportOptions : [])
    .filter(a => a && (String(a.name || '').trim() || String(a.code || '').trim()))
    .slice(0, 3);
  if (!airports.length) return { subject: '', body: '' };
  const name = String(ev.name || '').trim();
  const forName = name ? ` for ${name}` : '';
  const blocks = [`Hi everyone — here’s how to get here${forName}:`];
  blocks.push([airports.length === 1 ? 'Fly into:' : 'Airports worth comparing:', ...airports.map(a => {
    const an = String(a.name || '').trim();
    const code = String(a.code || '').trim();
    const note = String(a.note || '').trim();
    const label = an && code ? `${an} (${code})` : (an || code);
    return `- ${label}${note ? ` — ${note}` : ''}`;
  })].join('\n'));
  // The land-by / fly-home-after line comes from the host's own date fields.
  // Multi-day (a real endDate later than the date) gets the window; a single
  // day gets the day, plus the start time ONLY when the host actually gave one.
  const start = (() => { try { return fmtLongDate(ev.date); } catch { return ''; } })();
  const end = (() => { try { return fmtLongDate(ev.endDate); } catch { return ''; } })();
  if (start && end && end !== start) {
    blocks.push(`It runs ${start} through ${end} — plan to land before it starts, and book the flight home for after it ends.`);
  } else if (start) {
    const tp = (() => { try { return timePhrase(ev); } catch { return ''; } })();
    blocks.push(`The day itself is ${start}${tp ? ` — it starts ${/^in the /.test(tp) ? tp : `at ${tp}`}` : ''}. Plan to land before then.`);
  }
  const td = (() => { try { return transportDecision(ev); } catch { return { providing: null }; } })();
  if (td.providing === true) blocks.push('Once you land, we’re arranging a shuttle or van for the group — you won’t need a car of your own unless you want one.');
  else if (td.providing === false) blocks.push('Once you land, getting around is on your own wheels — plan on a rental car, or pair up with someone who has seats to spare.');
  blocks.push('Questions about flights or timing? Just reply here.');
  // Signed like the rest. This one is wired to a real button in the
  // shell (openDraft) and a host copies it straight to the group.
  const host = hostName(profile);
  if (host) blocks.push(`— ${host}`);
  return { subject: `Getting here${forName}`, body: blocks.join('\n\n').trim() };
}

// ── THE TRIP DETAILS (owner pick "Yes, combined", 11/21/2026) ─────────────────
// Group Trip's "Send everyone the trip details: the dates, the address, the
// few things everyone does together, and what each person owes". Guest-facing
// DRAFT (UX_07 Level 5): the host reviews it and hands it off or posts it.
// Built ONLY from what is on file: the date window; the BOOKED stay
// (lodgingIsHeld) by name and town, because no street address is stored and
// none is written; the BOOKED plans (isVendorBooked, so an "Inquired" brunch is
// not on it); and each person's share from Split the costs. A missing piece is
// left out and named in `notice`, which the draft sheet shows the host. No
// facts at all → an empty body (the sheet's "nothing to draft yet").
export function draftTripDetails(given, profile = null) {
  const { past, event } = opening(given, profile);
  if (past) return past;
  const ev = event || {};
  const missing = [];
  const blocks = [];
  const start = (() => { try { return fmtLongDate(ev.date); } catch { return ''; } })();
  const end = (() => { try { return fmtLongDate(ev.endDate); } catch { return ''; } })();
  if (start && end && end !== start) blocks.push(`When: ${start} through ${end}.`);
  else if (start) blocks.push(`When: ${start}.`);
  else missing.push('No dates yet — set them in Date & time.');
  const stay = (ev.lodging && typeof ev.lodging === 'object') ? ev.lodging : {};
  const hotel = String(stay.hotelName || '').trim();
  if (hotel && lodgingIsHeld(ev)) {
    const vf = venueFor(ev);
    const town = [vf.city, vf.state].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
    blocks.push(`Where we’re staying: ${hotel}${town ? `, ${town}` : ''}.`);
  } else missing.push('No stay booked yet — add it in Where everyone stays.');
  const plans = (Array.isArray(ev.vendors) ? ev.vendors : [])
    .filter((v) => v && isVendorBooked(v) && String(v.name || '').trim());
  if (plans.length) blocks.push(['What’s booked for the group:', ...plans.map((v) => `- ${String(v.name).trim()}`)].join('\n'));
  else missing.push('Nothing booked to do together yet — add it in People you’re hiring.');
  const r = settle(readSplit(ev));
  if (r.people.length > 1 && r.total > 0) {
    const even = r.people.every((p) => p.share === r.each);
    blocks.push(even
      ? `Each person’s share: ${formatCents(r.each)} each (${formatCents(r.total)} split ${r.people.length} ways).`
      : ['Each person’s share:', ...r.people.map((p) => `- ${p.name}: ${formatCents(p.share)}`)].join('\n'));
  } else missing.push('No costs split yet — add them in Split the costs.');
  const notice = missing.length ? missing.join(' ') : null;
  if (!blocks.length) return { subject: '', body: '', notice };
  const name = String(ev.name || '').trim();
  const forName = name ? ` for ${name}` : '';
  blocks.unshift(`Hi everyone — here are the trip details${forName}:`);
  blocks.push('Questions? Just reply here.');
  const host = hostName(profile);
  if (host) blocks.push(`— ${host}`);
  return { subject: `Trip details${forName}`, body: blocks.join('\n\n').trim(), notice };
}

// ── DIFM-PROPOSE-1 — difmCapable → propose-vs-ask (DECISION_SCHEMA_SPEC §4.C) ──
// The propose-don't-ask signal, finally CONSUMED. A decision board row carries
// difmCapable ('can-derive' | 'needs-host'); until now it was read by nothing.
// This turns that field into HOW the host meets the decision — a real branch a
// host sees, not a stored label:
//   • 'can-derive' → PROPOSE. The app fills a GROUNDED default (the playbook's own
//     recommendation, the same value the spread/budget engine already uses) and
//     the host accepts it or changes it. Never a blank ask for something we can
//     reason out ourselves.
//   • 'needs-host' → ASK. A taste / relationship / real-quote call the app must
//     NOT auto-fill; we ask it plainly and leave the answer to the host.
// Absent/unknown difmCapable degrades to 'needs-host' — we never auto-fill a
// decision we haven't modelled. `opts` is the playbookDecisionOptions() result
// for this decision (its grounded `chosen` default); when there's no grounded
// value to propose, a can-derive decision falls back to a low-pressure ask.
// Pure, host-voiced (UX_06), invents nothing: the proposed value is only ever
// the playbook's own default, never a fabricated pick.
export function decisionApproach(row, opts = null) {
  const cap = row && row.difmCapable;
  const grounded = opts && String(opts.chosen || '').trim();
  if (cap === 'can-derive' && grounded) {
    return {
      mode: 'propose',
      proposed: grounded,
      note: `We’ll go with ${grounded} unless you’d rather change it.`,
    };
  }
  if (cap === 'can-derive') {
    // Modelled as derivable, but nothing grounded to stand on yet — ask gently,
    // no false confidence.
    return { mode: 'ask', proposed: null, note: 'Pick when you’re ready — no wrong answer here.' };
  }
  // needs-host, or unmodelled — this one is the host's to make; we don't fill it.
  return { mode: 'ask', proposed: null, note: 'This one’s your call to make.' };
}

export async function shareOrCopy({ title, text }) {
  const body = String(text || '');
  try {
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({ title: title || '', text: body });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
    // fall through to clipboard
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(body);
      return 'copied';
    }
  } catch { /* fall through */ }
  return 'failed';
}
