import { isSolemnEvent } from './solemn';
import { asksLater } from './guestPath';
import { localISO } from './dates';
import { addDaysISO } from './dateChips';
import { guestCountFor, listOverTyped } from './guestCountFor';
// ─── GUEST EDITS — built once, saved by both host shells (11/25/2026) ────────
// hostv4's Guests page changes a plan exactly the way hostv2's does, so each
// change is built here and saved by the shell (patchEvent in hostv2). Each builder is pure: it returns
// { patch, msg } — the fields to save and the confirmation line — or null
// when there is nothing to change. The lines are hostv2's, word for word.
import { MEALS } from './dietOptions';
import { allergenLabel } from './dietRows';
import { detectCoupleNames } from './guestSplit';
import { repeatedGuestNames, confirmSameGuest, keepSeparateGuest, askedGuests, acceptRepliedAs, keepHostsDetails } from './guestMerge';
import { rsvpState } from './rsvp';
import { kidsCountAfterRoster } from './kidsCountAfterRoster';
import { confirmedCovers, confirmedRsvpCovers } from './confirmedCovers';
import { reachedPatch } from './guestTally';
import { guestToldMap, isTold, recordTold, clearTold } from './guestTold';
import { toCSV, COLUMNS, exportFileSlug } from './csvParsers';
import { stampContactAdded } from './contactAdded';
import { cleanEmail, phoneForStore, emailProblem, phoneProblem, contactProblem, normalizePhone } from './contactFormat';

/** About how many are coming. A caterer count, once set, follows the host's number. */
export function countEdit(event, n) {
  const patch = { guestEstimate: n, guestCountSource: 'host', ...(Number((event || {}).guestCount) > 0 ? { guestCount: n } : null) };
  return { patch, msg: 'Planning around ' + n + ' now.' };
}

/** Track who's coming by name ('list') or by headcount ('count'). */
export function modeEdit(mode) {
  return mode === 'count'
    ? { patch: { guestMode: 'count', guestModeSource: 'host' }, msg: 'By headcount — replies are optional and nobody gets chased.' }
    // A list releases the count lock: the engine reads a locked count as "by headcount" and would nudge nobody.
    : { patch: { guestMode: 'list', guestModeSource: 'host', guestCountLocked: false }, msg: 'By list — replies are tracked and the quiet ones can be nudged.' };
}

/** Pasted text → one name per line, trimmed, blanks dropped. */
export const nameLines = (text) => String(text || '').split('\n').map((x) => x.trim()).filter(Boolean);

// ─── CONTACT COMES WITH THE NAME (owner, 12/5/2026: "For guest workflow
// inputting contact info should come with or around inputting the names") ───
// One guest per line: the name, then an email or phone, split by a comma, a tab,
// a semicolon or (peelContact) only a space. A part is contact only when it has an @ (an email) or is only
// phone characters with 7 or more digits; every other part stays the name, so
// "Smith, John" is still a name. Contact is saved in its stored form
// (lib/contactFormat); one that doesn't look right is kept as typed, with its
// plain line. A name alone always saves.
const PHONE_CHARS = /^[\d\s().+-]+$/;
const contactPart = (s) => (s.includes('@') && !/\s/.test(s) ? 'email' : PHONE_CHARS.test(s) && normalizePhone(s).length >= 7 ? 'phone' : null);

// With only a space before it (live check of v2026.12.05.15: "Ana Diaz
// ana@example.com" saved as one name): a part's last word when it is an email,
// or its trailing words when they are all phone characters and the same
// contactPart rule calls them a phone (7 or more digits), so "Table 4" and
// "Mary Ann Lee" stay whole. Peeled from the end, at most an email and a phone.
function peelContact(part) {
  const words = part.split(/\s+/);
  const found = [];
  for (let round = 0; round < 2 && words.length > 1; round += 1) {
    let k = words.length;
    while (k > 1 && PHONE_CHARS.test(words[k - 1])) k -= 1;
    const tail = contactPart(words[words.length - 1]) === 'email' ? words.length - 1 : contactPart(words.slice(k).join(' ')) === 'phone' ? k : -1;
    if (tail < 1) break;
    found.unshift(words.splice(tail).join(' '));
  }
  return { rest: words.join(' '), found };
}

/** What one typed line says: { name, email, phone, problem }. */
export function guestLine(line) {
  const out = { name: '', email: '', phone: '', problem: null };
  const name = [];
  const parts = String(line || '').split(/[,\t;]/).map((x) => x.trim()).filter(Boolean)
    .flatMap((part) => (contactPart(part) ? [part] : (({ rest, found }) => [rest, ...found])(peelContact(part))));
  for (const part of parts) {
    const k = contactPart(part);
    if (k === 'email') { if (!out.email) { out.email = cleanEmail(part); out.problem = out.problem || emailProblem(out.email); } }
    else if (k === 'phone') { if (!out.phone) { out.phone = phoneForStore(part); out.problem = out.problem || phoneProblem(out.phone); } }
    else name.push(part);
  }
  out.name = name.join(', ');
  return out;
}

/** The add box's own "Email or phone" field: { email } or { phone }, with its problem; null when empty. */
export function contactFields(typed) {
  const s = String(typed == null ? '' : typed).trim();
  if (!s) return null;
  // An email AND a phone typed together (12/8/2026: "+ngwryan@x.com 2404325614"
  // was read as one bad email, the phone lost): read it as a line, so each is
  // peeled off by the same rule the pasted list uses. A name stands in first;
  // peelContact never takes the first word.
  const both = guestLine('X ' + s);
  if (both.email && both.phone) return { email: both.email, phone: both.phone, problem: both.problem };
  if (s.includes('@')) { const email = cleanEmail(s); return { email, problem: emailProblem(email) }; }
  return { phone: phoneForStore(s), problem: contactProblem(s) };
}

// Each line (a string, or { name, contact } from the add box) as the guests it
// adds. A couple is two people with one coupleId; the contact goes to the first.
function guestEntries(lines, { splitCouples = true, now = Date.now() } = {}) {
  const ls = (Array.isArray(lines) ? lines : []).filter(Boolean);
  let skipped = 0; let couples = 0;
  const entries = ls.flatMap((item, li) => {
    const read = typeof item === 'string' ? guestLine(item) : guestLine(item.name);
    const typed = typeof item === 'string' ? null : contactFields(item.contact);
    const c = typed ? { email: typed.email || '', phone: typed.phone || '', problem: typed.problem } : read;
    const bad = c.problem ? (c.email && emailProblem(c.email) ? c.email : c.phone) : '';
    if (!read.name) { skipped += 1; return []; }
    const hit = splitCouples ? detectCoupleNames(read.name) : null;
    if (!hit) return [{ name: read.name, coupleId: null, email: c.email, phone: c.phone, problem: c.problem, bad }];
    couples += 1;
    const cid = 'cp-' + Number(now).toString(36) + '-' + li; // ONE id for the pair
    return hit.names.map((name, k) => (k === 0
      ? { name, coupleId: cid, partner: hit.names[1], email: c.email, phone: c.phone, problem: c.problem, bad }
      : { name, coupleId: cid, partner: hit.names[0], email: '', phone: '', problem: null, bad: '' }));
  });
  return { entries, skipped, couples };
}

/**
 * What a pasted list will add, before anything saves: one row per guest with
 * its contact, "no email or phone yet", or the plain line about what to fix.
 */
export function addPreview(lines, opts = {}) {
  const { entries, skipped } = guestEntries(lines, opts);
  const first = (n) => String(n || '').trim().split(/\s+/)[0];
  const rows = entries.map((e) => {
    const reach = e.problem ? e.bad + ': ' + e.problem.charAt(0).toLowerCase() + e.problem.slice(1)
      : [e.email, e.phone].filter(Boolean).join(' · ') || 'no email or phone yet';
    return { name: e.name, line: [e.partner ? 'with ' + first(e.partner) : '', reach].filter(Boolean).join(' · '), warn: !!e.problem };
  });
  return { rows, count: rows.length, skipped };
}

/**
 * Add names. A line naming a couple ("John and Nicole Smith") becomes two
 * people who stay linked by one coupleId, so counts stay per person and
 * seating can keep them together. Every new guest starts with no reply.
 * Each line is read by guestLine, so an email or phone typed with the name is
 * saved on the guest, never in the name.
 */
export function addNamesEdit(event, lines, { splitCouples = true, now = Date.now() } = {}) {
  const { entries, couples } = guestEntries(lines, { splitCouples, now });
  if (!entries.length) return null;
  const names = entries.map((e) => e.name);
  const existing = (event && event.guests) || [];
  const add = entries.map((e, i) => ({
    id: 'g-' + now + '-' + i, name: e.name, rsvp: '',
    ...(e.coupleId ? { coupleId: e.coupleId } : {}), ...(e.email ? { email: e.email } : {}), ...(e.phone ? { phone: e.phone } : {}),
  }));
  const splitNote = splitCouples && couples ? ' (' + couples + (couples === 1 ? ' couple' : ' couples') + ' split so everyone gets counted)' : '';
  const twice = repeatedGuestNames(existing, names);
  const twiceNote = twice.length ? ' ' + twice.join(', ') + (twice.length === 1 ? ' is' : ' are') + ' on the list twice — remove one if it’s the same person.' : '';
  return {
    patch: { guests: [...existing, ...add] },
    msg: 'Added ' + names.length + (names.length === 1 ? ' person' : ' people')
      + (existing.length ? ' — ' + (existing.length + add.length) + ' on the list' : '')
      + '. Each shows “No reply” until they answer your invite, or you mark it yourself.' + splitNote + twiceNote,
  };
}

/** One guest's reply ('Yes', 'Maybe', 'No' or '' for no reply), with the confirmed count after it. */
export function rsvpEdit(event, i, value) {
  const gs = ((event && event.guests) || []).map((g, ix) => (ix === i ? { ...g, rsvp: value } : g));
  // COVERS, not rows, counted on the NEW roster: a confirmed row can bring kids.
  const yes = confirmedRsvpCovers({ ...event, guests: gs });
  return {
    patch: { guests: gs },
    msg: ((gs[i] && gs[i].name) || 'Guest') + ' → ' + (value || 'no reply') + ' — ' + yes + ' confirmed.' + (value === 'Maybe' ? ' Maybes stay pending until they land.' : ''),
  };
}

/** Take one guest off the list; the kids count follows the roster. */
export function removeGuestEdit(event, i) {
  const all = (event && event.guests) || [];
  const g = all[i];
  const gs = all.filter((_, ix) => ix !== i);
  return { patch: { guests: gs, kidsCount: kidsCountAfterRoster(event, gs), ...reachedPatch(event, gs) }, msg: ((g && g.name) || 'Guest') + ' removed from the list.' };
}

/** Can guests bring someone? 'plus_one_ok', 'no_plus_ones' or null (not set). */
export function plusOneEdit(v) {
  return {
    patch: { plusOnePolicy: v },
    msg: v === 'plus_one_ok' ? 'Plus-ones welcome — the invite says so, and the RSVP page asks who they’re bringing.'
      : v === 'no_plus_ones' ? 'Named guests only — the RSVP page won’t offer a plus-one.'
        : 'Plus-ones not set — the invite stays quiet on them.',
  };
}

/** Are kids welcome? 'kids_welcome', 'adults_only' or null (not set). */
/** How many of a headcount plan's guests are kids (kidsCount), never above the count. */
export function kidsCountEdit(event, n) {
  const of = Math.max(0, Number(guestCountFor(event).count) || 0);
  const k = Math.max(0, Math.round(Number(n) || 0));
  const kids = of ? Math.min(of, k) : k;
  return {
    patch: { kidsCount: kids },
    msg: kids ? kids + ' of your ' + of + ' are kids. The food plan sizes them lighter.' : 'No kids. The food plan sizes everyone as adults.',
  };
}

export function kidsEdit(v) {
  return {
    patch: { kidsPolicy: v },
    msg: v === 'kids_welcome' ? 'Kids welcome — the invite says so.'
      : v === 'adults_only' ? 'Adults-only — the RSVP page won’t ask about kids.'
        : 'Kids not set — the invite stays quiet on them.',
  };
}

/** The reply-by date the host committed to (YYYY-MM-DD). */
export function replyByEdit(iso) {
  return { patch: { rsvpDeadline: iso }, msg: 'Reply-by date set — your invite and the nudges read it.' };
}

/** Take the reply-by date off (it had passed, or the party is too close for one). */
export function clearReplyByEdit() {
  return { patch: { rsvpDeadline: null }, msg: 'Reply-by date removed.' };
}

/**
 * Why a picked reply-by date can't be used, or null when it can. A reply-by
 * date must still be ahead (after today) and before the party. `today` is a
 * local YYYY-MM-DD; ISO dates compare as strings.
 */
export function replyByProblem(event, iso, today) {
  const t = today || localISO(new Date());
  if (!iso || iso <= t) return 'That date has already passed. Pick one after today.';
  const party = String((event && event.date) || '').slice(0, 10);
  if (party && iso >= party) return `Replies need to be in before the ${isSolemnEvent(event) ? 'day' : 'party'}. Pick an earlier date.`;
  return null;
}

/** The date field's `min` and `max`: the days replyByProblem accepts, so a picker can't offer another. None when no day works. */
export function replyByBounds(event, today) {
  const min = addDaysISO(today || localISO(new Date()), 1);
  const party = String((event && event.date) || '').slice(0, 10);
  const max = party ? addDaysISO(party, -1) : undefined;
  return max && max < min ? {} : { min, max };
}

/** Leave a setup question for later: nothing is answered, the page stops asking it (lib/guestPath). No saved line: nothing to undo. */
export function askLaterEdit(event, k) {
  return { patch: { guestAsksLater: [...new Set([...asksLater(event), k])] }, msg: null };
}

/** Ask yeses for a mailing address (for thank-yous). */
export function addressesEdit(v) {
  return { patch: { collectAddresses: v }, msg: v ? 'Yeses now get an optional mailing-address question, for thank-yous.' : 'Address question removed from the RSVP page.' };
}

/** The gift note: null (none), 'no_gifts', 'registry', or a kept older mode. Its detail stays when the mode does. */
/**
 * The gift note's choices. A gift wish stored before these three (a donation, a
 * potluck, a chip-in) is shown as its own chosen option, so nothing she set
 * looks lost (owner, 11/28/2026, call D); picking another replaces it.
 */
export const LEGACY_GIFT = { charity: 'A donation', potluck: 'Potluck', contribution: 'Chip in' };
export const GIFT_DETAIL = { registry: 'Paste the registry link', charity: 'Cause name or link', potluck: 'Dish assignments — optional', contribution: '$ per person' };
export function giftChoices(mode) {
  return [['None', null], ['No gifts, please', 'no_gifts'], ['Registry link', 'registry'],
    ...(LEGACY_GIFT[mode] ? [[LEGACY_GIFT[mode], mode]] : [])];
}

export function giftEdit(event, v) {
  const gw = (event && event.giftWish && typeof event.giftWish === 'object') ? event.giftWish : {};
  return {
    patch: { giftWish: v ? { mode: v, detail: v === gw.mode ? (gw.detail || '') : '' } : null },
    msg: v === 'no_gifts' ? '“Your presence is the gift” goes on the invite.'
      : v === 'registry' ? 'Registry noted — paste the link below so guests can find it.'
        : v ? 'Gift note kept.' : 'No gift note on the invite.',
  };
}

/** The gift note's detail (the registry link, the cause): saved as she types, no line. */
export function giftDetailEdit(event, detail) {
  const gw = (event && event.giftWish && typeof event.giftWish === 'object') ? event.giftWish : {};
  return { patch: { giftWish: { mode: gw.mode, detail } }, msg: null };
}

/** Lock the count: at the confirmed yeses ('yes') or at the number planned around ('planned'). */
export function lockCountEdit(n, why, event) {
  // The lock turns a list into a headcount; it remembers the list so reopening can give it back (owner, 12/28/2026).
  const fromList = event && event.guestMode !== 'count';
  return {
    patch: { guestCount: n, guestMode: 'count', guestCountLocked: true, ...(fromList ? { guestModeSource: 'lock', guestModeBeforeLock: event.guestMode || '' } : null) },
    msg: why === 'yes' ? 'Count set at ' + n + ' — your confirmed yeses. Food and seats now size to it.' : 'Count set at ' + n + ' — ' + (LOCK_CHOICE_WORDS[why] || LOCK_CHOICE_WORDS.planned).replace(/^./, (c) => c.toLowerCase()) + '.',
  };
}

/** The numbers the lock offers, in order: the confirmed yeses, then the list when it is past the typed number, then the typed one. */
export function lockCountChoices(event, yes = confirmedCovers(event)) {
  const count = Number(guestCountFor(event).count) || 0;
  const typed = listOverTyped(event);
  const rows = typed ? [['list', count], ['typed', typed]] : [['planned', count]];
  return [['yes', yes], ...rows].filter(([id, n]) => n > 0 && (id === 'yes' || n !== yes)).map(([id, n]) => ({ id, n }));
}
export const LOCK_CHOICE_WORDS = { yes: 'Your confirmed yeses', list: 'Everyone on your list', typed: 'The number you first typed', planned: 'The number you planned around' };

/** Reopen a locked count. A list the lock turned into a headcount comes back; a headcount she chose stays. */
export function reopenCountEdit(event) {
  const back = event && event.guestCountLocked === true && event.guestModeSource === 'lock'
    ? { guestMode: event.guestModeBeforeLock || '', guestModeSource: event.guestModeBeforeLock ? 'host' : '' } : null;
  return { patch: { guestCount: '', guestCountLocked: false, ...back }, msg: 'Count reopened — settle it when the maybes answer.' };
}

/** The meal choices a guest (or their +1) can have; '—' is unanswered. */
// Every meal a guest can pick (lib/dietOptions MEALS), plus 'Gluten-Free', which
// older plans, CSV imports and the seating tally still hold as a meal.
export const MEAL_CHOICES = ['—', ...MEALS, 'Gluten-Free'];
/** What a picker offers: no "not answered" entry, because a guest with no pick eats Standard (lib/guestMeal). */
export const MEAL_PICKS = MEAL_CHOICES.filter((m) => m !== '—');

// Thanked and skipped are one state, never two (reviewer 12/12/2026: Enter on a skipped token left both true): a write that
// thanks a guest clears skipped, and one that skips clears thanked, unless the write already says both.
const thanksExclusive = (fields) => {
  const f = fields || {};
  if (f.thankYouSent === true && f.thankYouSkipped === undefined) return { ...f, thankYouSkipped: false };
  if (f.thankYouSkipped === true && f.thankYouSent === undefined) return { ...f, thankYouSent: false };
  return f;
};

/**
 * One field (or several) on one guest. The kids count is the engine's portion
 * knob (kids eat lighter), so it follows the roster on every write.
 */
export function guestFieldEdit(event, i, fields, msg, { now } = {}) {
  const was = (event && event.guests) || [];
  // Taking a typed +1 name away takes the +1 away: its meal is what says an unnamed one is coming (lib/plusOneCount).
  const gone = fields.plusOne === '' && String((was[i] && was[i].plusOne) || '').trim();
  const f = thanksExclusive(gone ? { ...fields, plusOneMeal: '—', plusOneNeeds: '' } : fields);
  // A contact added to a guest who had none, once the invite is out, is stamped (lib/contactAdded).
  const gs = stampContactAdded(event, was, was.map((g, ix) => (ix === i ? { ...g, ...f } : g)), now);
  return { patch: { guests: gs, kidsCount: kidsCountAfterRoster(event, gs), ...reachedPatch(event, gs) }, msg };
}

/**
 * The same fields on SEVERAL guests in ONE patch ("Mark all thanked", owner 12/12/2026: too many clicks for the whole list).
 * Calling guestFieldEdit once per guest would each start from the same roster, so the last write would win; this is one pass.
 * An index not on the roster is ignored. One guest through here is guestFieldEdit exactly.
 */
export function guestsFieldEdit(event, indices, fields, msg, { now } = {}) {
  const on = new Set(indices);
  const f = thanksExclusive(fields);
  const was = (event && event.guests) || [];
  const gs = stampContactAdded(event, was, was.map((g, ix) => (on.has(ix) ? { ...g, ...f } : g)), now);
  return { patch: { guests: gs, kidsCount: kidsCountAfterRoster(event, gs) }, msg };
}

/** An email or phone typed for one guest (the send sheet's "Can't reach yet"): null when empty. */
export function guestContactEdit(event, i, typed) {
  const f = contactFields(typed);
  if (!f) return null;
  const { problem, ...fields } = f;
  const who = String((((event && event.guests) || [])[i] || {}).name || 'This guest').trim();
  return guestFieldEdit(event, i, fields, problem ? who + ': kept as typed. ' + problem : who + (fields.email && fields.phone ? ': email and phone saved.' : fields.email ? ': email saved.' : ': phone saved.'));
}

/**
 * Turn one item of a guest's list on or off: 'diets' (lib/dietOptions
 * DIET_RULES) or 'allergens' (ALLERGENS), the fields the guest's RSVP saves.
 */
export function listToggleEdit(event, i, field, item, who) {
  const g = ((event && event.guests) || [])[i] || {};
  const cur = Array.isArray(g[field]) ? g[field] : [];
  const on = !cur.includes(item);
  const next = on ? [...cur, item] : cur.filter((x) => x !== item);
  const name = who || 'Guest';
  const what = field === 'allergens' ? allergenLabel(item) : item;
  return guestFieldEdit(event, i, { [field]: next }, on ? name + ': ' + what + ' noted.' : name + ': ' + what + ' removed.');
}

/** A meal for the guest ('meal') or their +1 ('plusOneMeal'); `who` is the name said back. */
export function mealEdit(event, i, field, m, who) {
  const name = who || 'Guest';
  return guestFieldEdit(event, i, { [field]: m }, m === '—' ? name + '’s meal cleared — back to Standard.' : name + ' → ' + m + ' — the meal tally keeps count.');
}

/** The line when a child is added to a guest's party. */
export const kidsAddedLine = (n, name) => n + ' kids with ' + (name || 'this guest') + ' — the food plan sizes them lighter.';

/** "I told them myself": a record only (nothing is sent), and tapping again clears it. */
export function toldEdit(event, guestId, name, channel, at) {
  const cur = guestToldMap(event);
  const first = String(name || 'them').split(/\s+/)[0];
  if (isTold(cur, guestId)) return { patch: { guestTold: clearTold(cur, guestId) }, msg: `Cleared — ${first} is back on the still-to-tell list.` };
  return { patch: { guestTold: recordTold(cur, guestId, channel, at) }, msg: `Noted: you told ${first}. Nothing was sent from here.` };
}

/** The guest list as a CSV that re-imports as NGW Native: { filename, content, count, msg }. */
export function guestListCsv(event) {
  const rows = ((event && event.guests) || []).map((g) => ({
    name: g.name || '', email: g.email || '', phone: g.phone || '',
    group: g.group || '',
    rsvp_status: g.rsvp || 'Pending', // '' means no reply: canonical 'Pending' (the import maps it back)
    meal_preference: g.meal || '', plus_one_name: g.plusOne || '',
    table_number: g.table ?? '', dietary_restrictions: g.needs || '',
    allergies: (Array.isArray(g.allergens) ? g.allergens : []).join('; '),
    notes: g.partyNotes || '',
  }));
  return {
    filename: exportFileSlug(event && event.name) + '-guests.csv',
    content: toCSV(rows, COLUMNS.guests),
    count: rows.length,
    msg: rows.length + (rows.length === 1 ? ' guest' : ' guests') + ' downloaded — the file re-imports as NGW Native.',
  };
}

/** Reply alerts for this event: on (the default, null) or off (false). */
export function replyAlertsEdit(event) {
  const off = event && event.hostAlerts === false;
  return { patch: { hostAlerts: off ? null : false }, msg: off ? 'Reply alerts are on.' : 'Reply alerts are off for this event.' };
}

/** WHO'S HERE (B6, 11/26/2026): tap a guest in on the day (guest.checkedIn,
 *  the time they arrived; the field the duplicate rule already resets), tap
 *  again to undo. `at` is the arrival time (ISO); omitted, it is now. */
export function checkInEdit(event, guestId, at) {
  const list = Array.isArray(event && event.guests) ? event.guests : [];
  const g = list.find((x) => x && x.id === guestId);
  if (!g) return null;
  const on = !g.checkedIn;
  const first = String(g.name || 'They').trim().split(/\s+/)[0];
  return {
    patch: { guests: list.map((x) => (x && x.id === guestId ? { ...x, checkedIn: on ? (at || new Date().toISOString()) : null } : x)) },
    msg: on ? first + ' is here.' : first + ' isn’t checked in.',
  };
}

/**
 * Her reply came through her own invite with a different name, email or phone
 * (owner bug 12/4/2026; guestMerge `repliedAs`). "Use these details" puts them
 * on her row (the old name kept as an alias); "Keep yours" leaves the host's
 * row as it is and doesn't ask about the same details again.
 */
export function repliedAsEdit(event, guestId, use) {
  const gs0 = (event && event.guests) || [];
  const g = gs0.find((x) => x && x.id === guestId);
  if (!g || !g.repliedAs) return null;
  if (use) {
    const gs = acceptRepliedAs(gs0, guestId);
    const now = gs.find((x) => x && x.id === guestId) || g;
    return { patch: { guests: gs }, msg: (now.name || 'Their row') + ' has the details from the reply now.' };
  }
  return { patch: { guests: keepHostsDetails(gs0, guestId) }, msg: 'Kept your details for ' + (g.name || 'them') + '.' };
}

// ─── "WHICH MARIA REPLIED?" (owner: "Build it", 12/26/2026) ──────────────────
// The words of the question, said once for every look that draws it.
const NOT_YET = 'No reply yet';
const SAID = { yes: 'Already said yes', maybe: 'Already said maybe', no: 'Already said no', pending: NOT_YET };
const WILL = { yes: ' is coming', maybe: ' might come', no: ' can’t make it', pending: ' replied' };
/** The allergies a reply brings that the food plan counts (nothing for a no). */
const allergiesOf = (row) => (rsvpState(row) === 'no' ? [] : (row.allergens || []).map((a) => String(a).trim().toLowerCase().replace(/^tree nuts$/, 'tree nut')).filter(Boolean));
function saidLine(who, row) {
  const a = allergiesOf(row);
  const list = a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
  const withIt = !a.length || rsvpState(row) === 'pending' ? '' : a.length > 1 ? ', with ' + list + ' allergies' : ', with ' + (/^[aeiou]/.test(list) ? 'an ' : 'a ') + allergenLabel(list).toLowerCase();
  return who + WILL[rsvpState(row)] + withIt + '.';
}

/** The first waiting "which one?" question (oldest reply first), or null. Only
 *  while two or more of the guests are still on the list: with one left, it is
 *  the one-name "Is that …?" question. */
export function whichRepliedAsk(event) {
  const guests = (event && Array.isArray(event.guests)) ? event.guests : [];
  const waiting = guests.map((row) => ({ row, who: askedGuests(guests, row) })).filter((x) => x.who.length > 1)
    .sort((a, b) => (Date.parse(a.row.repliedAt) || 0) - (Date.parse(b.row.repliedAt) || 0));
  if (!waiting.length) return null;
  const { row, who } = waiting[0];
  const name = String(row.name || '').trim();
  const first = name.split(/\s+/)[0];
  const times = (g) => who.filter((x) => x.name.trim().toLowerCase() === g.name.trim().toLowerCase()).length;
  // Two guests with one full name: the second line says how to reach each.
  const choices = [...who.map((g) => ({ id: g.id, label: g.name, sub: [(times(g) > 1 && (g.email || g.phone)) || String(g.group || '').trim(), SAID[rsvpState(g)]].filter(Boolean).join(' · ') })),
    { id: false, label: 'Someone else', sub: 'A new guest' }];
  const n = allergiesOf(row).length;
  const none = who.length === 2 ? 'Neither ' + first + ' is marked yet.' : 'No ' + first + ' is marked yet.';
  const lead = n ? 'Saved. The ' + (n > 1 ? 'allergies are' : 'allergy is') + ' in your food plan.' : rsvpState(row) === 'yes' ? 'Saved and counted.' : 'Saved.';
  return { rowId: row.id, n: 1, of: waiting.length, heading: 'Which ' + name + ' replied?', said: saidLine('“' + name + '”', row), note: String(row.partyNotes || '').trim(), choices, saved: lead + ' ' + none };
}

/** The host's answer. `pick`: true (the one guest asked about), a guest id (that
 *  one of several), or false (someone else). */
export function sameGuestEdit(event, rowId, pick) {
  const gs0 = (event && event.guests) || [];
  const row = gs0.find((g) => g && g.id === rowId) || {};
  const several = Array.isArray(row.maybeSameAs);
  if (pick) {
    const who = askedGuests(gs0, row).find((g) => pick === true || g.id === pick) || {};
    const gs = confirmSameGuest(gs0, rowId, pick === true ? undefined : pick);
    const msg = pick === true ? 'The reply is on ' + (who.name || 'their') + '’s row now.' : saidLine(who.name, { ...row, rsvp: (gs.find((g) => g && g.id === who.id) || row).rsvp });
    return { patch: { guests: gs, kidsCount: kidsCountAfterRoster(event, gs), ...reachedPatch(event, gs) }, msg };
  }
  const msg = (row.name || 'They') + (several ? ' is on your list as a new guest.' : ' stay on the list as a separate guest.');
  return { patch: { guests: keepSeparateGuest(gs0, rowId) }, msg };
}

/** The headcount stepper's own "Lock N in" (a plan that goes by headcount). */
export function lockHeadcountEdit(n, event) {
  return { patch: { ...lockCountEdit(n, undefined, event).patch, guestEstimate: n, guestCountSource: 'host' }, msg: n + ' locked in — food, seats, and buys now size from it.' };
}
