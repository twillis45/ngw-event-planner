// ─── Guest-reply merge (extracted from App.js + HostShellV2) ───────────────────
// THE single guest-reply merge BOTH apps must consume. The exact same logic
// existed in two places — App.js's RSVP read-back useEffects (local outbox +
// server fetch) and HostShellV2's inline mergeGuestReplies helper — and any
// drift between them means the two shells disagree about who's coming. Import
// this from both; never re-implement the name-match or field-merge rules.
//
// Name-match rules (the ORIGINAL App.js rules, in priority order):
//   1. exact  — lowercase full-name equality
//   2. last+first — last name ≥3 chars AND equal, AND first names equal
//   3. first-only — first names equal, when the first name is ≥4 chars
//      (short-name guard: "Sam" alone never claims another Sam's row)
//
// On match, the guest row is updated in place (new object; inputs never
// mutated): rsvp always takes the submission's value; meal is only overwritten
// when the reply is a Yes (a "No" must not clobber a previously chosen meal);
// every other field only when the submission carries a truthy value. A row is
// counted as `merged` ONLY if something actually changed — server rows
// re-arrive on every visit, and an unchanged re-merge must not re-announce.
//
// On no match, a new guest row is added with the roster's default shape.
//
// Submissions use the normalized camelCase field names:
//   name, rsvp, meal, needs, plusOne, plusOneMeal, plusOneNeeds, kids,
//   note, mailingAddress, phone, email, idempotencyKey
// phone/email are the OPTIONAL contact a guest chose to leave at RSVP — they
// land on the guest row under the same `phone`/`email` names the roster editor
// and CSV import already use (host-side only; the invite never shows another
// guest's contact). Truthy-only overwrite: a reply without contact never
// clears a number the host already has.
// (server snake_case rows must be normalized BEFORE calling this — see the
// callers' `guest_name → name` etc. mapping).
//
// Pure: never mutates existingGuests, its guest objects, or submissions.
//
// @param {Array}  existingGuests  current roster (objects with id/name/rsvp/…)
// @param {Array}  submissions     normalized guest replies (shape above)
// @param {Object} [opts]
// @param {Function} [opts.makeId] custom id factory for added guests,
//                                 called with the submission; default id is
//                                 'g-rsvp-' + (idempotencyKey || random)
// @returns {{ guests: Array, merged: number, added: number, yesCount: number }}
//   guests   — the next roster (new array; untouched rows are the same refs)
//   merged   — existing rows that actually changed
//   added    — new rows appended
//   yesCount — guests this merge changed or added whose final rsvp === 'Yes' (once each)
//   withdrawn — rows cleared or removed because the guest deleted her reply
import { randomId } from './eventIds';
import { isBlankValue, keepCarried } from './formPatch';

// Extracted so any caller resolving a free-text name against the guest list
// (RSVP merge here, helper/owner-assignment resolution in
// helperResponsibility.js) shares the exact same match rules — see the
// name-match priority order documented above. Returns -1 when no guest
// matches; never invents or fuzzy-guesses beyond these three rules.
export function matchGuestIndexByName(guests, fullName) {
  const full = String(fullName || '').trim();
  if (!full) return -1;
  // A couple-shaped name ("Ryan and Nicole") must NEVER partial-match a
  // single-name row: the first-token rule below would land it on "Ryan", the
  // update path doesn't rewrite `name`, and Nicole would be silently discarded
  // (audit 2026-07-27). Couple strings match by exact equality only.
  const coupleShaped = /\s(?:and|&|\+)\s/i.test(full);
  const toks = full.toLowerCase().split(/\s+/).filter(Boolean);
  const first = toks[0] || '';
  const last = toks[toks.length - 1] || '';
  return (guests || []).findIndex(g => {
    const gn = String((g && g.name) || '').trim().toLowerCase();
    if (!gn) return false;
    if (gn === full.toLowerCase()) return true;
    // A name the host confirmed IS this guest ("eve" → Eve Brooks), so the
    // reply that re-arrives on every visit lands on her, not on a new row.
    if (Array.isArray(g.aka) && g.aka.includes(full.toLowerCase())) return true;
    if (coupleShaped) return false;
    const gp = gn.split(/\s+/).filter(Boolean);
    const gFirst = gp[0] || '';
    const gLast = gp[gp.length - 1] || '';
    if (last && last.length >= 3 && gLast === last && gFirst === first) return true;
    if (first.length >= 4 && gFirst === first) return true;
    return false;
  });
}

/**
 * The names in `added` already on the list, or repeated within `added`
 * (gold run, 11/5/2026: "Ana Rivera" pasted twice went in silently, and the
 * first Ana got the reply). Flagged, never refused — two guests can share a
 * name. Compared ignoring case and spacing; each name reported once.
 */
export function repeatedGuestNames(existingGuests, added) {
  const key = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const seen = new Set((existingGuests || []).map((g) => key(g && g.name)).filter(Boolean));
  const out = [];
  for (const n of added || []) {
    const k = key(n);
    if (!k) continue;
    if (seen.has(k) && !out.some((o) => key(o) === k)) out.push(String(n).trim().replace(/\s+/g, ' '));
    seen.add(k);
  }
  return out;
}

// ── A SHORT FIRST NAME IS ASKED ABOUT, NEVER ASSUMED (owner ruling, 11/5/2026) ──
// "eve" on a reply is not matched to Eve Brooks — the ladder above refuses a
// first name under four letters alone, so a stranger's reply on an open link
// can never land on the wrong guest. But when exactly one guest has that first
// name, the new row carries `maybeSameAs` and the host is asked.
export function likelySameGuest(guests, fullName) {
  const full = String(fullName || '').trim().toLowerCase();
  if (!full || /\s/.test(full) || full.length >= 4) return null;
  const hits = (guests || []).filter((g) => g && g.id && String(g.name || '').trim().toLowerCase().split(/\s+/)[0] === full
    && String(g.name || '').trim().toLowerCase() !== full);
  return hits.length === 1 ? hits[0] : null;
}

// ── THE ROW THE HOST IS ASKED ABOUT (`maybeSameAs`) ───────────────────────────
// One id: a short first name with one likely guest. A LIST of ids: a name two
// or more guests share ("Which Maria replied?", owner 12/26/2026). One reader.
export const askedIds = (row) => [].concat((row && row.maybeSameAs) || []);
/** The guests `row` may be who are still on the list, in list order. */
export function askedGuests(guests, row) {
  const ids = new Set(askedIds(row));
  return ids.size ? (guests || []).filter((g) => g && g !== row && ids.has(g.id)) : [];
}
// A row held for a shared name is its own reply's alone: no other reply may be
// written on it by name or contact.
const isHeld = (g) => !!g && Array.isArray(g.maybeSameAs);
// The reply keys a row holds. A row a reply added carries its key in its id.
const ADDED = 'g-rsvp-';
const keysOf = (g) => (g && (g.replyKeys || (String(g.id).startsWith(ADDED) ? [String(g.id).slice(ADDED.length)] : []))) || [];
const withKeys = (g, keys) => {
  const more = keys.filter((k) => k && !keysOf(g).includes(k));
  return more.length ? { ...g, replyKeys: [...keysOf(g), ...more] } : g;
};

const HOSTS_ON_ROW = ['group', 'table', 'tableId', 'seat', 'seatId', 'checkedIn', 'giftReceived', 'giftWhat', 'giftCash', 'thankYouSent', 'thankYouSkipped'];

/** The host said this reply is `pickId` (or, with one guest asked about, yes):
 *  it goes on that guest by the one field merge below and the row goes. The
 *  guest remembers the reply's own key; a short first name's single ask also
 *  keeps it as her alias. A shared name never becomes anyone's alias. */
export function confirmSameGuest(guests, rowId, pickId) {
  const list = guests || [];
  const row = list.find((g) => g && g.id === rowId);
  const asked = askedGuests(list, row);
  const target = pickId ? asked.find((g) => g.id === pickId) : asked.length === 1 ? asked[0] : null;
  if (!row || !target) return list;
  const put = applyReply(target, replyOnRow(row, target), 'name');
  // The latest answer wins here too: one she gave after this reply stays hers.
  const newer = Date.parse(target.repliedAt) > Date.parse(row.repliedAt);
  const next = withKeys(newer ? { ...applyReply(put, replyOnRow(target, target), 'name'), repliedAs: put.repliedAs } : put, keysOf(row));
  if (!next.repliedAs) delete next.repliedAs;
  const alias = String(row.name || '').trim().toLowerCase();
  const aliased = !isHeld(row) && alias ? { ...next, aka: [...new Set([...(Array.isArray(target.aka) ? target.aka : []), alias])] } : next;
  // What the host did on the held row while it waited goes with it; the guest's own value wins.
  const named = keepCarried(Object.fromEntries(HOSTS_ON_ROW.filter((k) => !isBlankValue(row[k])).map((k) => [k, row[k]])), aliased);
  return list.filter((g) => g !== row).map((g) => (g === target ? named : g));
}

/** The host renamed a guest in place (guest editor, owner 11/24/2026). The old
 *  name becomes her alias, so the replies that re-arrive under it (and a CSV
 *  row that only has it) still land on her row. Null when there is nothing to
 *  save: a blank name, or the same one. */
export function renamedGuestPatch(g, nextName) {
  const name = String(nextName || '').trim();
  const old = String((g && g.name) || '').trim();
  if (!name || name === old) return null;
  const was = old.toLowerCase();
  if (!was || was === name.toLowerCase()) return { name };
  return { name, aka: [...new Set([...(Array.isArray(g.aka) ? g.aka : []), was])] };
}

/** "Maria Garcia or Maria Lopez"; three or more get commas. Two or more who
 *  share one full name are counted instead of repeated. */
function eitherName(guests) {
  const names = guests.map((g) => g.name);
  if (names.length > 1 && new Set(names.map(nameKey)).size === 1) return 'one of ' + names.length + ' guests named ' + names[0];
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' or ' + names[names.length - 1] : names[0];
}

const CHECK_GUESTS = ' — check Guests.';
/** A notice as it reads on Guests itself: "check Guests" and its button go
 *  (owner, 12/26/2026). Any other notice is unchanged. */
export function noticeOnGuests(msg, action) {
  return msg && msg.includes(CHECK_GUESTS) ? { msg: msg.replace(CHECK_GUESTS, '.'), action: null } : { msg, action };
}

/** The replies-came-in line for rows this batch flagged — so the host hears
 *  the question when the reply lands, not only inside the Guests sheet. */
export function sameGuestAskLine(before, after) {
  const had = new Set((before || []).map((g) => g && g.id));
  const asks = (after || []).filter((g) => g && !had.has(g.id))
    .map((row) => ({ row, who: askedGuests(after, row) }))
    .filter((a) => a.who.length);
  if (!asks.length) return '';
  if (asks.length === 1) {
    const { row, who } = asks[0];
    return ' A reply signed “' + row.name + '” ' + (who.length > 1 ? 'could be ' : 'may be ') + eitherName(who) + CHECK_GUESTS;
  }
  return ' ' + asks.length + ' replies may be guests already on your list' + CHECK_GUESTS;
}

/** The host said no: two people. The question is not asked again. */
export function keepSeparateGuest(guests, rowId) {
  return (guests || []).map((g) => {
    if (!g || g.id !== rowId || !('maybeSameAs' in g)) return g;
    const { maybeSameAs, ...rest } = g;
    return rest;
  });
}

// ── WHICH GUEST A REPLY BELONGS TO: ONE ANSWER, HERE (owner bug 12/4/2026) ──
// "Host sent invite by email and guest put different name and contact
// information. App picked it up as new guest." A reply that came through her
// own emailed link (backend migration 036) carries her row's id (`guestId`),
// and that id decides, whatever name, email or phone she typed (a nickname, a
// married name, a work email). Only then the shared link's rules, in order:
//   1. her own link: the row with her id;
//   2. the name ladder (replyNameIndex: matchGuestIndexByName, narrowed);
//   3. her contact: the ONE row with the same email, else the ONE row with the
//      same phone (two rows sharing one, a household, decide nothing);
//   4. nothing: a new guest. Only a shared-link reply can get here.
// An id the list no longer has falls back to 2–4, as the shared link does.
// "WHICH MARIA REPLIED?" (owner, 12/26/2026). Between 1 and 2: the row that
// already has this reply's own key. Within 2: a name two or more guests fit is
// settled only by an email or phone matching exactly one of them; otherwise
// nobody is chosen and `among` names them, for the host to pick.
// Every caller that attaches a reply to a guest asks this; none matches by
// name on its own (sweep: aReplyKeepsTheInvitedGuest.test.js).
const nameKey = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
const emailKey = (e) => String(e || '').trim().toLowerCase();
const phoneKey = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 11 && d[0] === '1' ? d.slice(1) : d; };

function oneRowWith(guests, key, want) {
  if (!want) return -1;
  let hit = -1;
  for (let i = 0; i < guests.length; i++) {
    if (guests[i] && key(guests[i]) === want) { if (hit >= 0) return -1; hit = i; }
  }
  return hit;
}

// ── A DIFFERENT PERSON'S ROW IS NEVER TAKEN (12/26/2026) ─────────────────────
// Guest replies only: the ladder above is unchanged, so helper names and sent
// helper links resolve as they did. A name is read here only when it is one
// person written in Latin letters; anything else keeps the ladder's answer.
export const MANY_PEOPLE = /[&+/]|,(?!\s*[js]r\b)|(^|[^\p{L}])(and|plus|with|family)(?!\p{L})/iu; // no lookbehind: Safari below 16.4
const NOT_LATIN = /(?!\p{Script=Latin})\p{L}/u;
const AFTER_NAME = /^([js]r|ii|iii|iv|phd|md|dds|dmd|dvm|rn|esq)$/; // never a last name

/** { first, rest, suffix, all } of one person's name, or null (not read). */
function personOn(name) {
  const raw = String(name || '').normalize('NFC').toLowerCase();
  if (NOT_LATIN.test(raw) || MANY_PEOPLE.test(raw)) return null;
  const n = raw.replace(/\([^)]*\)/g, ' '); // a note on the row is not a name
  const all = n.split(/[\s,-]+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => /\p{L}/u.test(w));
  const words = all.filter((w, i) => i === 0 || !(AFTER_NAME.test(w) || /\p{N}/u.test(w)));
  const suffix = all.slice(1).find((w) => /^[js]r$/.test(w)) || '';
  return words.length ? { first: words[0], rest: words.slice(1), suffix, all } : null;
}

// Accents and letters like ø are not a difference; an initial fits its name.
const sameLetters = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }) === 0;
const sameWord = (a, b) => sameLetters(a, b)
  || (a.length === 1 && b.startsWith(a)) || (b.length === 1 && a.startsWith(b));
const jrAgainstSr = (a, b) => !!(a && b && a.suffix && b.suffix && a.suffix !== b.suffix);
const hasLastName = (p, of) => of.rest.length > 0 && p.rest.some((w) => sameWord(w, of.rest[of.rest.length - 1]));
// The words a name ends in, run together: "De La Cruz" reads as "Delacruz".
const endings = (p) => p.rest.map((_, i) => p.rest.slice(i).join(''));
const sameEnding = (a, b) => endings(a).some((x) => endings(b).some((y) => sameLetters(x, y)));
// Neither last name appears anywhere in the other name. A middle name, a
// second surname or a missing one is not a different person.
const clearlyDifferent = (a, b) => jrAgainstSr(a, b)
  || (a.rest.length > 0 && b.rest.length > 0 && !hasLastName(a, b) && !hasLastName(b, a) && !sameEnding(a, b));
const wordsOf = (p) => p.all.join(' ');

/** matchGuestIndexByName for a guest's reply: her exact full-name row beats a
 *  first-name match, and a clearly different person's row is passed over. */
function replyNameIndex(list, fullName) {
  const ix = matchGuestIndexByName(list, fullName);
  const typed = ix < 0 ? null : personOn(fullName);
  if (!typed) return ix;
  const low = String(fullName).trim().toLowerCase();
  const named = (g) => String((g && g.name) || '').trim().toLowerCase() === low;
  const aliased = (g) => !!g && Array.isArray(g.aka) && g.aka.includes(low);
  // The ladder's row is already exact, or names more than one person: keep it.
  if (named(list[ix]) || aliased(list[ix]) || !personOn(list[ix].name)) return ix;
  const sameWords = (g) => { const p = g && personOn(g.name); return !!p && wordsOf(p) === wordsOf(typed); };
  for (const exact of [named, aliased, sameWords]) {
    const at = list.findIndex(exact);
    if (at >= 0) return at;
  }
  const differs = (g) => differsFrom(g, typed);
  if (!differs(list[ix])) return ix;
  // The next row the ladder would take, if it is one person who could be them.
  // Never a row naming several: passing one row over must not write on a pair.
  const next = matchGuestIndexByName(list.map((g) => (differs(g) ? null : g)), fullName);
  return next >= 0 && personOn(list[next].name) ? next : -1;
}

// Her first name is the name's first word, or the whole typed name is on the row.
const rowFits = (g, sub) => {
  const typed = personOn(sub && sub.name);
  const p = typed && personOn(g.name);
  return nameKey(g.name) === nameKey(sub && sub.name) || (Array.isArray(g.aka) && g.aka.includes(nameKey(sub && sub.name)))
    || (!!p && sameWord(p.first, typed.first));
};
// Every name the row goes by is another person's.
const differsFrom = (g, typed) => {
  if (!g || !personOn(g.name)) return false;
  const known = [g.name, ...(Array.isArray(g.aka) ? g.aka : [])].map(personOn).filter(Boolean);
  return known.every((p) => clearlyDifferent(typed, p));
};

/** The row that already holds this reply, by its own key, or -1. A shared
 *  computer reuses a key, so a clearly different name is not followed. */
function keyIndex(list, sub) {
  const key = sub && sub.idempotencyKey;
  if (!key) return -1;
  const ix = list.findIndex((g) => keysOf(g).includes(key));
  const typed = ix >= 0 && personOn(sub.name);
  return ix >= 0 && typed && differsFrom(list[ix], typed) ? -1 : ix;
}

/** A plan from before reply keys: a row stamped no earlier than this reply,
 *  and holding no key when this batch began (`keyless`, by id: two replies may
 *  both be on it), already has it. Never asked about again. */
function mergedBeforeKeys(list, ixs, sub, keyless) {
  const at = Date.parse(sub && sub.at);
  const took = (i) => (keyless ? keyless.has(list[i].id) : !list[i].replyKeys) && Date.parse(list[i].repliedAt) >= at;
  const exact = ixs.find((i) => took(i) && Date.parse(list[i].repliedAt) === at);
  return exact != null ? exact : ixs.find(took);
}

/** The rows a name could mean, when that is two or more; the one her last name
 *  picks out of several; otherwise []. */
function namesakeIndexes(list, fullName) {
  const typed = personOn(fullName);
  if (!typed) return [];
  const low = nameKey(fullName);
  const named = (g) => nameKey(g.name) === low;
  const aliased = (g) => Array.isArray(g.aka) && g.aka.includes(low);
  const ladder = (g) => matchGuestIndexByName([g], fullName) === 0;
  const where = (fits) => list.reduce((out, g, i) => (g && g.id != null && fits(g) ? [...out, i] : out), []);
  let ixs;
  if (typed.all.length === 1) {
    // One word never says which: every row by that first name, alias or full name.
    ixs = where((g) => named(g) || aliased(g) || ladder(g) || sameLetters((personOn(g.name) || { first: '' }).first, typed.first));
  } else {
    // Her exact row beats a first-name match; so does her last name.
    const sameWords = (g) => { const p = personOn(g.name); return !!p && wordsOf(p) === wordsOf(typed); };
    for (const exact of [named, aliased, sameWords]) {
      ixs = where(exact);
      if (ixs.length) return ixs.length > 1 ? ixs : [];
    }
    // Either way round: "Maria Garcia Lopez" could be Maria Garcia or Maria Lopez.
    const herLast = (g) => { const p = personOn(g.name); return !!p && (hasLastName(p, typed) || hasLastName(typed, p)); };
    const could = where((g) => !differsFrom(g, typed)
      && (ladder(g) || (!!(personOn(g.name) || {}).suffix && personOn(g.name).first === typed.first && herLast(g))));
    const last = could.filter((i) => herLast(list[i]));
    if (last.length === 1 && could.length > 1) return last;
    ixs = last.length ? last : could;
  }
  return ixs.length > 1 ? ixs : [];
}

/** Of those rows, the ONE her email or phone points to, or -1. */
function contactAmong(list, ixs, sub) {
  const only = (key, want) => { const hit = oneRowWith(ixs.map((i) => list[i]), key, want); return hit < 0 ? null : ixs[hit]; };
  const phone = phoneKey(sub && sub.phone);
  const hits = new Set([
    only((g) => emailKey(g.email), emailKey(sub && sub.email)),
    only((g) => phoneKey(g.phone), phone.length >= 10 ? phone : ''),
  ].filter((i) => i != null));
  return hits.size === 1 ? [...hits][0] : -1;
}

/** { ix, by }: the guest a reply belongs to, and how it was found
 *  ('link' | 'name' | 'contact'); ix -1 (by null) is a new guest, or, with
 *  `among` (guest ids), one only the host can name. PURE. */
export function replyGuestMatch(guests, sub, keyless) {
  const list = guests || [];
  const id = sub && sub.guestId != null ? String(sub.guestId) : '';
  if (id) {
    const ix = list.findIndex((g) => g && String(g.id) === id);
    if (ix >= 0) return { ix, by: 'link' };
  }
  const kept = keyIndex(list, sub);
  const open = list.map((g) => (isHeld(g) ? null : g));
  if (kept >= 0) {
    const mine = { ix: kept, by: rowFits(list[kept], sub) ? 'name' : 'contact' };
    if (!isHeld(list[kept])) return mine;
    // Held, and since known: by an email or phone, or a fuller name than she
    // first typed. The same name alone never is, even with one of them left.
    const mayBe = list.reduce((out, g, i) => (askedIds(list[kept]).includes(g && g.id) ? [...out, i] : out), []);
    const known = contactAmong(list, mayBe, sub);
    if (known >= 0) return { ix: known, by: 'name' };
    const now = nameKey(sub.name) === nameKey(list[kept].name) ? null : replyGuestMatch(open, sub, new Set());
    return now && mayBe.includes(now.ix) ? now : mine;
  }
  const namesakes = namesakeIndexes(open, sub && sub.name);
  if (namesakes.length === 1) return { ix: namesakes[0], by: 'name' };
  if (namesakes.length) {
    const had = mergedBeforeKeys(open, namesakes, sub, keyless);
    const one = had != null ? had : contactAmong(open, namesakes, sub);
    return one >= 0 ? { ix: one, by: 'name' } : { ix: -1, by: null, among: namesakes.map((i) => open[i].id) };
  }
  const byName = replyNameIndex(open, sub && sub.name);
  if (byName >= 0) return { ix: byName, by: 'name' };
  // A shared household contact never carries a Jr's reply to a Sr, or back. A
  // reply whose name row was passed over reaches only one person with her first
  // name (a married name), never whoever else shares that email or phone.
  const typed = personOn(sub && sub.name);
  const passed = !!typed && matchGuestIndexByName(open, sub.name) >= 0;
  const herFirst = (g) => {
    const p = personOn(g.name);
    return !!p && sameLetters(typed.first, p.first);
  };
  const theirs = (ix) => ix >= 0 && !jrAgainstSr(typed, personOn(list[ix].name))
    && (!passed || herFirst(list[ix]));
  const email = emailKey(sub && sub.email);
  const byEmail = oneRowWith(open, (g) => emailKey(g.email), email);
  if (theirs(byEmail)) return { ix: byEmail, by: 'contact' };
  const phone = phoneKey(sub && sub.phone);
  const byPhone = phone.length >= 10 ? oneRowWith(open, (g) => phoneKey(g.phone), phone) : -1;
  if (theirs(byPhone)) return { ix: byPhone, by: 'contact' };
  return { ix: -1, by: null };
}

/** The index replyGuestMatch finds, or -1. */
export const replyGuestIndex = (guests, sub) => replyGuestMatch(guests, sub).ix;

/**
 * A server reply row (GET /api/events/{id}/rsvps, snake_case) as the merge
 * reads it. THE one mapping: every shell reads replies through it, so no
 * caller can drop her link's `guest_id` again (the old app did, 12/4/2026).
 */
export function replyFromServerRow(r) {
  const x = r || {};
  return {
    name: x.guest_name, rsvp: x.rsvp, meal: x.meal, needs: x.needs,
    plusOne: x.plus_one, plusOneMeal: x.plus_one_meal, plusOneNeeds: x.plus_one_needs,
    kids: x.kids, note: x.note, idempotencyKey: x.idempotency_key,
    // A reply the guest deleted from her invite (11/11/2026).
    withdrawn: x.withdrawn === true,
    allergens: x.allergens, diets: x.diets, access: x.access,
    picksCrabs: typeof x.picks_crabs === 'boolean' ? x.picks_crabs : undefined,
    lodgingPick: x.lodging_pick || undefined,
    datePicks: Array.isArray(x.date_picks) ? x.date_picks : undefined,
    phone: x.phone, email: x.email, mailingAddress: x.mailing_address,
    // Each reply's own time, so the merge applies a changed answer last.
    at: x.updated_at || x.submitted_at,
    // Her own link's row (migration 036): the reply answers that row.
    guestId: x.guest_id || undefined,
  };
}

// ── WHAT SHE TYPED THAT DIFFERS FROM THE HOST'S ROW (owner, 12/4/2026) ───────
// Kept on the row as `repliedAs` ({ name?, email?, phone? }) and shown to the
// host ("Replied as “Maggie A.” · maggie@example.com"). The host's own name,
// email and phone are never overwritten by a reply: a blank one is filled
// (and remembered in `contactFromReply`, so deleting the reply takes it off
// again), a filled one stays until the host says "Use these details".
// "Keep yours" remembers what was declined (`repliedAsKept`), so the same
// details re-arriving on every visit don't ask again.
const CONTACT = ['email', 'phone'];
const sameContact = (f, a, b) => (f === 'phone' ? phoneKey(a) === phoneKey(b) : emailKey(a) === emailKey(b));

function repliedAsFor(g, sub, by, filled) {
  const out = {};
  const typed = String((sub && sub.name) || '').trim().replace(/\s+/g, ' ');
  if (by !== 'name' && typed) {
    const known = [nameKey(g.name), ...(Array.isArray(g.aka) ? g.aka.map(nameKey) : [])];
    if (!known.includes(nameKey(typed))) out.name = typed;
  }
  for (const f of CONTACT) {
    const theirs = String((sub && sub[f]) || '').trim();
    const mine = String(g[f] || '').trim();
    if (theirs && mine && !filled.has(f) && !sameContact(f, theirs, mine)) out[f] = theirs;
  }
  return out;
}

/** "Replied as “Maggie A.” · maggie@example.com", or "Replied with …" when
 *  only her contact differs. '' when there is nothing to say. */
export function repliedAsLine(ra) {
  if (!ra) return '';
  const contact = [ra.email, ra.phone].filter(Boolean);
  if (ra.name) return ['Replied as “' + ra.name + '”', ...contact].join(' · ');
  return contact.length ? 'Replied with ' + contact.join(' · ') : '';
}

/** The host said "Use these details": her row takes what the guest gave (the
 *  old name kept as an alias, as a rename does). */
export function acceptRepliedAs(guests, id) {
  return (guests || []).map((g) => {
    if (!g || g.id !== id || !g.repliedAs) return g;
    const ra = g.repliedAs;
    const { repliedAs: _ra, repliedAsKept: _k, ...rest } = g;
    const next = { ...rest, ...(ra.name ? renamedGuestPatch(g, ra.name) || {} : {}) };
    const filled = new Set(Array.isArray(g.contactFromReply) ? g.contactFromReply : []);
    for (const f of CONTACT) if (ra[f]) { next[f] = ra[f]; filled.delete(f); }
    if (filled.size) next.contactFromReply = [...filled]; else delete next.contactFromReply;
    return next;
  });
}

/** The host said "Keep yours": her row stays as the host has it, and these
 *  same details are not asked about again. */
export function keepHostsDetails(guests, id) {
  return (guests || []).map((g) => {
    if (!g || g.id !== id || !g.repliedAs) return g;
    const { repliedAs, ...rest } = g;
    return { ...rest, repliedAsKept: JSON.stringify(repliedAs) };
  });
}

// The reply's row, by the one matcher above.
function rowFor(guests, sub, keyless) {
  return replyGuestMatch(guests, sub, keyless);
}

// The free-text needs are a comma list ("Shellfish, Vegan"): added to the same way.
function allNeeds(have, more) {
  const items = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!String(more || '').trim()) return have;
  if (!items(have).length) return more;
  const all = allAllergies(items(have), items(more));
  return all.length === items(have).length ? have : all.join(', ');
}

// ALLERGIES ARE ADDED TO, NEVER REPLACED (owner, 12/26/2026): a reply cannot
// take off one the host, or an earlier reply, put on the guest.
function allAllergies(have, more) {
  if (!Array.isArray(more) || !more.length) return have;
  const seen = new Set((have || []).map(nameKey));
  const extra = more.filter((a) => !seen.has(nameKey(a)));
  return extra.length ? [...(have || []), ...extra] : have;
}

const atOf = (x) => (Number.isFinite(Date.parse(x && x.at)) ? x.at : null);
const later = (a, b) => (!a ? b : !b ? a : Date.parse(b) >= Date.parse(a) ? b : a);

/** A reply written on a guest's row: THE one field merge (the loop below, and
 *  the host's pick of which guest replied). Returns the new row. */
function applyReply(g, sub, by) {
  // Her contact fills a blank; a filled one is the host's and stays
  // (repliedAs says what she gave instead).
  const filled = new Set(Array.isArray(g.contactFromReply) ? g.contactFromReply : []);
  const diff = repliedAsFor(g, sub, by, filled);
  const contact = {};
  for (const f of CONTACT) {
    const theirs = String(sub[f] || '').trim();
    if (theirs && (!String(g[f] || '').trim() || filled.has(f))) { contact[f] = theirs; filled.add(f); }
  }
  const ask = Object.keys(diff).length && JSON.stringify(diff) !== g.repliedAsKept;
  const next = {
    ...g,
    rsvp: sub.rsvp,
    meal: sub.rsvp === 'Yes' ? (sub.meal || g.meal) : g.meal,
    needs: allNeeds(g.needs, sub.needs),
    // Structured dietary/access (redesigned invite) — arrays flow to food
    // sizing/flags and seating. Overwrite only when the reply carried them,
    // so an older free-text-only reply doesn't wipe a structured one.
    allergens: allAllergies(g.allergens, sub.allergens),
    diets: (Array.isArray(sub.diets) && sub.diets.length) ? sub.diets : g.diets,
    access: (Array.isArray(sub.access) && sub.access.length) ? sub.access : g.access,
    plusOne: sub.plusOne || g.plusOne,
    plusOneMeal: sub.plusOneMeal || g.plusOneMeal,
    plusOneNeeds: allNeeds(g.plusOneNeeds, sub.plusOneNeeds),
    kids: sub.kids || g.kids,
    address: sub.mailingAddress || g.address,
    partyNotes: sub.note || g.partyNotes,
    // Guest-offered contact (invite's optional "how to reach you" ask) —
    // same field names the roster editor writes, so the host's chase
    // affordances (tel:/sms:/mailto:) read one shape from either source.
    // It fills a blank only (above); the host's own never changes here.
    ...contact,
    ...(filled.size ? { contactFromReply: [...filled] } : {}),
    ...(ask ? { repliedAs: diff } : {}),
    // Crab-picker answer (only carried when the guest actually answered —
    // an absent answer must not overwrite a recorded one).
    ...(typeof sub.picksCrabs === 'boolean' ? { picksCrabs: sub.picksCrabs } : {}),
    // Rental-house preference (migration 016) — same rule as the crab answer:
    // only carried when the guest actually answered, so an absent pick can
    // never blank a recorded one. Applies to BOTH branches: the merge into an
    // existing roster row AND the row created for a brand-new replier.
    ...(String(sub.lodgingPick || '').trim() ? { lodgingPick: String(sub.lodgingPick).trim() } : {}),
    // The date poll (migration 034): the ranges she ticked, same rule — a
    // reply without ticks never blanks the ones she sent before.
    ...(Array.isArray(sub.datePicks) && sub.datePicks.length ? { datePicks: sub.datePicks.map(String) } : {}),
    ...(atOf(sub) ? { repliedAt: later(g.repliedAt, atOf(sub)) } : {}),
  };
  // Each key keeps its place (a re-arriving reply must compare equal).
  if (!ask) delete next.repliedAs;
  if (!filled.size) delete next.contactFromReply;
  return next;
}

/** A held row read back as the reply it came from (blanks left out), for the
 *  one field merge. */
function replyOnRow(row, target) {
  const out = { name: row.name, rsvp: row.rsvp || target.rsvp, at: row.repliedAt };
  const from = { mailingAddress: 'address', note: 'partyNotes' };
  for (const f of ['meal', 'needs', 'allergens', 'diets', 'access', 'plusOne', 'plusOneMeal', 'plusOneNeeds', 'kids', 'mailingAddress', 'note', 'phone', 'email', 'lodgingPick', 'datePicks']) {
    const v = row[from[f] || f];
    if (!isBlankValue(v)) out[f] = v;
  }
  if (typeof row.picksCrabs === 'boolean') out.picksCrabs = row.picksCrabs;
  return out;
}

export function mergeGuestReplies(existingGuests, submissions, opts = {}) {
  let guests = [...(existingGuests || [])];
  let added = 0;
  const keyless = new Set(guests.filter((g) => g && !g.replyKeys).map((g) => g.id));
  // THE LATEST ANSWER WINS (owner's Vida run, 11/5/2026). The server returns
  // replies newest first, and applying them in that order let a guest's OLDER
  // answer overwrite her change ("Maybe" over "Yes"). When every reply carries
  // its time (`at`), apply them oldest → newest; otherwise the given order is
  // already chronological (the same-browser outbox appends).
  const list = (submissions || []).filter(Boolean);
  const stamped = list.length > 0 && list.every((x) => Number.isFinite(Date.parse(x.at)));
  const ordered = stamped ? [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)) : list;
  // Counted per GUEST, not per row: a guest who changed her answer is one
  // reply, and "K yes" is the number of those guests whose final answer is Yes
  // — the same figure the list shows.
  const changed = new Set();   // existing guests this batch changed, plus guests it added
  // A reply's own time (11/29/2026): bookkeeping, not news. Compared without it,
  // so an old reply gaining its stamp is not announced as a new one.
  const news = (g) => g && { ...g, repliedAt: undefined, replyKeys: undefined };
  const sameish = (a, b) => JSON.stringify(news(a)) === JSON.stringify(news(b));
  let withdrawn = 0;
  let removedAny = false;
  const clearedRefs = new Set();   // rows a deleted reply emptied (counted as withdrawn, not as replies)
  for (const sub of ordered) {
    const full = String(sub.name || '').trim();
    if (!full) continue;
    // A GUEST DELETED HER REPLY (11/11/2026, backend public_rsvp_withdraw). The
    // copy this merge made of it must go too, or "delete my reply" deletes
    // nothing the host sees. A row her reply ADDED (id g-rsvp-<key>) is removed;
    // a row the host already had keeps its name and loses every answer.
    if (sub.withdrawn) {
      const own = sub.idempotencyKey ? guests.findIndex((g) => g && g.id === 'g-rsvp-' + sub.idempotencyKey) : -1;
      if (own >= 0) { guests.splice(own, 1); withdrawn += 1; removedAny = true; continue; }
      const wx = rowFor(guests, sub).ix;
      if (wx < 0) continue;
      const g = guests[wx];
      const { picksCrabs: _pc, lodgingPick: _lp, datePicks: _dp, repliedAs: _ra, contactFromReply: _cf, ...rest } = g;
      // Her reply's contact goes with it; the host's own email and phone stay
      // (the address the invite went to is the host's, not the reply's).
      const fromReply = new Set(Array.isArray(g.contactFromReply) ? g.contactFromReply : []);
      const cleared = {
        ...rest, rsvp: '', meal: '—', needs: '', allergens: [], diets: [], access: [],
        plusOne: '', plusOneMeal: '—', plusOneNeeds: '', kids: 0, address: '',
        partyNotes: '',
        phone: fromReply.has('phone') ? '' : (g.phone || ''),
        email: fromReply.has('email') ? '' : (g.email || ''),
      };
      if (JSON.stringify(cleared) !== JSON.stringify(g)) { guests[wx] = cleared; clearedRefs.add(cleared); withdrawn += 1; }
      continue;
    }
    const { ix: at, by, among } = rowFor(guests, sub, keyless);
    let ix = at;
    if (ix >= 0) {
      // The row this same reply was held on, now that its guest is known.
      const id = guests[ix].id;
      const waiting = !isHeld(guests[ix]) && guests.find((x) => isHeld(x) && keysOf(x).includes(sub.idempotencyKey) && askedIds(x).includes(id));
      if (waiting) { guests = confirmSameGuest(guests, waiting.id, id); ix = guests.findIndex((x) => x && x.id === id); removedAny = true; }
      const g = guests[ix];
      // The reply's own key stays with the row it went to: bookkeeping, not news.
      const next = withKeys(applyReply(g, sub, by), [sub.idempotencyKey]);
      // Server rows re-arrive on every visit — only count real changes.
      if (JSON.stringify(next) !== JSON.stringify(g)) guests[ix] = next;
    } else {
      // Asked about: a name several guests share, else a short name with one
      // likely guest. Such a row is in no group — nobody has said whose it is.
      const maybe = among || (likelySameGuest(guests, full) || {}).id;
      // A custom id (the old app's) does not carry the key, so it is written on.
      guests.push(withKeys({
        ...(maybe ? { maybeSameAs: maybe } : {}),
        id: opts.makeId ? opts.makeId(sub) : 'g-rsvp-' + (sub.idempotencyKey || randomId(8)),
        name: full,
        group: maybe ? '' : 'Friends',
        rsvp: sub.rsvp || '',
        meal: sub.meal || '—',
        needs: sub.needs || '',
        allergens: Array.isArray(sub.allergens) ? sub.allergens : [],
        diets: Array.isArray(sub.diets) ? sub.diets : [],
        access: Array.isArray(sub.access) ? sub.access : [],
        plusOne: sub.plusOne || '',
        plusOneMeal: sub.plusOneMeal || '—',
        plusOneNeeds: sub.plusOneNeeds || '',
        kids: sub.kids || 0,
        address: sub.mailingAddress || '',
        partyNotes: sub.note || '',
        phone: sub.phone || '',
        email: sub.email || '',
        ...(typeof sub.picksCrabs === 'boolean' ? { picksCrabs: sub.picksCrabs } : {}),
        // Rental-house preference (migration 016) — same rule as the crab answer:
        // only carried when the guest actually answered, so an absent pick can
        // never blank a recorded one. Applies to BOTH branches: the merge into an
        // existing roster row AND the row created for a brand-new replier.
        ...(String(sub.lodgingPick || '').trim() ? { lodgingPick: String(sub.lodgingPick).trim() } : {}),
        // The date poll (migration 034): the ranges she ticked, same rule — a
        // reply without ticks never blanks the ones she sent before.
        ...(Array.isArray(sub.datePicks) && sub.datePicks.length ? { datePicks: sub.datePicks.map(String) } : {}),
        ...(atOf(sub) ? { repliedAt: atOf(sub) } : {}),
      }, [sub.idempotencyKey]));
      added += 1;
    }
  }
  // Changed = different at the END from where it STARTED. Applied in time
  // order, a guest's older rows re-arriving flip her answer and flip it back
  // (Yes → Maybe → Yes); that is not a reply. Added guests are always news.
  const start = existingGuests || [];
  let addedNow = added;
  if (!removedAny) {
    start.forEach((g, ix) => { if (!sameish(guests[ix], g)) changed.add(ix); });
    for (let ix = start.length; ix < guests.length; ix++) changed.add(ix);
  } else {
    // A deleted reply removed a row, so positions shifted: compare each row
    // with the starting row of the same id (same reference = untouched).
    const was = new Map(start.filter((g) => g && g.id != null).map((g) => [g.id, g]));
    const kept = new Set(start);
    let fresh = 0;
    guests.forEach((g, ix) => {
      if (kept.has(g)) return;
      const before = g && g.id != null ? was.get(g.id) : undefined;
      if (before === undefined) { fresh += 1; changed.add(ix); }
      else if (!sameish(before, g)) changed.add(ix);
    });
    addedNow = fresh;
  }
  // Only the guests THIS batch changed or added, so "N replies came in — K yes"
  // describes the same N. Rows re-arriving unchanged on every visit are not news.
  const yesCount = [...changed].filter((ix) => guests[ix] && guests[ix].rsvp === 'Yes').length;
  const replies = [...changed].filter((ix) => !clearedRefs.has(guests[ix])).length;
  const mergedNow = Math.max(0, replies - addedNow);
  return { guests, merged: mergedNow, added: addedNow, yesCount, withdrawn };
}
