// smartParseEvent — the "What are we planning?" free-text parser (V2's
// "Say it like you'd text a friend" input). Extracted from HostShellV2.jsx
// into a shared, pure, testable function — every extraction here used to be
// unverifiable except by hand in a live browser tab; this file gets real
// unit test coverage instead.
//
// Every signal here is a REAL resolver reading the actual text — nothing is
// invented. Where the text is ambiguous (a month+year with no day, a season,
// a bare "next month"), the parser surfaces a `monthYear` OPTIONS signal for
// the host to pick a real day from (see HostShellV2.jsx's date editor) rather
// than guessing a specific day and silently committing it.

import { mourningPlan } from './mourningPlans';
import { clock24, parseClock } from './clock';
import { SAID_KIND_OF_PLACE } from './venueFor';
import { DATE_WORDS, DAY_WORDS, MONTH_WORDS, MONTHS, PARTS_OF_DAY } from './eventName';
import { readIntlDestination } from './intlDestination';
import { ALL_PLAYBOOKS } from './playbooks';
import { matchVacationArea } from './vacationAreas';
import { matchLandmark } from './knowledge/landmarkGazetteer';
import { mourningIn } from './griefWords.mjs';
import { REL_WORDS, KIN_SOURCE, isTitle, isFamilyTitle } from './kinWords.mjs';
import { resolveCanonicalType, griefGatheringFor, GENERIC_GATHERING_WORDS, NO_PLAN_OCCASIONS } from './eventTaxonomyAdapter';
import { parseVenueLocation, resolveSpokenCity, US_STATE_NAME_TO_ABBR, readState, isUsStateAbbr, STATE_CODE_IS_A_WORD } from './cityText';
import { resolveHoliday } from './holidayDates.mjs';
// ── EVERY DATE THIS PARSER EMITS IS A LOCAL CALENDAR DATE ───────────────────
//
// It used `toISOString().slice(0, 10)` at THIRTEEN sites, four of them behind
// `setHours(12)` — the noon trick, which is safe only while the UTC offset is
// inside +/-12 and slides a day beyond it. The other nine had no guard at all.
//
// MEASURED 2026-09-26 at TZ=Pacific/Kiritimati (UTC+14): this parser's own suite
// plus parseCorpusGolden, howPeopleActuallyWriteIt, guestCountNouns,
// dateSpanIntake, vidaIntakeParse and destinationBarePlace all failed on dates
// one day off. A host who says "tomorrow" means a day on THEIR calendar, which
// is what `localISO` returns; `toISOString()` answers in UTC.
//
// The `setHours(12)` calls are left alone. They are no longer load-bearing for
// the formatting, and removing them would be a second change riding along.
import { localISO } from './dates';
import { weekdayClash as _weekdayClash } from './weekdayClash';

// Occasion choices = the REAL playbook catalog: every type the engine ships a
// full playbook for, minus the business types a host never plans.
export const HOST_TYPES = ALL_PLAYBOOKS
  .map(pb => pb && pb.type)
  .filter(t => t && !/board meeting|conference|team retreat/i.test(t));
// What her sentence may NAME is every plan there is: a work event she types is read as one (12/30/2026), though the
// picker does not offer it.
const NAMEABLE_TYPES = ALL_PLAYBOOKS.map(pb => pb && pb.type).filter(Boolean);

// ── A MEAL ON ANOTHER DAY IS NOT HERS (12/30/2026) ──────────────────────────
// "Birthday June 12, dinner the night before at 7pm" moved her start time, and "…, rehearsal dinner June 11" planned a
// Dinner Party. Such a clause is set aside when the rest of the sentence still names her event.
const _ANOTHER_DAYS_MEAL = new RegExp(`(^|[,;.])[^,;.]*\\b(?:rehearsal\\s+dinner\\s+(?:on\\s+)?(?:${MONTH_WORDS})\\.?\\s+\\d{1,2}|(?:dinner|brunch|lunch|drinks|breakfast)\\s+(?:is\\s+)?(?:the\\s+)?(?:night|day|morning|evening)\\s+(?:before|after))\\b[^,;.]*`, 'gi');
function setOtherMealsAside(text, setAside) {
  const taken = [];
  const rest = text.replace(_ANOTHER_DAYS_MEAL, (m, lead) => { taken.push(m.slice(lead.length).trim()); return lead; });
  if (!taken.length || !resolveCanonicalType(rest.replace(_WEDDING_EVENT, 'wedding'))) return text;
  setAside.push(...taken);
  return rest;
}

// A MONTH WORD IS A WHOLE MONTH TOKEN (audit lane B, 11/22/2026). Every month
// pattern below read `(may|mar|jun|…)[a-z]*`, so "maybe 30-35" was May 30,
// "married 25 years" Mar 25 and "my junior 17 friends" Jun 17. Each now names
// the month or its abbreviation and nothing longer: "jun", "june", "sept".
const MONTH_LABEL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
// Each season's canonical anchor month — a reasonable single month to suggest
// Saturdays from (meteorological seasons, not exact solstice dates).
const SEASON_MONTH = { winter: 0, spring: 3, summer: 6, fall: 9, autumn: 9 };
// Weekday words for a "Thursday to Sunday" span, and their day index.
const _WD_SPAN = '(sunday|saturday|thursday|wednesday|tuesday|monday|friday|sun|sat|thurs|thur|thu|wed|tues|tue|mon|fri)\\.?';
const _dowOf = (w) => DAYS.findIndex((d) => d.startsWith(String(w).toLowerCase().replace(/\.$/, '').slice(0, 3)));
// A month-day said as a weekend: "July 4th weekend", "Dec 5 weekend".
const SAID_DAY_WEEKEND = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+\d{1,2}(?:st|nd|rd|th)?\s+weekend\b/i;
// A trip that is not a friends' trip: business, a field trip, one day out.
const TRIP_WORD = /\b(?:trip|getaway|vacation)\b/i;
const NOT_A_GROUP_TRIP = /\b(?:business|work|field|school|class|day|shopping|grocery|supply)\s+trip\b/i;

// ─── WORDS THAT ARE NEVER A PLACE ───────────────────────────────────────────
// Months, weekdays, and the handful of determiners that sit where a town name
// sits. Lived inside parseSmartEventText until 2026-10-18 and was therefore
// invisible to the one branch that needed it most: the spelled-out-state
// matcher runs ~100 lines ABOVE the old declaration, so referencing it there
// was a temporal-dead-zone throw and it simply had no guard. That is how
// "40 guests in the Maryland/DC area" committed `venueCity: "the"`.
const NOT_A_PLACE = new RegExp(`^(?:${DATE_WORDS}|the|our|my|zoom)$`, 'i');

// "Day Party" strips to "day" in the name fallback below, and "day" is inside
// every named day: "Memorial Day weekend camping trip" was a Day Party (audit
// lane B, 11/22/2026). Those names are blanked for that one test only; "day
// party" still names the playbook.
const _NAMED_DAY = /\b(?:memorial|labou?r|mother['’]?s|father['’]?s|valentine['’]?s|independence|veterans['’]?|presidents?['’]?s?|columbus|indigenous\s+peoples['’]?|mlk|election|new\s+year['’]?s|boxing|st\.?\s+patrick['’]?s|saint\s+patrick['’]?s|patriots['’]?|flag|earth|groundhog|thanksgiving|christmas|easter|juneteenth|game|field|snow|sick|spa|tax|moving|opening|wedding|graduation|turkey)\s+day\b/gi;

// The end of a "<weekday> to <weekday>" span, read off a start that agrees
// with its first weekday (see the date block's note on contradicted starts).
// null when there is no span, the start disagrees, or both sides are one day.
function _weekdaySpanEnd(date, t) {
  const span = t.match(new RegExp(`\\b${_WD_SPAN}\\s*(?:to|through|thru|until|-|–|—)\\s*${_WD_SPAN}\\b`, 'i'));
  if (!span) return null;
  const fromDow = _dowOf(span[1]);
  const toDow = _dowOf(span[2]);
  const start = new Date(date + 'T12:00:00');
  if (fromDow < 0 || toDow < 0 || isNaN(start) || start.getDay() !== fromDow) return null;
  const add = (toDow - fromDow + 7) % 7;
  if (add <= 0) return null;
  const e = new Date(start);
  e.setDate(e.getDate() + add);
  return localISO(e);
}

// ── A BARE WEEKDAY IS THE NEXT ONE (owner ruling, 11/22/2026) ───────────────
// "Resolve to the next one with the date shown so she can fix it as well."
// Only for a sentence with no other date (the caller checks). A weekday alone
// is its next occurrence after today — said on that weekday, next week's.
// "this weekend" is the coming Saturday (today on a Saturday; the following
// Saturday on a Sunday); "next weekend" is a week after that. A Sunday said
// with a weekend is that weekend's Sunday. Returns a local ISO day or null.
function _nextWeekdayDate(t, now) {
  const wk = t.match(/\b(this|next|coming)\s+weekend\b/i);
  const bare = t.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  const d = new Date(now); d.setHours(12, 0, 0, 0);
  if (wk) {
    let add = (6 - d.getDay() + 7) % 7;
    if (wk[1].toLowerCase() === 'next') add += 7;
    if (bare && bare[1].toLowerCase() === 'sunday') add += 1;
    d.setDate(d.getDate() + add);
    return localISO(d);
  }
  // A span's first day may be abbreviated ("Fri to Sun"); a lone "sat", "sun"
  // or "wed" is too often an ordinary word to count.
  const span = t.match(new RegExp(`\\b${_WD_SPAN}\\s*(?:to|through|thru|until|-|–|—)\\s*${_WD_SPAN}\\b`, 'i'));
  const dow = span ? _dowOf(span[1]) : (bare ? DAYS.indexOf(bare[1].toLowerCase()) : -1);
  if (dow < 0) return null;
  const add = (dow - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + add);
  return localISO(d);
}

// WHEN IT ENDS IS NOT WHEN IT STARTS (GAPS4 #1, 12/30/2026): "ends at 9pm" with no
// other time was saved as a 9:00 PM start and went out on the invite. The words for
// an end leave before the start is read. "3 to 7pm" is read as a range, below.
const END_TIME = /\b(?:until|till?|(?:end|finish)(?:s|es|ing)?|(?:over|done|out|wrap(?:s|ped|ping)?(?:\s+up)?)(?=\s+(?:by|at|around|about)\b))(?:\s+(?:by|at|around|about))?\s+(?:noon|midday|midnight|\d{1,2}(?::\d{2})?(?:\s*[ap]\.?m\b\.?)?)(?![\d/:])/gi;
const RANGE_TIME = /\b(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?m?\.?\s*(?:-|–|—|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\b/i;
// ONLY THE PARTY'S OWN TIMES (batch 4 review, 1/1/2027): "photo booth until 6" and "DJ from 5 to 7pm" say when someone else
// ends. A time is the party's when nothing but the occasion, a day, a place or filler leads up to it in its clause.
const OCCASION = /\b(?:party|birthday|bday|dinner|lunch|brunch|breakfast|supper|bbq|barbecue|cookout|wedding|reception|shower|celebration|gathering|get[- ]together|reunion|graduation|anniversary|retirement|potluck|picnic|ceremony|funeral|memorial|repast|feast|fry|boil|bash|mixer|social|meeting|retreat|conference|fundraiser|gala|kickback|send[- ]?off|hangout|festival|cocktails|drinks|open house|game night|sleepover|housewarming|thanksgiving|christmas|halloween|friendsgiving|baptism|christening|mitzvah|quincea\w+|sweet (?:16|sixteen))\b/gi;
const NOT_WORDS = [
  /\b\d{1,2}(?::\d{2})?\s*[ap]\.?m\b\.?|\b\d{1,2}:\d{2}\b|\b(?:noon|midday|midnight)\b/gi,
  /\$\s?[\d,]+|\b\d+\s+(?:people|guests|adults|kids|of us)\b/gi,
  /\b(?:at|in)\s+(?:(?:my|our|the)\s+)?(?:[\w'’]+\s+){0,2}?(?:house|place|park|home|hall|club|yard|backyard|restaurant|center|centre)\b/gi,
  /\b(?:at|in)\s+[A-Z][\w'’]*(?:\s+[A-Z][\w'’]*)*/g,
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b\.?/gi,
  /\b[\w'’]+\s+(?:turns|is turning)\b|\b\d+(?:st|nd|rd|th)?\b|\b(?:for|celebrating)\s+[A-Z][\w'’]*/g,
  new RegExp(`\\b(?:from|at|around|about|by|starts?|starting|begins?|beginning|runs?|running|goes|going|lasts?|lasting|is|are|will|would|should|be|being|we[’']?(?:ll|re)|it[’']?(?:s|ll)|we|it|the|a|an|our|my|this|next|on|of|to|and|then|so|tonight|today|tomorrow|${PARTS_OF_DAY}|probably|all|have|having|hosting|planning|everything|come|coming|join|us|over|done|out|wrap|wrapping|wraps|up|finish(?:es|ing)?|ends?|ending|thinking|like|roughly|sometime|maybe|there|there[’']?s|time|start|doors|open|ideally|hoping|want|wanted|doing|do)\\b`, 'gi'),
];
// SOMEONE ELSE'S RANGE (round 2): a named person or thing that starts its own clause ("DJ from 5 to 7pm"). A place, a guest
// phrase or a "with" phrase after the occasion owns nothing; "bar mitzvah" and "staff party" are the occasion, not an owner.
const OWNER = /^\s*(?:(?:the|a|an|our|my|i|we(?:[’']ve)?|have|has|got|booked|plus|there[’']?s)\s+)*(?:dj|band|music|(?:open\s+)?bar|bartender|(?:photo\s*)?booth|photographer|caterer|catering|(?:food\s+)?truck|rental|bounce|magician|clown|painter|face\s+paint\w*|entertain\w*|vendor|florist|baker|sitter|babysitter|lifeguard|staff|servers?|cleaners?|work\w*|shift)\b/i;
const ownedByAnother = (lead) => {
  const m = OWNER.exec(lead);
  return !!m && lead.slice(m[0].length).trim().split(/\s+/)[0].search(new RegExp(`^(?:${OCCASION.source})`, 'i')) !== 0;
};
// "7pm to midnight" is a range too, and "11am to noon": the word after a time with am or pm, as its clock time.
const clockWords = (s) => s.replace(/(\d\s*[ap]\.?m\.?\s*(?:-|–|—|to|until|till)\s*)(midnight|midday|noon)\b/gi, (_, a, w) => a + (/^mid-?night$/i.test(w) ? '12am' : '12pm'));
const CLOCK = /\b(?:\d{1,2}(?::\d{2})?\s*[ap]\.?m\b|\d{1,2}:\d{2}|noon|midnight)/i;
const leadOf = (s, at) => s.slice(0, at).replace(/\b([ap])\.m\./gi, '$1m').split(/[.;!?,\n&]|\s(?:and|but|then)\s/i).pop();
function tailOf(lead) {
  const last = [...lead.matchAll(OCCASION)].pop();
  return last ? lead.slice(last.index + last[0].length) : lead;
}
const partys = (s, at) => !NOT_WORDS.reduce((x, re) => x.replace(re, ' '), tailOf(leadOf(s, at))).replace(/[^\p{L}]+/gu, '');
// A range is someone else's when another owns it, or when the party's own time is already said elsewhere and nothing ties
// this one to the party. Otherwise it is hers: a time she typed is never dropped or replaced.
function theirRange(s, at, length) {
  if (ownedByAnother(leadOf(s, at))) return true;
  if (partys(s, at)) return false;
  const rest = s.slice(0, at) + ' ' + s.slice(at + length);
  return [...rest.matchAll(new RegExp(CLOCK.source, 'gi'))].some((m) => partys(rest, m.index));
}
const herRanges = (s) => [...s.matchAll(new RegExp(RANGE_TIME.source, 'gi'))].filter((m) => !theirRange(s, m.index, m[0].length));
/** The sentence without anyone else's range. */
const othersRangesOut = (text) => {
  const s = clockWords(text);
  return s.replace(new RegExp(RANGE_TIME.source, 'gi'), (...a) => (theirRange(s, a[a.length - 2], a[0].length) ? ' ' : a[0]));
};
const noStreet = (s) => s.replace(/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?(?:[A-Z][\w'’-]*\s+){1,3}(?:Rd|Road|St|Street|Ave|Avenue|Blvd|Boulevard|Dr|Drive|Ln|Lane|Ct|Court|Way|Pl|Place|Pkwy|Parkway|Ter|Terrace|Cir|Circle|Hwy|Highway|Trl|Trail|Loop|Row|Sq|Square|rd|road|st|street|ave|avenue|blvd|dr|drive|ln|lane|ct|court|way|pl|place)\b\.?/g, ' ');
// "I am hosting" is not the morning (GAPS4 #3).
const startWords = (s) => s.replace(END_TIME, ' ').replace(/\bI\s+am\b/gi, 'I’m');

// ONE PERSON'S FLIGHT IS NOT EVERYONE'S TRIP (GAPS4 #2, 12/30/2026): "at my house, my
// aunt is flying in" told all 40 guests to book flights. One relative or friend, a
// pair, or up to three guests; a family, "everyone" and larger numbers still count.
const _ONE = `(?:(?:(?:my|our|his|her|their|a|an|one|the)\\s+)?(?:(?:best|good|old|older|oldest|younger|youngest|little|big|twin|great)\\s+)*${KIN_SOURCE}(?:\\s+(?!group\\b|circle\\b|family\\b|and\\b)[\\w'’]+)?|s?he)`;
const _FEW = '(?:one|two|three|[123]|a\\s+couple(?:\\s+of)?)\\s+(?:(?:of\\s+)?(?:my|our)\\s+)?(?:guests?|people|person|friends?|cousins?|aunts?|uncles?|sisters?|brothers?|relatives?)';
const _COMES_IN = "(?:\\s+(?:is|are|will|be|who|has|have|to)|['’]s)*\\s+(?:(?:fly|flies|flying|flew|driv(?:e|es|ing)|coming|travell?(?:s|ing)?)\\s+(?:in|out|up|down|over)(?:\\s+from)?|travell?ing)\\b";
const ONE_TRAVELER = new RegExp(`\\b(?:${_ONE}(?:\\s+(?:and|&)\\s+${_ONE})?|${_FEW})${_COMES_IN}`, 'gi');
// A person by name only ("Rosa is flying in"); case matters here.
const NAMED_TRAVELER = new RegExp(`\\b(?!(?:Every\\w*|Family|Group|Half|Most|Some|All|Crowd|People|Team|Staff|Crew|Company|Gang|Guests?|Party)\\b)[A-Z][a-z]+(?:\\s+is|['’]s)${_COMES_IN}`, 'g');
const groupTravelWords = (s) => s.replace(ONE_TRAVELER, ' ').replace(NAMED_TRAVELER, ' ');

// ── A RAIN DATE OR A REPLY DATE IS NOT THE PARTY (GAPS-workflow #2) ─────────
// The first date in the sentence won. These phrases are taken out before anything is read, and listed as not used.
const _A_DAY = '(?:(?:(?:sun|mon|tues?|wednes|thurs?|fri|satur)(?:day)?|sat)\\b\\.?,?\\s*)?'
  + '(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*20\\d\\d)?'
  + '|\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|the\\s+\\d{1,2}(?:st|nd|rd|th))';
const _WEEKDAY = '(?:sun|mon|tues|wednes|thurs|fri|satur)day';
const _NOT_THE_PARTY = '(?:rain\\s*date|(?:deadline\\s+to\\s+)?(?:rsvps?|repl(?:y|ies)|respon(?:d|ses?)|let\\s+(?:me|us)\\s+know|(?:your\\s+)?answers?(?=(?:\\s+(?:is|are|needed|due))*\\s+by)|(?:text|call|email)\\s+(?:me|us)(?=(?:\\s+back)?\\s+by))'
  + '(?:\\s+(?:back|are|is|needed|due|deadline|by|before|no\\s+later\\s+than|midnight|noon|to\\s+(?:(?:the|our|my)\\s+)?[\\w\'’.-]+(?:\\s+(?!(?:by|before|no|on)\\b)[\\w\'’.-]+){0,2}(?=\\s+(?:(?:by|before|no)\\b|' + _A_DAY + '|' + _WEEKDAY + '))|\\d{1,2}(?::\\d\\d)?\\s*(?:am|pm)))*)';
const _OTHER_DATE = [
  new RegExp(`\\b${_NOT_THE_PARTY}\\s*(?::|=|is\\b|of\\b)?\\s*(?:${_A_DAY}|${_WEEKDAY})`, 'gi'),
  new RegExp(`\\b${_A_DAY}\\s+(?:(?:is|as)\\s+)?(?:the\\s+)?rain\\s*date\\b`, 'gi'),
];
// "The night before my son's wedding June 12": that day is the wedding's, never hers.
const _DAY_OF_THE_WEDDING = new RegExp(`(\\b(?:night|day|evening|morning)\\s+(?:before|after)\\s+(?:(?:the|our|my|his|her|their)\\s+)?(?:[\\w]+['’]s\\s+)?)(wedding(?:\\s+is)?(?:\\s+on)?\\s*,?\\s*(?:${_A_DAY}|${_WEEKDAY}))`, 'gi');
// "RSVP to the graduation June 12" says when the graduation is; "… by June 1" says when to answer. The app's own
// occasion words decide what an occasion is.
function namesTheParty(phrase) {
  const to = /\bto\s+(.+)$/i.exec(phrase);
  if (!to || /\b(?:by|before|no\s+later)\b/i.test(phrase)) return false;
  const words = to[1].split(/\s+/);
  return words.some((w, i) => !!resolveCanonicalType(w) || !!resolveCanonicalType(words.slice(i, i + 2).join(' '))
    || new RegExp(`^(?:${GENERIC_GATHERING_WORDS.source})$`, 'i').test(w));
}
function setOtherDatesAside(text, setAside) {
  const rest = text.replace(_DAY_OF_THE_WEDDING, (m, lead, day) => { setAside.push(day.trim()); return `${lead}wedding`; });
  return _OTHER_DATE.reduce((s, re) => s.replace(re, (m) => { if (namesTheParty(m)) return m; setAside.push(m.trim()); return ' '; }), rest);
}

// ── A WEDDING IS NOT ITS SIDE EVENT (GAPS-workflow #3) ──────────────────────
// "Wedding …, rehearsal dinner June 11" planned a Dinner Party. When she names the wedding itself, the events
// around it are set aside. "Rehearsal dinner for Sam's wedding" names the dinner, and stays one.
const _LEADS_AWAY = /\b(?:for|before|after|at|to|of|from)\s+(?:(?:the|our|my|his|her|their|a|an)\s+)?(?:[\w]+['’]s\s+)?$/i;
const _WEDDING_EVENT = /\bwedding\b(?!['’]s|\s+(?:rehearsal|shower|brunch|anniversary|after[- ]?party|welcome)\b)/gi;
const _SIDE_EVENT = new RegExp('(?:\\b(?:and|with|plus)\\s+|[,;&+]\\s*)?(?:(?:a|an|the)\\s+)?'
  + '\\b(?:rehearsal\\s+dinner|welcome\\s+(?:dinner|party|drinks)|(?:(?:farewell|send-?off|day-after|sunday)\\s+)?brunch|after[- ]?party)\\b'
  + '(?!\\s+(?:wedding|reception|menu)\\b)(?:(?!\\bwedding\\b|\\band\\b)[^,;.])*', 'gi');
// SHE IS PLANNING THE SIDE EVENT when it comes first with its own count, or when hosting or planning is said of it
// and the wedding has no planning word or count of its own (REVIEW-create rounds 1 and 2).
const _THE_WEDDING_IS_IT = /\bwedding\s+(?:is|will\s+be)\s+(?:(?:a|an)\s+)?$/i;
const _HOSTING_A_SIDE = /\b(?:hosting|planning|throwing|organi[sz]ing)\s+(?:(?:the|a|an|our|my)\s+)?(?:rehearsal\s+dinner|welcome\s+(?:dinner|party|drinks)|(?:(?:farewell|send-?off|day-after|sunday)\s+)?brunch|after[- ]?party)\b/i;
const _HOSTING_THE_WEDDING = /\b(?:hosting|planning|throwing|organi[sz]ing)\b[^,;.]*?\bwedding\b/i;
const _A_COUNT = /\bfor\s+\d{1,3}\b(?!\s*(?:am|pm|:|\/))|\b\d{1,3}\s+(?:guests|people|ppl)\b/i;
const _ITS_OWN_DAY = new RegExp(`${_A_DAY}|${_WEEKDAY}|next\\s+day|day\\s+after|night\\s+before|morning\\s+after`, 'i');
const _WEDDING_AND_DAY = new RegExp(`\\bwedding(?:\\s+(?:is|will\\s+be))?(?:\\s+on)?\\s+(?:${_A_DAY}|${_WEEKDAY})`, 'gi');
const theWeddingIsThat = (text) => [...text.matchAll(_SIDE_EVENT)].some((m) => _THE_WEDDING_IS_IT.test(text.slice(0, m.index)));
const _bare = (m) => m.replace(/^(?:\s*(?:and|with|plus)\b|[\s,;&+])+/i, '').trim();
const _SIDE_NOUN = /rehearsal\s+dinner|welcome\s+(?:dinner|party|drinks)|brunch|after[- ]?party/i;
const sideNoun = (m) => _SIDE_NOUN.exec(m[0])[0].toLowerCase().replace(/\s+/g, ' ').replace(/after ?party/, 'after-party');
const ledAway = (text, at) => _LEADS_AWAY.test(text.slice(0, at));
// The wedding she names as an event, and the events around it.
function eventsNamed(text) {
  const wedding = [...text.matchAll(_WEDDING_EVENT)].find((m) => !ledAway(text, m.index));
  const sides = [...text.matchAll(_SIDE_EVENT)].filter((m) => !_THE_WEDDING_IS_IT.test(text.slice(0, m.index)));
  return { wedding, sides };
}
// One phrase with the wedding and no day of its own ("wedding and after party for 80").
const isItsPart = (text, m) => /^\s*(?:and\b|with\b|plus\b|&|\+)/i.test(m[0]) && /\bwedding\s*$/i.test(text.slice(0, m.index)) && !_ITS_OWN_DAY.test(m[0]);
const _WHOSE_IT_IS = /(?:\b(?:the|our|my|his|her|their|a)\s+)?(?:[\w]+['’]s\s+)?$/i;
// An event she ruled out is not a second event ("no rehearsal dinner", "brunch instead of dinner").
const isRuledOut = (text, m) => /\b(?:no|without|skip(?:ping)?|not\s+(?:having|doing))\s+(?:(?:a|an|the)\s+)?$/i.test(text.slice(0, m.index + m[0].search(_SIDE_NOUN)))
  || /^[^,;.]*\binstead\b/i.test(text.slice(m.index + m[0].search(_SIDE_NOUN)));

// TWO EVENTS, AND HER WORDS DO NOT SAY WHICH (owner, 12/30/2026: ask when unsure instead of guessing). Null when
// they do: hosting or planning said of one only, or an after party that is part of the wedding.
export function twoEventsIn(raw) {
  const text = setOtherDatesAside(String(raw || ''), []);
  const { wedding, sides } = eventsNamed(text);
  const others = sides.filter((m) => !(sideNoun(m) === 'after-party' && isItsPart(text, m)) && !isRuledOut(text, m));
  if (!wedding || !others.length || _HOSTING_A_SIDE.test(text) !== _HOSTING_THE_WEDDING.test(text)) return null;
  const events = ['wedding', ...new Set(others.map(sideNoun))];
  // Asked only where the answer changes the kind of plan ("bridal shower brunch" is a shower either way).
  return new Set(events.map((plan) => parseSmartEventText(raw, { plan }).type)).size > 1 ? events : null;
}

// `plan` is her answer to that question: 'wedding', or the other event's name. Without it the best reading stands.
function setSideEventsAside(text, setAside, plan) {
  const { wedding, sides } = eventsNamed(text);
  if (!sides.length) return text;
  // For the wedding this is needed only when a side event comes before it and would leave its details behind.
  const chosen = plan && wedding && (sides.some((m) => sideNoun(m) === plan) || (plan === 'wedding' && sides[0].index < wedding.index)) ? plan : null;
  if (chosen) {
    // Each event's stretch runs from its name to the next event she names. The wedding's always does, to the end
    // when it is last, so its day, hall, count and money never become the other event's.
    const all = [{ noun: 'wedding', from: _WHOSE_IT_IS.exec(text.slice(0, wedding.index)).index, to: text.length }]
      .concat(sides.map((m) => ({ noun: sideNoun(m), from: m.index, to: m.index + m[0].length })))
      .sort((x, y) => x.from - y.from);
    const gone = all.map((e, i) => {
      const next = all[i + 1];
      // Choosing the wedding leaves what follows a later side event where it was.
      const stretches = next && (chosen !== 'wedding' || next.noun === 'wedding' || e.noun === 'wedding');
      return { ...e, to: stretches ? next.from : e.to };
    }).filter((e) => e.noun !== chosen);
    return gone.reverse().reduce((out, e) => {
      setAside.unshift(_bare(out.slice(e.from, e.to)).replace(/[\s,;.]+$/, ''));
      return `${out.slice(0, e.from)} ${out.slice(e.to)}`;
    }, text)
      // "Brunch June 13 with 30", said beside the wedding's own count, is the brunch's count.
      .replace(/\bwith\s+(\d{1,3})(?=\s*(?:$|[.;!]))/i, 'for $1');
  }
  const first = sides[0];
  // The wedding's own words run from "wedding" to the next event she names.
  const itsWords = wedding && text.slice(wedding.index, (sides.find((m) => m.index > wedding.index) || { index: text.length }).index);
  const hers = !(plan === 'wedding' && wedding) && (!wedding
    || (first.index < wedding.index && _A_COUNT.test(text.slice(first.index, wedding.index)))
    || (_HOSTING_A_SIDE.test(text) && !_HOSTING_THE_WEDDING.test(text) && !_A_COUNT.test(itsWords)));
  // Her event keeps its own day; the wedding's is set aside. A day that only places hers ("for Sam's wedding Saturday") stays.
  if (hers) return text.replace(_WEDDING_AND_DAY, (m, at) => { if (ledAway(text, at)) return m; setAside.push(m.trim()); return ' '; });
  let rest = text;
  const shared = [];
  for (const m of [...sides].reverse()) {
    rest = rest.slice(0, m.index) + ' ' + rest.slice(m.index + m[0].length);
    setAside.unshift(_bare(m[0]));
    const n = _A_COUNT.exec(m[0]);
    if (n && isItsPart(text, m)) shared.unshift(n[0]);
  }
  return _A_COUNT.test(rest) || !shared.length ? rest : `${rest} ${shared[0]}`;
}

// AN AGE SHE SAID, never a date or a street ("June 12th", "5th Avenue"): "turns 5", "50th party", "Dad's 50th".
const _TURNS = /\bturn(?:s|ing)\s+\d{1,3}\b|(?:\b(?:his|her|their|my)|['’]s)\s+\d{1,3}(?:st|nd|rd|th)\b(?!\s+(?:of|avenue|ave|street|st|floor|holy|communion|anniversary|reunion|grade)\b)/i;
const _NTH_PARTY = /\b\d{1,3}(?:st|nd|rd|th)\s+(?:birthday|bday|party|bash|celebration|fiesta|shindig|soiree)\b/gi;
const _BEFORE_A_DATE = new RegExp(`(?:\\b(?:${MONTH_WORDS})\\.?|\\bthe)\\s+$`, 'i');
const ageSaid = (s) => _TURNS.test(s) || [...s.matchAll(_NTH_PARTY)].some((m) => !_BEFORE_A_DATE.test(s.slice(0, m.index)));


// TWO PLACES IN ONE DAY (12/30/2026): the reception's, named after the ceremony's.
const _PLACE_WORD = `(?!(?:${MONTH_WORDS}|${DAY_WORDS})\\b)[A-Z][\\w'’&.-]*`;
const _TRAILING_DATE = new RegExp(`(?:\\s+(?:${MONTH_WORDS}|${DAY_WORDS})\\.?)+$`, 'i');
const _SECOND_PLACE = new RegExp(`(?:\\b(?:then|followed\\s+by|and)|,)\\s+(?:the\\s+|a\\s+)?([Rr]eception|[Dd]inner|[Pp]arty)\\s+(?:at|in)\\s+((?:the\\s+)?${_PLACE_WORD}(?:\\s+${_PLACE_WORD}){0,4})`);
function _secondPlace(t) {
  const m = _SECOND_PLACE.exec(t);
  return m && /\bceremony\b/i.test(t.slice(0, m.index)) ? { label: m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase(), name: m[2].replace(_TRAILING_DATE, '').replace(/[.,]+$/, '') } : null;
}

// ── A PARTY AT A HOTEL IS NOT A STAY (GAPS-workflow #5) ─────────────────────
// "At a hotel in Atlanta" and "shuttle from the hotel" marked guests as staying overnight. A hotel that is the
// venue is taken out before the stay words are read; "staying at the hotel" and a room block still count.
// A weekend there, or her people being there, is a stay; up to two words ("a nice", "the Hilton") may sit before "hotel".
const _HOTEL_VENUE = /(\bstay\w*\s+|\bsleep\w*\s+|\brooms?\s+|\bblock\s+|\bday\s+weekend\s+|(?:\b(?!(?:this|next|day)\b)[\w'’-]+\s+|^|[,.;]\s*)weekend\s+(?:in\s+(?:[\w.'’-]+\s+){1,3})?|\b(?:family|guests|everyone|everybody)\s+(?:will\s+(?:all\s+)?be|are|is)\s+)?(?:\b(?:at|in)\s+(?:a|an|the|our)\s+(?:[\w'’-]+\s+){0,2}?hotel\b(?!\s+(?:block|room))|\b(?:by\s+(?:the\s+)?)?hotel\s+(?:ballroom|restaurant|banquet(?:\s+(?:room|hall))?|rooftop|bar|lounge|pool|courtyard|terrace)\b|\bshuttles?\s+(?:to|from)\s+(?:and\s+from\s+)?(?:the\s+)?hotel\b)/gi;
// "On the weekend" is when; "for the weekend" is a stay.
const withoutVenueHotel = (s) => s.replace(_HOTEL_VENUE, (m, stays, at, all) => (stays && !(/^the\s+weekend/i.test(stays) && /\bon\s+$/i.test(all.slice(0, at)))
  // A holiday weekend is a date, unless friends are going away for it.
  && !(/^day\s+weekend/i.test(stays) && !/\b(?:friends|girls|guys)\b/i.test(all)) ? m : ' '));

// Events around a wedding that are their own gathering, never the birthday a bare "party" would make them; each
// with the words the Create page and the plan's name use.
export const OWN_GATHERINGS = {
  'after-party': { shown: 'After-party', name: 'After-Party' },
  'welcome party': { shown: 'Welcome party', name: 'Welcome Party' },
  'welcome drinks': { shown: 'Welcome drinks', name: 'Welcome Drinks' },
};
// Her sentence without what belongs to the event she is not planning: what the plan is named from.
export function sentenceAsRead(text, opts = {}) {
  return setSideEventsAside(setOtherDatesAside(String(text || ''), []), [], opts.plan);
}

export function parseSmartEventText(text, opts = {}) {
  // Read and deliberately not used; unusedClauses lists each one.
  const setAside = [];
  const t = setOtherMealsAside(setSideEventsAside(setOtherDatesAside(String(text || ''), setAside), setAside, opts.plan), setAside);
  const now = opts.now instanceof Date && !isNaN(opts.now) ? opts.now : new Date();
  // "May 24, rain date May 31": the second day is kept as the rain date, never read as the party's.
  const rainAt = setAside.findIndex((p) => /rain\s*date/i.test(p));
  const rainSaid = rainAt < 0 ? null : parseSmartEventText('party ' + setAside[rainAt].replace(/\b(?:is|as|the)?\s*rain\s*date\b\s*(?::|=|is\b|of\b)?/i, ' '), { now }).date;

  // ── Type ────────────────────────────────────────────────────────────────
  // ONE resolver, used for the real parse AND for the "was this a guess?"
  // re-run below. The first version of typeBasis called resolveCanonicalType
  // alone and marked "Pupusa Gathering", "Ethiopian Coffee Ceremony" and
  // "Repast" as guesses — all three are found by the SECOND step, so comparing
  // against only the first said "guess" about types the host had named exactly.
  const _resolveType = (rawText) => {
    // An iPhone types ’ for ' (smart punctuation): "New Year’s Eve" must resolve as "New Year's Eve" (live Safari run 12/16/2026: it was a Birthday).
    const text = String(rawText || '').replace(/[‘’]/g, "'");
    let out = null;
    // "Our wedding is a Sunday brunch" is the wedding, not a brunch.
    try { const c = theWeddingIsThat(text) ? 'Wedding' : resolveCanonicalType(text, opts.memorial); if (c && (HOST_TYPES.includes(c) || (NAMEABLE_TYPES.includes(c) && text.toLowerCase().includes(c.toLowerCase())))) out = c; } catch { out = null; }
    // A mourning gathering with no plan of its own stays unpicked; no other word in the sentence may choose one.
    if (!out && !griefGatheringFor(text, opts.memorial)) {
      // WHOLE WORDS ONLY (clean-host run, 11/5/2026): a bare substring test made
      // "Day Party" → "day" match inside "Sunday", so "Book club … this Sunday"
      // was planned, and named, as a Day Party ("My Day"). A trailing "s" still
      // counts ("showers", "reunions").
      const hit = HOST_TYPES.find(ht => {
        const word = ht.toLowerCase().replace(' party', '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z])${word}s?($|[^a-z])`, 'i').test(text.replace(_NAMED_DAY, ' '));
      });
      if (hit && hit.length > 3) out = hit;
    }
    return out;
  };
  // "<Name>'s Nth" WITH NO OTHER OCCASION IS A MILESTONE BIRTHDAY (gold run,
  // GOLD-04, 11/5/2026). "Mom's 80th in Santa Fe…" resolved no occasion — and
  // the Creation box's own example is that sentence. Only a possessive name
  // directly before the ordinal, never an ordinal followed by a word that makes
  // it something else (anniversary, grade, street, …), and only when nothing
  // else named the occasion: a stated type always wins.
  const _POSS_ORDINAL = /\b[\w]+['’]s\s+(\d{1,3}(?:st|nd|rd|th))\b(?!\s+(?:holy|communion|anniversary|wedding|reunion|retirement|year|years|grade|street|st\b|avenue|ave\b|floor|place|annual|jubilee|birthday))/i;
  const _possMilestone = t.match(_POSS_ORDINAL)
    // "Surprise 50th for my husband Jordan" (50-host run, 11/16/2026): an
    // ordinal FOR one person is that person's birthday. Never with a couple or
    // the word anniversary, which name the other occasion.
    || (!/\banniversar|\bparents\b|\bgrandparents\b|\bcouple\b|\b\w+\s+(?:and|&)\s+\w+['’]s\b/i.test(t)
      ? t.match(/\b(?:surprise\s+)?(\d{1,3}(?:st|nd|rd|th))\s+for\s+(?:my\s+|our\s+)?(?:husband|wife|mom|mother|dad|father|son|daughter|sister|brother|aunt|uncle|grandma|grandpa|best\s+friend|friend|boss|partner|[A-Z][a-z]+)\b/)
      : null);
  // A TYPO STILL NAMES THE OCCASION (run 2, R2-9 / R2-22): "retirment pary",
  // "anniversery dinner", "graduaton party" resolved to nothing, Dinner Party or
  // Birthday. A closed list of the misspellings people actually type, plus
  // "book club" → get-together, applied ONLY to recognizing the occasion; every
  // other field still reads her exact words.
  const tType = t
    .replace(/\bretir(?:e?ment|ment|emnt|mnet)\b/gi, 'retirement')
    .replace(/\bp(?:ary|arty|artty|arrty|atry)\b/gi, 'party')
    .replace(/\banniver(?:sery|sary|sairy|ssary|sry)\b/gi, 'anniversary')
    .replace(/\bgradu(?:aton|ation|tion|ateion|atin)\b/gi, 'graduation')
    .replace(/\bwed(?:ing|dding|ding)\b/gi, 'wedding')
    .replace(/\bb(?:rith|irt|irht|ithr)day\b/gi, 'birthday')
    .replace(/\bgrad(?=\s+(?:party|dinner|cookout|bbq|brunch)\b)/gi, 'graduation')
    .replace(/\bbook\s+club\b/gi, 'get-together');
  // "50th birthday BBQ in my backyard" (50-host run, 11/16/2026) became "My
  // Cookout" and lost the 50th: the FORMAT out-ranked the OCCASION she named.
  // When she says "Nth birthday", a format type (cookout, dinner, brunch…)
  // yields to Birthday; a specific occasion (quinceañera, sweet 16…) does not.
  const _saidNthBirthday = /\b\d{1,3}(?:st|nd|rd|th)\s+birthday\b/i.test(tType);
  // A day with no plan of its own leaves the kind unpicked, unless she also named a kind we plan ("baptism brunch").
  // The kind she named first wins over a later remark ("Birthday…, Sunday dinner after", "…confirmation from the caterer").
  const _partyWords = new RegExp(GENERIC_GATHERING_WORDS.source, 'gi');
  const _afterAKind = (re) => { const m = re.exec(tType); try { return !!(m && m.index && _resolveType(tType.slice(0, m.index).replace(_partyWords, ' '))); } catch { return false; } };
  const _occasions = NO_PLAN_OCCASIONS.filter(([re]) => re.test(tType));
  const _noPlan = _occasions.filter(([re]) => !_afterAKind(re));
  const _laterRemarks = [..._occasions.map(([re]) => re).filter(_afterAKind), ...[/\bsunday\s+(?:family\s+)?dinner\b/i].filter(_afterAKind)];
  const _resolved = _resolveType(_laterRemarks.reduce((s, re) => s.replace(re, ' '), _noPlan.reduce((s, [re]) => s.replace(re, ' '), tType))
    .replace(_noPlan.length ? new RegExp(GENERIC_GATHERING_WORDS.source, 'gi') : /(?!)/, ' '));
  const _isFormatType = (x) => /cookout|bbq|barbecue|dinner|picnic|brunch|pool|happy hour|potluck|get-together|crab|boil|fish fry|game night/i.test(String(x || ''));
  let type = OWN_GATHERINGS[opts.plan] ? 'Get-Together' : (_saidNthBirthday && _isFormatType(_resolved) ? 'Birthday' : _resolved) || (_possMilestone && !_noPlan.length ? 'Birthday' : null);

  // ── WAS THAT TYPE A GUESS? ───────────────────────────────────────────────
  //
  // MEASURED 2026-09-23: delete ONE character from the type word and 35 of 45
  // playbook types resolve to Birthday. "Graduaton party", "Bridl Shower",
  // "Retiement Party" — every one lands on a birthday playbook with a birthday
  // checklist, birthday risks and birthday food, stated with no hedge at all.
  //
  // The cause is a deliberate last-resort rule: any text containing "party" (or
  // celebration / bash / soiree / fiesta / shindig) maps to Birthday. That is a
  // reasonable catch-all for a host who genuinely just says "a party". It is
  // not reasonable as a silent answer to a typo.
  //
  // So the rule stays and the GUESS IS DECLARED. Decided by the same technique
  // unusedClauses uses: strip the generic words and re-resolve. If the type
  // survives, something specific named it; if it evaporates, the catch-all is
  // the only thing holding it up.
  // The SAME list the taxonomy's fallback rule uses — imported, never copied.
  // A private copy drifted within one commit of being written.
  const _GENERIC_PARTY_WORDS = new RegExp(GENERIC_GATHERING_WORDS.source + '|\\bparties\\b', 'gi');
  let typeBasis = null;
  if (OWN_GATHERINGS[opts.plan]) typeBasis = 'named';
  else if (type) {
    let specific = null;
    try { specific = _resolveType(_laterRemarks.reduce((s, re) => s.replace(re, ' '), tType).replace(_GENERIC_PARTY_WORDS, ' ')); } catch { specific = null; }
    typeBasis = specific === type || griefGatheringFor(tType, opts.memorial) ? 'named' : 'generic';
    // Inferred from "<Name>'s Nth" alone: still a guess, but not a "party" one,
    // so it is declared for what it is (the reveal names the milestone word).
    if (typeBasis === 'generic' && !_resolveType(tType) && _possMilestone) typeBasis = 'milestone';
    // "PARTY" NAMES NO KIND (owner, 12/30/2026: ask instead of guessing). An age she said ("turns 5") still does.
    if (typeBasis === 'generic') {
      if (ageSaid(tType) && type === 'Birthday') typeBasis = 'milestone';
      else type = null; // the basis stays 'generic': the Create page quotes her word when it asks
    }
  }
  // The generic word she actually used ("party", "fiesta"), quoted back to her (run 2, R2-8).
  const typeHeard = typeBasis === 'generic' ? (t.match(new RegExp(GENERIC_GATHERING_WORDS.source, 'i')) || [null])[0] : null;

  // ── Guests ──────────────────────────────────────────────────────────────
  let guests = null;
  // The counting noun is whatever word the host reaches for, and the original
  // list held six. "20 cousins flying in" therefore parsed as NO count and the
  // plan silently sized to the reunion typical (~50) — a number the host never
  // said, standing in for one they did. Kinship and group words are how people
  // actually count a room, so they are all here.
  //
  // Deliberately NOT open-ended (\d+ \w+ would read "20 minutes" and "2028 in
  // Asheville" as guest counts). Every noun below is a word for PEOPLE.
  const COUNT_NOUNS = [
    'people', 'guests', 'ppl', 'folks', 'friends', 'pickers', 'attendees', 'heads',
    'headcount', 'head count',
    'adults', 'kids', 'children', 'grandkids', 'teens', 'women', 'men',
    'cousins', 'relatives', 'family members', 'siblings', 'aunts', 'uncles', 'nieces', 'nephews',
    'coworkers', 'colleagues', 'classmates', 'teammates', 'neighbors', 'neighbours',
    'students', 'staff', 'employees', 'players', 'members',
    'guys', 'girls', 'gals', 'ladies', 'dudes', 'bridesmaids', 'groomsmen',
    // "Ten girlfriends" (owner acceptance run, 11/5/2026): `\bfriends\b` and
    // `\bgirls\b` both refuse the compound, so the count fell to the playbook.
    'girlfriends', 'boyfriends', 'besties', 'buddies', 'pals', 'friends and family',
  ].join('|');
  // ── "for 4 nights" IS NOT FOUR GUESTS (2026-09-28) ──────────────────────
  // This alternative is a bare `for N`, and it runs FIRST, so it swallowed
  // every duration a host wrote: "for 4 nights" set guests to 4 and then won
  // over the real headcount further along the sentence, because `.match`
  // takes the first ALTERNATIVE that fires, not the best one.
  //
  // Measured across ten phrasings, nine were wrong in BOTH orders —
  // "with 12 of us for 4 nights", "for 4 nights with 12 guests",
  // "12 people for 4 nights" all produced 4. Only "for 12 guests for 4
  // nights" survived, and only because `for 12` happens to appear first.
  // Guest count sizes the food, the budget, the capacity and the lodging, so
  // this quietly mis-sized every plan that mentioned nights.
  //
  // The exclusion is durations and clock times, never the count nouns: "for
  // 12 guests" still matches here, and anything this now declines falls
  // through to the COUNT_NOUNS and "N of us" patterns below, which is where
  // a headcount belongs.
  const gm = t.match(/(?:for|about|around|~)\s*(\d{1,3})\b(?!,\d)(?!\s*(?:nights?|nites?|days?|weeks?|wks?|months?|mos?|years?|yrs?|hours?|hrs?|minutes?|mins?|am|pm))/i)
    // A BIG COUNT IS STILL HER COUNT (run 2, R2-5): "for 10000 people" matched
    // nothing (three digits max) and the plan sized itself to the 35 typical
    // without a word. Four- and five-digit counts and "1,000" are read only
    // when a people-noun follows, so a year ("for 2027") never becomes guests.
    || t.match(new RegExp(`\\b(\\d{1,3}(?:,\\d{3})?|\\d{4,5})\\s*(?:${COUNT_NOUNS})\\b`, 'i'))
    // "12 of us", "20 of them" — the count with no noun at all.
    || t.match(/\b(\d{1,3})\s+of\s+(?:us|them)\b/i)
    // HOW PEOPLE ACTUALLY HEDGE A NUMBER (measured 2026-09-23 against a corpus
    // of real phrasings). "20ish" and "20 or so" are a count with an
    // approximation marker glued on, and both returned NOTHING — the host said
    // a number out loud and the plan sized itself to the playbook typical
    // instead. The marker does not change the number; it is already an
    // estimate, and the app already shows a likely-attendance band around it.
    || t.match(/\b(\d{1,3})\s*(?:ish|-ish)\b/i)
    || t.match(/\b(\d{1,3})\s+or\s+so\b/i);
  if (gm) guests = parseInt(String(gm[1]).replace(/,/g, ''), 10);

  // ── A COUPLE IS TWO PEOPLE (2026-09-25) ───────────────────────────
  //
  // Host-reported, with the string that failed: "50th birthday nov 2027 8
  // couples 5 nights Disneyland ...". It parsed guests as NULL, so a sixteen-
  // person trip sized itself to the Birthday playbook's typical — a number the
  // host never said, standing in for one they did. That is the exact defect the
  // COUNT_NOUNS list above was widened to fix; "couples" is the same failure in
  // a different word.
  //
  // It is NOT in COUNT_NOUNS because those are one-for-one: 20 cousins is 20
  // people. A pair noun is a MULTIPLIER, and folding it into that list would
  // have counted eight.
  //
  // Only consulted when no one-for-one count matched, so "16 guests, 8 couples"
  // reads sixteen and never thirty-two.
  // ── AND THE PAIRING ITSELF IS A FACT, NOT JUST A MULTIPLIER (2026-10-03) ──
  // This used to compute `guests` and throw the pair count away. Downstream,
  // lodgingIntel.bedroomsNeeded had to ASSUME double occupancy to answer "how
  // many bedrooms" — landing on the right number for "8 couples" by guessing
  // exactly what the host had already said out loud, and saying so on screen
  // ("this assumes they pair up"). Keeping the count turns that assumption
  // back into the host's own statement.
  //
  // Matched unconditionally, where `guests` is still only derived from it when
  // nothing one-for-one was found. That ordering is deliberate and unchanged:
  // "16 guests, 8 couples" must read sixteen and never thirty-two — and it is
  // also the case this branch could not see before, because it never ran once
  // `guests` was set.
  const PAIR_NOUNS = 'couples|pairs|duos';
  const pm = t.match(new RegExp(`\\b(\\d{1,3})\\s*(?:${PAIR_NOUNS})\\b`, 'i'));
  const guestPairs = pm ? parseInt(pm[1], 10) : null;
  if (guests === null && guestPairs) guests = guestPairs * 2;

  // ── DOZENS ────────────────────────────────────────────────────────────────
  // "a dozen", "half a dozen", "a couple dozen" are counts, not slang for
  // "some" — a host who writes them has a number in mind and it is exact.
  // Only consulted when no digit form matched, so "20 people, a dozen chairs"
  // can never be read as twelve guests.
  if (guests === null) {
    // "half a dozen" — the quantifier can sit TWO words out, and an earlier
    // version matched the trailing "a dozen" and returned 12 for six people.
    const dz = t.match(/\b(?:(half|a|one|two|three|couple|few)\s+(?:of\s+)?(?:a\s+)?)?dozen\b/i);
    if (dz) {
      const word = (dz[1] || 'a').toLowerCase();
      const mult = { half: 0.5, a: 1, one: 1, two: 2, couple: 2, few: 3, three: 3 }[word];
      if (mult) guests = Math.round(12 * mult);
    }
  }

  // ── A COUNT WRITTEN IN WORDS IS A COUNT (owner acceptance run, 11/5/2026) ─
  // "Ten girlfriends are coming" planned for 8, the playbook typical, because
  // every pattern above reads digits only — and nothing told the host her
  // number was set aside. Same nouns and the same "N of us" shape as the digit
  // forms, so "one longer headliner" or "two nights" can never become a count;
  // and only when no digit form matched, so digits always win.
  const NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 };
  const W = Object.keys(NUM_WORDS).join('|');
  // A count as written, digits or words, in two groups for _countOf.
  const _SAID_N = `\\b(\\d{1,3}(?:,\\d{3})?|\\d{4,5}|(?:${W})(?:[\\s-]+(?:one|two|three|four|five|six|seven|eight|nine))?)`;
  const _countOf = (s) => (/^\d/.test(s) ? parseInt(s.replace(/,/g, ''), 10)
    : s.toLowerCase().split(/[\s-]+/).reduce((n, w) => n + NUM_WORDS[w], 0));
  let wm = null;
  if (guests === null) {
    wm = t.match(new RegExp(`\\b(${W})(?:[\\s-]+(one|two|three|four|five|six|seven|eight|nine))?\\s+(?:(?:${COUNT_NOUNS})\\b|of\\s+(?:us|them)\\b)`, 'i'));
    if (wm) guests = NUM_WORDS[wm[1].toLowerCase()] + (wm[2] ? NUM_WORDS[wm[2].toLowerCase()] : 0);
  }

  // "DINNER FOR TWO" IS TWO (GAPS4 #8). Only where nothing follows that "two" could be counting.
  if (guests === null && /\bfor\s+two\b(?=\s*(?:$|[,.;!]|of\s+us\b|people\b|(?:on|at|in|this|next|tonight|tomorrow)\b|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d))/i.test(t) && !/\btwins\b/i.test(t)) guests = 2;

  // ── THE WHOLE PARTY, AND PARTS THAT ADD UP (12/28/2026) ──────────────────
  // "my 2 kids, 40 guests" read 2 and "3 kids plus 20 guests" read 3: the first number won.
  const _KID = 'kids|kid|children|child|grandkids|teens';
  const _DET = '(?:(?:my|our|their|the|about|another)\\s+)?(?:little\\s+)?';
  // 1. PARTS THAT DO NOT OVERLAP ADD UP. A run of counts with children in it is one total when she joined
  //    them with "plus", or when everything beside the children is adults ("5 kids and 20 adults" is 25).
  //    "3 kids and 20 guests" is neither: the guests may include the kids, so it is left to rule 2.
  const _item = `(?:\\bfor\\s+${_SAID_N}(?=\\s*(?:plus\\b|\\+))|${_SAID_N}\\s+(?:little\\s+)?(?:${COUNT_NOUNS}|adult|kid|child)\\b)`;
  const _join = `\\s*(?:,\\s*(?:and\\b|plus\\b)?|\\band\\b|&|\\+|\\bplus\\b)\\s*${_DET}`;
  //    "20 adults 5 kids" joins them with nothing at all, and only those two nouns are read that way.
  const tParts = t.replace(/(\b\d{1,3}\s+(?:adults|kids|children))\s+(?=(?!\1)\d{1,3}\s+(?:adults|kids|children)\b)/gi, '$1 and ');
  //    A whole she named beside the parts, set off by a comma ("25 guests, 5 kids plus 20 adults"), is the
  //    party they make up, not one more part.
  const _WHOLE = /^(?:guests|people|ppl|attendees|headcount|head count|heads)$/i;
  let _sum = null;
  let _named = 0;
  for (const run of tParts.matchAll(new RegExp(`${_item}(?:${_join}${_item})+`, 'gi'))) {
    let parts = [...run[0].matchAll(new RegExp(`${_SAID_N}(?:\\s+(?:little\\s+)?(${COUNT_NOUNS}|adult|kid|child)\\b)?`, 'gi'))];
    const isKid = (p) => new RegExp(`^(?:${_KID})$`, 'i').test(p[2] || '');
    const isAdult = (p) => /^(?:adults?|women|men)$/i.test(p[2] || '');
    // Children, or women and men, are parts of one party; anything else may overlap.
    if (!parts.some(isKid) && !parts.every((p) => /^(?:women|men)$/i.test(p[2] || ''))) continue;
    const setOff = (a, b) => /^\s*,(?!\s*(?:plus\b|\+))/i.test(run[0].slice(a.index + a[0].length, b.index));
    for (const end of [0, -1]) {
      const whole = parts.at(end);
      const next = end === 0 ? parts[1] : parts.at(-2);
      // It is also the whole, whatever its noun or joiner, when the other parts add up to it exactly. A part
      // that names children or adults is never read that way.
      const addsUp = !isKid(whole) && !/^adults?$/i.test(whole[2] || '')
        && _countOf(whole[1]) === parts.reduce((n, p) => (p === whole ? n : n + _countOf(p[1])), 0);
      if (parts.length > 2 && (addsUp || (_WHOLE.test(whole[2] || '') && (end === 0 ? setOff(whole, next) : setOff(next, whole))))) {
        _named = Math.max(_named, _countOf(whole[1]));
        parts = parts.filter((p) => p !== whole);
      }
    }
    const plus = /\+|\bplus\b/i.test(run[0]);
    if (plus || parts.every((p) => isKid(p) || isAdult(p))) {
      _sum = parts.reduce((n, p) => n + _countOf(p[1]), 0);
      break;
    }
  }
  // 2. OTHERWISE THE WHOLE PARTY OUTRANKS ITS PARTS. Her largest "N guests" wins over a smaller first
  //    number; "N people" only over a count of children ("dinner for 30, 4 people are vegan" stays 30).
  const _most = (nouns) => Math.max(0, ...[...t.matchAll(new RegExp(`${_SAID_N}\\s*(?:${nouns})\\b(?!\\s+of\\s+hono)`, 'gi'))].map((m) => _countOf(m[1])));
  const _from = gm || wm;
  const _childCount = _from && new RegExp(`^(?:${_KID})\\b`, 'i').test(
    t.slice(_from.index).replace(new RegExp(`^(?:(?:for|about|around|~)\\s*)?(?:${_SAID_N})\\s*`, 'i'), ''));
  const _guestsSaid = _most('guests|attendees|headcount|head count');
  const _whole = _guestsSaid || (_childCount ? _most('people|ppl|heads') : 0);
  // A total of parts never falls below a whole she said herself ("for 30, 5 kids plus 20 adults").
  if (_sum !== null) guests = Math.max(_sum, _guestsSaid, _named, _childCount ? 0 : guests || 0);
  else if (guests !== null && _whole > guests) guests = _whole;

  // ── Budget — "$3,000", "$3k budget", "budget of $5000", "2500 budget" ────
  // Only ever the first real number found; never averaged from a range, never
  // invented when absent.
  let budget = null;
  // Order matters: the EXPLICIT "budget 5000" / "budget of $5k" form is tried BEFORE the loose
  // "5000 budget" form. Otherwise a date year sitting just before the word budget — "March 20
  // 2027, budget 5000" — is swallowed by /([\d,]+)\s*budget/ (the comma is inside [\d,]+, the
  // space is \s*), so the year 2027 became the budget instead of the 5000 that follows. Host
  // report 2026-07-16: create-flow parsed "$2,027" for "budget 5000".
  // (\d[\d,]*) — a budget number must START with a digit, never a bare comma; otherwise the
  // budget-first pattern matched "budget," in "5000 budget, 40 people" (comma-only capture →
  // NaN) and short-circuited the number-first pattern.
  //
  // "1.5k" USED TO PARSE AS $1 (found 2026-09-23 auditing how people really
  // write). The capture was (\d[\d,]*) — no decimal point — so it took the "1",
  // then the (k)? could not match because a "." stood in the way, and a host who
  // said fifteen hundred dollars was recorded as having one dollar. A WRONG
  // number, not a missing one, which is the worse failure.
  //
  // Money words added with it: "grand" is unambiguous in this position, and so
  // is "k". A bare "g" is NOT added — "5G" is a phone network as often as it is
  // five thousand dollars, and a wrong budget is what this whole comment is
  // about. The verb forms ("spend about 2k", "under 3 grand", "up to $4000")
  // REQUIRE a money marker — a currency sign, k, or grand — so that "about 45
  // people" can never be read as a budget of 45.
  const _NUM = '(\\d[\\d,]*(?:\\.\\d+)?)';
  const _MULT = '(k|grand)?';
  // _NUM that does not end in a comma, without a lookbehind (Safari below 16.4).
  const _NUM_END = '(\\d[\\d,]*\\.\\d+|\\d(?:[\\d,]*\\d)?)';
  // A NUMBER TIED TO "BUDGET" IS THE BUDGET (12/28/2026): "deposit $500, budget $3000" read $500, the first
  // dollar sign. Tied forms first; a bare number after "budget" must not be counting people or time, and a
  // bare year before "budget" is a date.
  const _BUDGET_SAID = 'budget(?:\\s*(?::|=|\\b(?:of|is|would|will|should|be|around|about|roughly|under|up\\s+to|max(?:imum)?|at|for\\s+(?:this|it))\\b))*';
  // ── A PRICE IS NOT THE BUDGET (GAPS-workflow #1, owner 12/29/2026) ─────
  // "$500 deposit", "venue is $6,000" and "$75 a household" were saved as the whole budget. A dollar figure with
  // no "budget" beside it is one price when she says what it buys; a guest's share is asked about, never guessed.
  const _ITEM = 'deposit|venue|hall|room|rental|tent|dj|band|caterer|catering|cake|photographer|florist|flowers|gift|ticket|fee|retainer';
  const _ONE_PRICE_BEFORE = new RegExp(`(?:\\b(?:${_ITEM})s?(?:\\s*(?:(?:is|are|was|will\\s+be|costs?|runs?|of|at|for)\\b|:|=)|\\s+(?:rental|fee|deposit|cost|price))|\\b(?:put|paid)\\s+down)\\s*$`, 'i');
  const _ONE_PRICE_AFTER = new RegExp(`^\\s*(?:(?:non-?refundable\\s+)?(?:deposit|down\\b|gift|tickets?|fee|retainer)`
    + `|(?:per|a|an|each)\\s+(?:household|family|couple|table|plate|hour|night|ticket)`
    + `|from\\s+(?:each|every)\\s+(?:household|family|couple|table)`
    // "For the venue and food" is a total, not one price.
    + `|for\\s+(?:the\\s+)?(?:${_ITEM})(?!\\s*(?:and\\b|&|\\+|plus\\b)(?!\\s*\\$)))\\b`, 'i');
  const _PER_HEAD = /^\s*(?:(?:a|per)\s+(?:person|head|guest|adult)|each\b|pp\b)/i;
  // ASKED ONLY WHERE THE GUESTS PAY: "my parents are chipping in $5,000" is a gift, not a share.
  const _SHARE_BEFORE = /\b(?:(?:every(?:one|body)|each(?:\s+(?:person|guest|of\s+us))?|guests|people|we\s+all)(?:\s+(?:will|is|are))?\s+(?:pays?|paying|(?:chips?|chipping|puts?|putting|pitch(?:es|ing)?)\s+in|contribut(?:es?|ing)|owes?)|dues(?:\s+(?:are|is|of)|\s*:)?)\s*$/i;
  const _SHARE_AFTER = /^\s*(?:a\s+share|apiece|per\s+share|(?:in\s+)?dues|from\s+(?:every(?:one|body)|each(?:\s+(?:person|guest))?|all\s+guests))\b/i;
  let moneyAsk = null;
  const _loose = [...t.matchAll(new RegExp(`\\$\\s*${_NUM}\\s*${_MULT}\\b`, 'gi'))];
  const _priced = _loose.map((m) => {
    const before = t.slice(0, m.index);
    const after = t.slice(m.index + m[0].length);
    const lead = _ONE_PRICE_BEFORE.exec(before);
    const tail = _ONE_PRICE_AFTER.exec(after);
    if (lead || tail) setAside.push(((lead ? lead[0] : '') + m[0] + (tail ? tail[0] : '')).trim());
    if (lead || tail) return { m, kind: 'price' };
    // "People are paying $5,000 for this" is the whole of it, not each one's.
    if (/\bpeople\b[^,;.$]*$/i.test(before) && /^\s*for\s+(?:this|it)\b/i.test(after)) { setAside.push(m[0]); return { m, kind: 'price' }; }
    if (!_PER_HEAD.test(after) && (_SHARE_BEFORE.test(before) || _SHARE_AFTER.test(after))) return { m, kind: 'share' };
    return { m, kind: 'budget' };
  });
  const bm = t.match(new RegExp(`${_BUDGET_SAID}\\s*\\$\\s*${_NUM}\\s*${_MULT}\\b`, 'i'))
    || t.match(new RegExp(`\\$\\s*${_NUM_END}\\s*${_MULT}\\s*budget\\b`, 'i'))
    || t.match(new RegExp(`${_BUDGET_SAID}\\s*\\b${_NUM}(?![\\d,.])\\s*${_MULT}\\b(?!\\s*(?:${COUNT_NOUNS}|couples|nights?|days?|weeks?|months?)\\b)`, 'i'))
    || t.match(new RegExp(`\\b(?!20\\d\\d\\b)${_NUM_END}\\s*${_MULT}\\s*budget\\b`, 'i'))
    || (_priced.find((x) => x.kind === 'budget') || {}).m
    || t.match(new RegExp(`budget\\s*(?:of|:)?\\s*\\$?\\s*${_NUM}\\s*${_MULT}\\b`, 'i'))
    || t.match(new RegExp(`\\b${_NUM}\\s*${_MULT}\\s*budget\\b`, 'i'))
    || t.match(new RegExp(
      `\\b(?:spend(?:ing)?|under|up\\s+to|max(?:imum)?|around|about|no\\s+more\\s+than)\\s*`
      + `\\$?\\s*${_NUM}\\s*(k|grand)\\b`, 'i'))
    // A bare "3 grand" with no verb at all. "grand" is money and nothing else
    // in this context, so it needs no framing. A bare "5k" deliberately does
    // NOT get the same treatment — "the 5k" is a road race, and this parser has
    // already shipped one wrong budget.
    || t.match(new RegExp(`\\b${_NUM}\\s*(grand)\\b`, 'i'));
  const _dollars = (m) => Math.round(parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1));
  if (bm) {
    const n = _dollars(bm);
    if (Number.isFinite(n) && n > 0) budget = n;
  } else {
    const share = _priced.find((x) => x.kind === 'share');
    if (share) moneyAsk = { amount: _dollars(share.m) };
  }

  // ── Date ────────────────────────────────────────────────────────────────
  let date = null;
  // "PAST" MEANS BEFORE TODAY, NOT BEFORE THIS MINUTE (11/7/2026). A stated day
  // is built at noon, so on the day itself, after noon, "November 7" counted as
  // already gone and moved to next year. Every past-date bump below compares to
  // the start of today.
  const today0 = new Date(now); today0.setHours(0, 0, 0, 0);
  // A MONTH AND DAY THE HOST SAID BEATS A WEEKDAY PHRASE (11/7/2026). On
  // Saturday, November 7, "this Saturday, November 7" read as November 14: the
  // weekday ran first, "this <today>" jumps a week, and the stated date was
  // then thrown away as unused.
  const saidMonthDay = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?\s+of\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b\d{1,2}\/\d{1,2}\b/i.test(t);
  // Relative forms first — "today", "tonight", "in 2 weeks", "tomorrow", "next saturday".
  // "Today"/"tonight" is the most literal date a host can say — same-day plans
  // ("BBQ at my brother's house today at 3pm") were falling through every
  // branch below to "no date yet", which is worse than not asking: the host
  // DID say the date, in the one form the parser didn't recognize.
  const rel = t.match(/\bin\s+(\d+)\s+(day|week|month)s?\b/i);
  if (/\btoday\b|\btonight\b/i.test(t)) {
    const d = new Date(now); d.setHours(12); date = localISO(d);
  } else if (rel) {
    const d = new Date(now); const n = parseInt(rel[1], 10);
    if (rel[2].toLowerCase() === 'day') d.setDate(d.getDate() + n);
    else if (rel[2].toLowerCase() === 'week') d.setDate(d.getDate() + n * 7);
    else d.setMonth(d.getMonth() + n);
    d.setHours(12); date = localISO(d);
  } else if (/\btomorrow\b/i.test(t)) {
    const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(12); date = localISO(d);
  } else {
    const wd = saidMonthDay ? null : t.match(/\b(?:next|this)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
    if (wd) {
      const d = new Date(now); const target = DAYS.indexOf(wd[1].toLowerCase());
      let add = (target - d.getDay() + 7) % 7; if (add === 0) add = 7;
      d.setDate(d.getDate() + add); d.setHours(12); date = localISO(d);
    }
  }
  // ── Date RANGE — "June 12–14", "June 12 to 14", "June 30 to July 2" ─────
  // Tried BEFORE the single "Mon D" matcher, which would otherwise eat the first
  // half and silently DROP the "–14" (the range end vanished — a data-honesty
  // defect, board-confirmed 2026-07-26). endDate is only ever emitted when the
  // host actually said a range; same never-invent rule as everything else here.
  let endDate = null;
  if (!date) {
    // "the" before the end day ("June 12 through the 14th") is ordinary speech and
    // used to break the match, leaving the start parsed and the span dropped.
    // A trailing YEAR is now captured: it was matched by nothing, so "June 12-14,
    // 2028" parsed as the CURRENT year, failed the past check, and was bumped to
    // 2027 — a stated fact silently replaced with a wrong one, which is worse
    // than not hearing it. An explicit year is authoritative and never bumped.
    // A YEAR ON THE START SIDE TOO (host report 2026-09-29). The year was only
    // ever captured after the END day, so "June 14 2027 to June 17 2027" — the
    // most literal way there is to state a span — never reached the connector:
    // the single-date matcher below ate the first half and the confirm screen
    // told the host it had thrown "to June 17 2027" away. Four digits only, on
    // both sides, so "June 12-14, 20 cousins" still cannot read a count as a year.
    const rng = t.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\s*(?:-|–|—|to|through|thru|(and))\s*(?:(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?\s+)?(?:(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b/i);
    if (rng) {
      const m1 = MONTHS.indexOf(rng[1].slice(0, 3).toLowerCase());
      // "and" joins two DAYS ("Sat Nov 21 and Sun Nov 22", round 2, 11/16/2026)
      // only when both name a month and the second is the next day; anything
      // else ("Nov 21 and Nov 28", "Nov 21 and 25 guests") is not a span.
      const viaAnd = !!rng[4];
      const m2 = rng[5] ? MONTHS.indexOf(rng[5].slice(0, 3).toLowerCase()) : m1;
      // Either side's year anchors the START — "June 12-14, 2028" writes the
      // year once at the end and means it for both, and "June 14 2027 to June
      // 17 2027" writes it twice. The END takes its own year when the host gave
      // one ("Dec 30 2027 to Jan 2 2028"), otherwise it inherits the start's.
      const y1 = rng[3] ? parseInt(rng[3], 10) : null;
      const y2 = rng[7] ? parseInt(rng[7], 10) : null;
      const saidYear = y1 || y2;
      const start = new Date(saidYear || now.getFullYear(), m1, parseInt(rng[2], 10), 12);
      if (!saidYear && start < today0) start.setFullYear(start.getFullYear() + 1);
      const end = new Date(y2 || start.getFullYear(), m2, parseInt(rng[6], 10), 12);
      // Year-straddling ranges ("Dec 30 – Jan 2") bump the end year — but ONLY
      // when a second month was explicitly said AND the host did not state the
      // end's own year; a same-month backwards "range" ("June 14-12") is noise
      // and must fail the end>start check, not get rescued into next year.
      if (end < start && rng[5] && m2 !== m1 && !y2) end.setFullYear(end.getFullYear() + 1);
      // A same-month "range" running backwards ("June 14-12") is noise, not a span.
      const andOk = !viaAnd || (rng[5] && Math.round((end - start) / 86400000) === 1);
      // A DAY THAT DOES NOT EXIST ENDS NO RANGE (audit lane B, 11/22/2026):
      // "30-35 people" after a month word read as May 30 – Jun 4, because Date
      // rolls a 35th into the next month. Both days must survive as written.
      const daysReal = start.getDate() === parseInt(rng[2], 10) && end.getDate() === parseInt(rng[6], 10);
      if (!isNaN(start) && !isNaN(end) && end > start && andOk && daysReal) {
        date = localISO(start);
        endDate = localISO(end);
      }
    }
    // Numeric ranges — "11/13-11/16", "11/13/2026 - 11/16/2026" (host live
    // report 2026-07-27: the numeric form parsed its start and silently
    // DROPPED the end — the same data-honesty defect the word-month range
    // fixed). Both sides must be full M/D; a bare "-16" tail stays unheard
    // (ambiguous against times and phone digits).
    if (!date) {
      const nrng = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:-|–|—|to|through|thru)\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/i);
      if (nrng) {
        const y1 = nrng[3] ? (nrng[3].length === 2 ? 2000 + Number(nrng[3]) : Number(nrng[3])) : now.getFullYear();
        const start = new Date(y1, Number(nrng[1]) - 1, Number(nrng[2]), 12);
        if (!nrng[3] && start < today0) start.setFullYear(start.getFullYear() + 1);
        const y2 = nrng[6] ? (nrng[6].length === 2 ? 2000 + Number(nrng[6]) : Number(nrng[6])) : start.getFullYear();
        const end = new Date(y2, Number(nrng[4]) - 1, Number(nrng[5]), 12);
        // Dec→Jan straddle bumps the end year ONLY on an explicit earlier end
        // month with no typed year; "11/16-11/13" stays noise, never rescued.
        if (!nrng[6] && end < start && Number(nrng[4]) < Number(nrng[1])) end.setFullYear(end.getFullYear() + 1);
        if (!isNaN(start) && !isNaN(end) && end > start) {
          date = localISO(start);
          endDate = localISO(end);
        }
      }
    }
  }
  // The trailing year is captured here for the SAME reason it is in the range
  // matcher above: without it "June 12, 2028" resolved to the current year,
  // failed the past check, and was bumped to 2027 — replacing a date the host
  // stated correctly with a wrong one. Four digits only, so "June 12, 20
  // cousins" can never read the headcount as a year.
  // ── "THE 14TH OF JUNE" — DAY BEFORE MONTH ────────────────────────────────
  // Measured 2026-09-23 against how people actually write: this returned NO
  // DATE. It is an ordinary English way to say a date, and it is the dominant
  // way in most of the world. The month-first matcher below cannot see it
  // because the number comes first.
  //
  // Requires the ordinal or the word "of" — a bare "14 June" is admitted, but
  // "20 people June 14" must never read the 20 as a day, so the day half is
  // capped at 31 and an intervening word is not allowed.
  // A DAY THAT DOES NOT EXIST IS NOT ROLLED OVER (run 2, R2-2): JavaScript's
  // Date turns "February 30" into March 2 without a word, and that was saved as
  // the day. Each month-day reading below checks the day survived; one that did
  // not is kept as `impossibleDate` and no date is set — the plan asks.
  let impossibleDate = null;
  const dmOf = date ? null : t.match(
    /\b(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+of\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?(?:,?\s*(\d{4}))?\b/i);
  if (dmOf && Number(dmOf[1]) >= 1 && Number(dmOf[1]) <= 31) {
    const saidY = dmOf[3] ? parseInt(dmOf[3], 10) : null;
    const cand = new Date(saidY || now.getFullYear(),
      MONTHS.indexOf(dmOf[2].slice(0, 3).toLowerCase()), parseInt(dmOf[1], 10), 12);
    if (!saidY && cand < today0) cand.setFullYear(cand.getFullYear() + 1);
    if (cand.getDate() === parseInt(dmOf[1], 10)) date = localISO(cand); else impossibleDate = dmOf[0];
  }

  const dm = date ? null : t.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b/i);
  if (dm) {
    const saidY = dm[3] ? parseInt(dm[3], 10) : null;
    const cand = new Date(saidY || now.getFullYear(), MONTHS.indexOf(dm[1].slice(0, 3).toLowerCase()), parseInt(dm[2], 10), 12);
    if (!saidY && cand < today0) cand.setFullYear(cand.getFullYear() + 1);
    if (cand.getDate() === parseInt(dm[2], 10)) date = localISO(cand); else impossibleDate = dm[0];
  } else if (!date) {
    const sm2 = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (sm2) {
      const y = sm2[3] ? (sm2[3].length === 2 ? 2000 + Number(sm2[3]) : Number(sm2[3])) : now.getFullYear();
      const cand = new Date(y, Number(sm2[1]) - 1, Number(sm2[2]), 12);
      if (!sm2[3] && cand < today0) cand.setFullYear(cand.getFullYear() + 1);
      if (!isNaN(cand) && cand.getMonth() === Number(sm2[1]) - 1 && cand.getDate() === Number(sm2[2])) date = localISO(cand);
      else impossibleDate = sm2[0];
    }
  }
  // "The weekend of June 12" — extremely common for a trip, and it was parsing
  // the start and dropping the span entirely. It means a block of days, so the
  // span is real and the host said it.
  //
  // NEVER MOVES THE STATED DAY. "Weekend of the 12th" where the 12th is a
  // Saturday could be read as Fri-Sun, but shifting the start BACKWARD would
  // invent a day the host did not say. We only extend FORWARD to the Sunday of
  // that same weekend: Fri -> Sun, Sat -> Sun, and a stated Sunday stays a
  // single day. Understating a span is recoverable; inventing a date is not.
  //
  // ONLY when the stated day is itself part of a weekend. Running blindly
  // forward to the next Sunday turned "the weekend of June 12, 2028" — a MONDAY
  // — into a six-day span, which is a fabricated event length. A weekday date
  // with "weekend of" is genuinely ambiguous (the weekend before? after?), so it
  // stays a single day and the host says which. Understating a span is
  // recoverable; inventing five extra days is not.
  if (date && !endDate && /\bweekend\s+of\b/i.test(t)) {
    const s = new Date(date + 'T12:00:00');
    const dow = s.getDay();                       // 0 Sun … 6 Sat
    if (dow === 5 || dow === 6) {                 // Friday or Saturday
      const e = new Date(s);
      e.setDate(e.getDate() + (7 - dow));         // forward to that Sunday
      endDate = localISO(e);
    }
    // Sunday -> already the last day. Mon-Thu -> not a weekend; do not guess.
  }
  // Duration form — "3-day reunion", "2 nights" — only meaningful once a start
  // date resolved, and never from the relative "in N days" form (rel), whose
  // "N days" phrase would otherwise read as a duration.
  if (date && !endDate && !rel) {
    const dur = t.match(/\b(\d{1,2})\s*-?\s*(night|day)s?\b/i);
    if (dur) {
      const n = parseInt(dur[1], 10);
      const nights = dur[2].toLowerCase() === 'night' ? n : n - 1;
      if (nights > 0 && nights <= 30) {
        const e = new Date(date + 'T12:00:00');
        e.setDate(e.getDate() + nights);
        endDate = localISO(e);
      }
    }
  }
  // ── "<WEEKDAY> TO <WEEKDAY>" — THE END DAY, ONCE A START IS KNOWN (2026-09-27)
  //
  // Measured before writing this, with now = Sun 2026-09-27:
  //   "reunion Friday to Sunday"        -> date null,       endDate null
  //   "reunion next Friday to Sunday"   -> date 2026-10-02, endDate NULL  <- the gap
  //   "reunion Friday to Sunday, July 10" -> date 2027-07-10, endDate null
  //
  // The middle row is the defect: the start resolved, the host said where the
  // plan ends, and the end was dropped on the floor — the same silent-range-loss
  // class as the numeric and word-month ranges above.
  //
  // THE BARE-WEEKDAY RULING CHANGED (owner, 11/22/2026: "Resolve to the next
  // one with the date shown so she can fix it as well."). This block still
  // cannot invent a start: it reads an END off a start some matcher earned.
  // A sentence whose ONLY date words are "Friday to Sunday" now gets its start
  // from _nextWeekdayDate after every other date form has had its turn, and
  // the same _weekdaySpanEnd then reads the end (next Friday to that Sunday).
  //
  // A CONTRADICTED START PRODUCES NO SPAN. "Friday to Sunday, July 10" resolves
  // July 10 2027, which is a SATURDAY — the host's two facts disagree, and there
  // is no honest way to pick one: moving the start to Friday overrides a date she
  // typed outright, and keeping Saturday while treating "Friday" as the span's
  // first day mislabels her own word. Both invent a fact. So the span is left
  // unheard and the start she typed stands alone, which is the recoverable
  // failure — she can still say the end date, and nothing wrong was written down.
  //
  // SAME WEEKDAY BOTH SIDES IS NOT A SPAN. "next Friday to Friday" gives an end
  // equal to the start; emitting endDate === date would read downstream
  // (lib/dates spanNights, `overnight`) as a zero-night multi-day event, which is
  // a fabricated shape. "To the following Friday" is a week, and she did not say
  // "following", so it stays unheard rather than guessed at 0 or 7.
  if (date && !endDate) endDate = _weekdaySpanEnd(date, t);
  // Month + year, no day ("June of 2028", "June 2028") — a real signal the
  // host gave, but never precise enough to silently commit as their actual
  // date. We never invent a day for them — same as the type picker offers
  // OPTIONS rather than guessing one occasion, `monthYear` surfaces a few real
  // Saturdays in that month as tappable date OPTIONS; `date` stays null until
  // the host picks or types one.
  let monthYear = null;
  if (!date) {
    const my = t.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])\.?\s+(?:of\s+)?(\d{4})\b/i);
    if (my) {
      const year = parseInt(my[2], 10);
      const month = MONTHS.indexOf(my[1].slice(0, 3).toLowerCase());
      if (!isNaN(year) && month >= 0) monthYear = { year, month, label: MONTH_LABEL[month] + ' ' + year };
    }
  }
  // Bare "next month" / "this month" (no month name given) — same
  // never-invent-a-day principle, reusing the exact same monthYear shape.
  if (!date && !monthYear) {
    if (/\bnext\s+month\b/i.test(t)) {
      const y = now.getFullYear(); const m = now.getMonth() + 1;
      const year = m > 11 ? y + 1 : y; const month = m > 11 ? 0 : m;
      monthYear = { year, month, label: MONTH_LABEL[month] + ' ' + year };
    } else if (/\bthis\s+month\b/i.test(t)) {
      monthYear = { year: now.getFullYear(), month: now.getMonth(), label: MONTH_LABEL[now.getMonth()] + ' ' + now.getFullYear() };
    }
  }
  // ── A NAMED HOLIDAY IS AN EXACT DATE ────────────────────────────────────
  // Found by a systematic field sweep, 2026-09-23: "thanksgiving 2027",
  // "juneteenth 2027", "labor day weekend 2027", "christmas eve 2027", "new
  // years eve 2027" and "mothers day 2027" all returned NO DATE. People plan
  // around holidays constantly, and each of those hosts typed the single most
  // important fact and watched it disappear.
  //
  // These are computed, not guessed — a fixed calendar date or a published rule
  // ("the fourth Thursday in November") — which is why this may set an exact
  // `date` where the season handler below only offers a month. It runs AFTER
  // every explicit form, so a host who wrote both a holiday and a real date
  // keeps the date they wrote.
  if (!date) {
    const hol = resolveHoliday(t, now);
    if (hol) date = hol.date;
  }
  // ── A MONTH WITH NO DAY IS A MONTH TO PICK FROM (audit lane B, 11/22/2026) ─
  // "wedding in Napa next September" and "sometime in February" set nothing and
  // were not reported either, so the board asked "Add the day." with no month
  // picker, while "next month" offered one. A month she named after next,
  // this or "sometime in" is the same monthYear signal: never a day, only options.
  // A bare "in June" stays unread (parseCorpus #22) and is reported instead.
  // "may" the verb is excluded by the lead word and by the verb after it.
  if (!date && !monthYear) {
    const mo = t.match(/\b(next|this|sometime\s+in|early|late|mid-?)\s+(?:early\s+|late\s+|mid-?\s*)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])(?!\.?\s*\d)(?!\s+(?:be|have|not|need|want|come|bring|also|get|go|do|or|like|change|add|include)\b)/i);
    if (mo) {
      const month = MONTHS.indexOf(mo[2].slice(0, 3).toLowerCase());
      const cur = now.getMonth();
      const nextSaid = /^next$/i.test(mo[1]);
      const year = now.getFullYear() + ((nextSaid ? month <= cur : month < cur) ? 1 : 0);
      if (month >= 0) monthYear = { year, month, label: MONTH_LABEL[month] + ' ' + year };
    }
  }
  // Season ("this fall", "next summer") — wider than a month, but still just
  // OPTIONS from the season's anchor month, never a guessed exact date.
  if (!date && !monthYear) {
    // "summer 2027" — a season with the year said outright — resolved to
    // NOTHING, because this only read the relative forms. A host who names the
    // year is being MORE specific than one who says "next summer", and was
    // getting less for it.
    const seasM = t.match(/\b(next|this)\s+(winter|spring|summer|fall|autumn)\b/i)
      || t.match(/\b(winter|spring|summer|fall|autumn)\s+(20\d{2})\b/i)
      || t.match(/\b(20\d{2})\s+(winter|spring|summer|fall|autumn)\b/i);
    if (seasM) {
      const parts = seasM.slice(1).filter(Boolean).map((x) => String(x).toLowerCase());
      const season = parts.find((x) => SEASON_MONTH[x] !== undefined);
      const saidYear = parts.find((x) => /^20\d{2}$/.test(x));
      const rel = parts.find((x) => x === 'next' || x === 'this');
      if (season) {
        const seasonLabel = season === 'autumn' ? 'Fall' : season[0].toUpperCase() + season.slice(1);
        const month = SEASON_MONTH[season];
        const year = saidYear ? Number(saidYear)
          : now.getFullYear() + (rel === 'next' ? 1 : 0);
        monthYear = { year, month, label: seasonLabel + ' ' + year };
      }
    }
  }

  // A bare weekday or "this/next weekend", LAST, so any date she typed, a
  // holiday, or a month she named wins (owner ruling 11/22/2026, above
  // _nextWeekdayDate). Marked so the preview shows the weekday with the date.
  let dateBasis = null;
  if (!date && !monthYear && !impossibleDate) {
    const d = _nextWeekdayDate(t, now);
    if (d) {
      date = d;
      dateBasis = 'resolved-weekday';
      if (!endDate) endDate = _weekdaySpanEnd(date, t);
    }
  }

  // Ranges are not asked about: two answers cannot say what happens to the last day (owner, 12/25/2026).
  const weekdayClash = endDate ? null : _weekdayClash({ text: t, date, now, isOccasion: (w) => !!w && !!_resolveType(w) });

  // ── Honoree + venue ─────────────────────────────────────────────────────
  //
  // ── THE RELATIONSHIP VOCABULARY, WRITTEN ONCE ────────────────────────────
  // It already existed, case-insensitively, on the "for mom" branch below —
  // and only there. The POSSESSIVE branch above it required a capital, so
  // "Mom's 80th" resolved and "mom's 80th" did not, which is how a host types
  // it in a hurry. Same list, both constructions, one definition.
  // It lives in kinWords.mjs, where the mourning reader finds it too.
  //
  // ── AND A POSSESSIVE IS NOT ALWAYS AN HONOREE ───────────────────────────
  // Measured 2026-09-27, on the CAPITALISED path that already shipped:
  //
  //   "birthday at Grandma's house"  ->  honoree "Grandma"   (that is a VENUE)
  //   "party at Mom's place"         ->  honoree "Mom"       (a venue)
  //   "Mother's Day brunch"          ->  honoree "Mother"    (a HOLIDAY)
  //   "Father's Day cookout"         ->  honoree "Father"
  //
  // Four false honorees, and the honoree reaches the event name and the invite
  // — so extending the pattern to lower case without this guard would have
  // quadrupled a bug rather than fixed one. A possessive followed by a place
  // noun names where, and one followed by "Day" names a holiday; neither names
  // who. The guard applies to BOTH cases, so the capitalised path is fixed on
  // the way past rather than left wrong in the name of a small diff.
  // Each initial is a CHARACTER CLASS rather than relying on the /i flag: the
  // capitalised branch below cannot take /i — it would make its own [A-Z]
  // match lower case and the whole distinction collapse. Written this way the
  // one guard serves both branches. (Measured: with a bare lower-case `day`,
  // "Mother's Day brunch" still returned the honoree "Mother".)
  const NOT_WHO = '(?!\\s+(?:[Dd]ay\\b|[Hh]ouse|[Pp]lace|[Hh]ome|[Aa]partment|[Cc]ondo|[Yy]ard|[Bb]ackyard|[Cc]abin|[Ff]arm|[Cc]hurch|[Bb]arn|[Gg]arage|[Kk]itchen|[Bb]asement|[Dd]eck|[Pp]atio|[Pp]ool|[Ll]oft|[Tt]ownhouse|[Dd]orm|[Ll]ounge|[Rr]oom|[Oo]ffice|[Ss]tudio|[Cc]ottage|[Ff]riends\\s*giving|[Bb][Bb][Qq]|[Cc]atering|[Cc]aterer|[Dd][Jj]|[Pp]hotography|[Bb]akery|[Ff]lorist)\\b)';
  // ── A COUPLE IS TWO PEOPLE, AND WE WERE NAMING ONE ────────────────────
  //
  // "Mom and Dad's 50th anniversary" returned the honoree "Dad". Not a
  // miss — a WRONG ANSWER, and the honoree reaches the event name and the
  // invite, so one parent's 50th was announced without the other.
  //
  // Measured 2026-09-27, every couple form did it: "Grandma and Grandpa's
  // 60th" -> Grandpa, "Denise and Robert's 50th" -> Robert, "Mom & Dad's"
  // -> Dad. The branch below takes one or two CONSECUTIVE capitalised
  // words, and "Mom and Dad" is not consecutive — the lower-case "and"
  // breaks the run — so the match simply restarted at the second name. For
  // a 50th anniversary a couple is not an edge case, it is the ordinary one.
  //
  // TWO PATTERNS, NOT ONE, for the reason the NOT_WHO comment above already
  // records: this cannot be one case-insensitive regex, because /i would
  // make [A-Z] match lower case and the name-versus-word distinction this
  // file rests on would collapse. Relations match the closed vocabulary
  // case-insensitively; names match case-sensitively. Exactly as the
  // singular branches below already do it.
  const COUPLE_JOIN = '\\s*(?:and|&)\\s*';
  // A vendor role before a possessive is evidence of a supplier, not an honoree.
  // So is "at" (11/15/2026): "Friendsgiving at Vida's" is dinner at her place,
  // not a party for her — atSomeonesIsAPlace.test.js.
  // A HOLIDAY'S POSSESSIVE IS NOT A PERSON (11/20/2026): "New Year's Eve party
  // December 31 for 20" took "New Year" as the honoree, so the plan was named
  // "New Year's New Year's Eve" and the chips read "For New Year". NOT_WHO
  // already guards "X's Day"; these are the holidays whose own name carries the
  // possessive whatever word follows it.
  const HOLIDAY_POSSESSOR = /^(?:new\s+year|valentine|saint\s+patrick|st\.?\s+patrick|april\s+fool)$/i;
  const matchPerson = (pattern) => [...t.matchAll(new RegExp(pattern.source, pattern.flags + 'g'))]
    .find((m) => !HOLIDAY_POSSESSOR.test(String(m[1] || '').trim())
      && !/\b(?:caterer|vendor|photographer|DJ)\s*$/i.test(t.slice(0, m.index))
      && !/\bat\s+(?:my\s+|our\s+)?$/i.test(t.slice(0, m.index))
      // "at Dave & Buster's" is one place name, so its second half is nobody.
      && !/\bat\s+[A-Z][\w'’.-]*\s+(?:&|and)\s+$/.test(t.slice(0, m.index))
      && !/\bat\s+(?:[A-Z][\w'’.-]*\s+){1,3}&\s+(?:[A-Z][\w'’.-]*\s+){0,2}$/.test(t.slice(0, m.index))
      && !/\bat\s+(?:(?:Aunt|Auntie|Uncle|Grandma|Grandpa|Nana|Papa)\s+)?[A-Z][\w'’.-]*\s+(?:&|and)\s+(?:(?:Aunt|Auntie|Uncle|Grandma|Grandpa|Nana|Papa)\s+)?$/.test(t.slice(0, m.index))
      // "St. Mark's" is a church, never whose party it is.
      && !/^(?:St|Saint)\b/.test(String(m[1] || ''))
      && !/\b(?:St\.?|Saint)\s+$/.test(t.slice(0, m.index))
      && !/^(?:caterer|vendor|photographer|DJ)\s/i.test(m[1])) || null;
  const NOT_A_NAME = /^(?:turning|turns|turned|who|whose|and|or|is|was|will|for|at|in|on|to|with|from|after|before|during|since|because|when|while|until|this|that|next|last|the|a|an|his|her|their|our|my|birthday|bday|party|dinner|celebration|retirement|graduation|anniversary|shower|surprise|just|finally|today|tonight|tomorrow|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|\d.*)$/i;
  // The capitalized names that follow a title: " Rose", " Ray Smith". A day, a date
  // ("June 5") or an occasion ("Birthday Dinner") is not one.
  const namesAfter = (at, max) => {
    let out = ''; let rest = t.slice(at);
    for (let i = 0; i < max; i += 1) {
      const w = rest.match(/^\s+([A-Z][a-zA-Z'’-]+)/);
      const month = w && new RegExp(`^(?:${MONTH_WORDS})$`, 'i').test(w[1]);
      if (!w || (month ? /^\s+(?:\d|the\s+\d)/.test(rest.slice(w[0].length)) : NOT_A_NAME.test(w[1]) || new RegExp(`^(?:${DAY_WORDS})$`, 'i').test(w[1]))) break;
      if (resolveCanonicalType(w[1])) break;
      out += ' ' + w[1].replace(/['’]s$/, ''); rest = rest.slice(w[0].length);
    }
    return out;
  };
  const mourned = griefGatheringFor(t, opts.memorial) ? mourningIn(t, opts.memorial) : null;
  const hm = (() => {
    // She said who died and named no gathering: that person, or nobody. "Dinner for
    // Mom" beside it is for the living.
    if (mourned && mourned.onlyLoss) return ['', mourned.person];
    const rel = matchPerson(new RegExp('\\b(?:my\\s+|our\\s+)?(' + REL_WORDS + COUPLE_JOIN
      + REL_WORDS + ')[\u2019\']s\\b' + NOT_WHO, 'i'));
    if (rel) {
      const pair = rel[1].replace(/\s*&\s*/, ' and ').replace(/\s+/g, ' ').toLowerCase();
      const titled = pair.split(' ')
        .map((w) => (w === 'and' ? 'and' : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');
      return [rel[0], titled];
    }
    const nm = matchPerson(new RegExp('\\b([A-Z][a-zA-Z]+' + COUPLE_JOIN + '[A-Z][a-zA-Z]+)[\u2019\']s\\b' + NOT_WHO));
    if (nm) return [nm[0], nm[1].replace(/\s*&\s*/, ' and ').replace(/\s+/g, ' ')];
    return null;
  })()
    || matchPerson(new RegExp('(?:\\b(?:Celebrating|Celebrate|Honoring|Remembering)\\s+)?([A-Z][a-zA-Z]+(?:\\s+[A-Z][a-zA-Z]+)?)[\u2019\']s\\b' + NOT_WHO))
    // "Jordan turns 50!" (50-host run, 11/16/2026): the name before turns/is
    // turning is who the party is for.
    || (() => {
      const m = t.match(/\b(?:([A-Z][a-z]+\.?)\s+)?([A-Z][a-zA-Z]+)\s+(?:turns|is\s+turning)\s+\d{1,3}\b/);
      if (!m || /^(She|He|They|It|My|Our|Who)$/.test(m[2])) return null;
      return [m[0], (m[1] && isTitle(m[1]) ? m[1] + ' ' : '') + m[2]];
    })()
    // "for Vida", "honoring Marcus" — the honoree named without a possessive
    // (host report 2026-07-27: "Birthday celebration for Vida" dropped the name).
    // Months/weekdays/pronouns/articles are excluded so "for November" or
    // "for My friends" never invents an honoree; "for Mom" stays valid.
    || (() => {
      const m = t.match(/\b(?:for|honoring|celebrating|(?:life|memory)\s+of)\s+([A-Z][a-zA-Z]+\b)/);
      if (!m) return null;
      if (/^(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|My|Our|The|A|An|Me|Us|Him|Her|Them|Everyone|Family|Friends|St|Saint)$/i.test(m[1])) return null;
      // "Grandma Rose", "Mrs. Ellis": the title and the name are one name (12/30/2026).
      if (!isTitle(m[1])) {
        // "For Ana and Luis" is both of them.
        const two = /^\s*(?:and|&)\s+([A-Z][a-z'’-]+)\b/.exec(t.slice(m.index + m[0].length));
        return two && !NOT_A_NAME.test(two[1]) && !isTitle(two[1]) && !/^(?:family|friends|baby|kids|children|everyone|co|crew|team|guests)$/i.test(two[1]) && !new RegExp(`^(?:${DAY_WORDS}|${MONTH_WORDS})$`, 'i').test(two[1]) && !resolveCanonicalType(two[1])
          ? [m[0] + two[0], `${m[1]} and ${two[1]}`] : m;
      }
      const dot = t[m.index + m[0].length] === '.' ? '.' : '';
      const names = namesAfter(m.index + m[0].length + dot.length, 2);
      return [m[0], m[1] + (names ? dot + names : '')];
    })()
    // ── THE HONOREE IS USUALLY A RELATIONSHIP, NOT A NAME ──────────────────
    // Found by a systematic field sweep, 2026-09-23: only a CAPITALISED name
    // resolved, so "birthday party for mom" and "birthday for my grandmother"
    // carried no honoree at all — and most milestone birthdays are thrown for
    // exactly those people, written exactly that way. The honoree reaches the
    // event name and the invite, so losing it loses whose party it is.
    //
    // Capitalised to match the name form's output ("Mom", not "mom"), and the
    // possessive "my" is dropped so the label reads "for Mom" rather than
    // "for my mom".
    || (() => {
      const m = matchPerson(new RegExp('\\b(?:for|honoring|celebrating|(?:life|memory)\\s+of)\\s+(?:my\\s+|our\\s+)?(' + REL_WORDS + ')\\b', 'i'));
      if (!m) return null;
      // THE NAME AFTER THE RELATION IS THE HONOREE (run 2, R2-6): "for my son
      // jaxon turning 7" saved "Son's 7th Birthday". A relation followed at once
      // by a single word that is not a sentence word — "turning", "who", a day,
      // a month — is how a host names the person. She said it, so it is used,
      // capitalized; nothing is guessed when no such word follows.
      const after = t.slice(m.index + m[0].length).match(/^\s+([A-Za-z][a-z'’-]{1,20}|[A-Z][a-zA-Z'’-]{1,20})\b/);
      // "for my grandmother after the funeral" named her "After" (audit lane B,
      // 11/22/2026): a preposition or a conjunction is never a name.
      if (after && !NOT_A_NAME.test(after[1])) {
        const nm = after[1];
        // …with "Uncle" or "Grandma" kept in front (12/30/2026): "Uncle Ray" was named "Uncle" or "Ray".
        const title = isFamilyTitle(m[1]) ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' : '';
        const at = m.index + m[0].length + after[0].length;
        return [m[0] + after[0], title + nm.charAt(0).toUpperCase() + nm.slice(1) + (title ? namesAfter(at, 1) : '')];
      }
      const word = m[1].replace(/\s+/g, ' ').toLowerCase();
      return [m[0], word.charAt(0).toUpperCase() + word.slice(1)];
    })()
    // ── THE POSSESSIVE, IN LOWER CASE — the gap this file has pinned since
    // 2026-09-23. "Mom's 80th" resolved; "mom's 80th" did not, and a host
    // typing fast does not capitalise. The same closed vocabulary gates it, so
    // a lower-case NAME still resolves to nothing: there is no whitelist of
    // first names, and guessing one would invent a person. "my mom's" and
    // "our grandma's" drop the pronoun the way the "for" branch does.
    || (() => {
      const m = matchPerson(new RegExp('\\b(?:my\\s+|our\\s+)?(' + REL_WORDS + ')[\u2019\']s\\b' + NOT_WHO, 'i'));
      if (!m) return null;
      const word = m[1].replace(/\s+/g, ' ').toLowerCase();
      return [m[0], word.charAt(0).toUpperCase() + word.slice(1)];
    })();
  // "AT MY HOUSE" WAS NOT IN THIS LIST. Found by a systematic field sweep,
  // 2026-09-23: the pattern carried `my place`, `our house` and `the house` and
  // somehow never the commonest phrasing of all. venueKind drives the whole
  // home-versus-booked-venue lane, so a host hosting at home was being routed as
  // if they still had a venue to find.
  //
  // A RELATIVE'S HOME IS STILL A HOME — "at mom's house", "at my sister's
  // place" need no venue booking, which is the distinction venueKind exists to
  // draw. The possessive form is required, so a bare "the club" or "the hall"
  // cannot slip in.
  const REL_ONE = '(?:' + REL_WORDS + '|parents?|folks)';
  const REL_PAIR = '(?:' + REL_ONE + '(?:\\s*(?:and|&)\\s*' + REL_ONE + ')?)';
  const home = /backyard|back\s?yard|at home|my (?:place|house|home|crib|spot)|our (?:house|home|place)|the (?:house|crib)/i.test(t)
    // ── ONE LIST OF RELATIONS, NOT TWO ──────────────────────────────────
    // This was a second, shorter copy of REL_WORDS written inline: 20 words
    // against that constant's 36. It was missing mommy, daddy, pops, ma,
    // granddad, GRANDFATHER, wife, husband, son, daughter, nephew, niece,
    // godmother, godfather, bestie, best friend, partner and fiancé(e), plus
    // the whole great-/grand- prefix machinery. So "at grandfather's home"
    // was not a home while "at grandma's house" was, and the honoree branch
    // — which reads the real constant — knew every one of the missing words.
    // One sentence, two answers, from the same file.
    //
    // It carries `parents` and `folks`, which REL_WORDS does not. They are
    // added HERE rather than to REL_WORDS because that constant also drives
    // honoree detection, where "Parents" as a person's name is a separate
    // question nobody has ruled on.
    //
    // Closed kinship terms only, so this cannot widen onto venue names:
    // "at Anderson's Farm" and "at Sarah's house" both stay null, checked.
    // A COUPLE HERE TOO. "at Mom and Dad's house" was not a home, for the
    // same reason "Mom and Dad's 50th" named only Dad: the relation slot
    // took one person. Found by the honoree fix's own negative control,
    // which asserted the place still resolved and discovered it did not.
    || new RegExp('\\b(?:at|in)\\s+(?:my\\s+)?' + REL_PAIR
      + '(?:[\'\u2019]?s)?\\s+(?:house|place|home|yard|backyard)\\b', 'i').test(t);
  // Venue phrase kept VERBATIM — "my brother's backyard" is the venue, not a
  // generic "Backyard". Guests read this in invites and rain notes.
  // THE RELATION SLOT IS A SHAPE, NOT A WORD LIST — which is why "my
  // daughter's house" and "my niece's place" already worked. What it could
  // not read was three shapes, all of them ordinary (probed 2026-09-27):
  //
  //   my parents' house      a PLURAL possessive — the apostrophe comes
  //   my folks' place        after the s, and `['’]s` demanded one after it
  //   my best friend's house TWO words in the slot
  //   my great-grandma's     a HYPHEN, which [a-z]+ stops at
  //
  // So the slot takes an optional second word joined by a space or a
  // hyphen, and the possessive accepts 's, s' and the curly forms. It is
  // still capped at two words: widening further starts swallowing sentences
  // rather than naming a place.
  const vm = t.match(/\b(?:in|at)\s+((?:my|our|his|her|their)\s+[a-z]+(?:[\s-][a-z]+)?(?:['’]s|s['’])?\s+(?:backyard|back\s?yard|house|place|yard|home|garden|farm|cabin|lake house))\b/i)
    || t.match(/\b(?:in|at)\s+(the\s+(?:park|beach|clubhouse|pavilion|community center))\b/i)
    // ── THE ROOMS PEOPLE ACTUALLY RENT ────────────────────────────────────
    // The 80th-birthday drive typed "at the church hall in Baltimore" and the
    // hall vanished — only the city survived. These are the ordinary rented
    // rooms for a repast, a milestone birthday, a reunion: the church hall, the
    // fire hall, the VFW, the rec center, the lodge. Kept verbatim, because
    // guests read this line in the invite.
    || t.match(/\b(?:in|at)\s+((?:the\s+|a\s+)?(?:church|fellowship|banquet|fire|legion|social|event|reception|dining|great)\s+(?:hall|room|space|center|centre))\b/i)
    || t.match(/\b(?:in|at)\s+((?:the\s+|a\s+)?(?:vfw|elks?\s*lodge|masonic\s*(?:temple|lodge)|rec(?:reation)?\s*center|senior\s*center|banquet\s*facility|ballroom|event\s*space|country\s*club))\b/i)
    || t.match(SAID_KIND_OF_PLACE)
    // THE CHURCH, AND A RELATIVE'S PLACE WITH NO NOUN (audit lane B, 11/22/2026).
    // "fish fry fundraiser at the church", "repast … at the church fellowship
    // hall" and "Thanksgiving weekend at my mom's" kept no place and said
    // nothing, because the phrase sat inside a clause that gave the type. Kept
    // verbatim; "my mom's" is her mother's home, not hers, and reads that way.
    || t.match(/\b(?:in|at)\s+((?:the\s+|a\s+)?church(?:\s+(?:fellowship|social|banquet|activity|activities|community))?(?:\s+(?:hall|room|basement|center|centre|building|gym))?)\b/i)
    // A RESTAURANT SHE PLACED BUT DID NOT NAME (audit 2 lane B #32): "brunch
    // for 12 at a restaurant downtown" kept no place and listed the phrase as
    // unused, twice; the plan then offered "We'll cook it". Kept verbatim, so
    // the kind reader knows it is a restaurant. A town after it ("at a
    // restaurant in Atlanta") is still reported, as ruled in #228.
    // A PRIVATE ROOM AT A RESTAURANT (NYE-25 #1, 12/16/2026): "renting a private
    // room at a restaurant" was listed as not made into the plan and no place
    // was kept. Kept the same way, verbatim and unnamed, so the one kind reader
    // reads a restaurant; a restaurant she names ("at Harbor Grill") is named below.
    || t.match(/\b((?:a|the)\s+private\s+(?:dining\s+)?(?:room|space|area)\s+(?:at|in|of)\s+(?:a|the)\s+restaurant)\b/i)
    || t.match(/\bat\s+(a\s+restaurant\s+(?:downtown|uptown|nearby|close by|in town))\b/i)
    || t.match(new RegExp('\\b(?:in|at)\\s+((?:my|our)\\s+' + REL_ONE + '(?:[\'\u2019]s|s[\'\u2019]))(?=\\s*(?:[,.;!?]|$)|\\s+(?:in|on|for|this|next|with|from|over|during|and)\\b|\\s+\\d)', 'i'));
  const venuePhrase = vm ? vm[1].charAt(0).toUpperCase() + vm[1].slice(1) : '';
  // "at Vida's" with no place noun after it still names a place (11/15/2026,
  // atSomeonesIsAPlace.test.js). Kept verbatim and NOT claimed as a home: it
  // may be her apartment or a restaurant called Vida's, and only the host knows.
  const atPossessive = (() => {
    // It must END there: "Anderson's Farm" and "Miller's Barn" are business
    // names (oneListOfRelations.test.js), so a following capitalized word stops
    // it — unless that word is a weekday, a month, or a sentence word.
    const m = t.match(/\bat\s+([A-Z][a-zA-Z]+['’]s)(?=\s*$|\s*[,.;!?\-–—]|\s+(?:[a-z]|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b|(?:January|February|March|April|May|June|July|August|September|October|November|December)\b|(?:This|Next|On|For|At|In|With)\b))/);
    if (!m) return '';
    return /^\s+(?:house|place|home|apartment|condo|yard|backyard|cabin|farm|garden|lake house)\b/i.test(t.slice(m.index + m[0].length)) ? '' : m[1];
  })();

  // ── "AT HOUSE OF BLUES ANAHEIM" — A NAMED VENUE (owner, 11/16/2026) ────────
  // A named venue was only read in the comma form "at Venue, City, ST" (venueAt
  // below). "…party at House of Blues Anaheim in Anaheim, CA…", "at The Grove of
  // Anaheim on June 12", "at the Phoenix Club in Anaheim" kept the town and
  // dropped the venue, and the plan then asked "Where is the event?" — asking
  // for what she had just told it. A run of Capitalized words (with of / the /
  // and / & between them) after "at" is kept VERBATIM when it ends at a clause
  // boundary. Never a time, holiday, month, weekday, "Noon", or a bare town
  // name ("at Anaheim" is the town, which the city readers own).
  const namedAt = (() => {
    const NOT_A_PLACE = /^(?:the\s+)?(?:noon|midnight|christmas(?:\s+eve)?|thanksgiving|easter|halloween|hanukkah|passover|new\s+year['’]?s?(?:\s+eve)?|memorial\s+day|labor\s+day|independence\s+day|(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|may|june|july|august|september|october|november|december|sunset|sunrise|dusk|dawn|home)$/i;
    // A date straight after the name ends it ("…Garden Hotel June 12-13"), and a
    // month or weekday is never part of a name (50-host run, 11/16/2026).
    const m = t.match(/\bat\s+((?:the\s+)?(?!(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b)[A-Z][\w'’&.-]*(?:\s+(?:(?:of|the|and|&|at|on\s+the)\s+)?(?!(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b)[A-Z][\w'’&.-]*){0,6})(?=\s+(?:in|on|for|then|this|next|with|from|near|by|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|\s+\d|\s*[,.;!?]|\s*$)/);
    if (!m) return '';
    let name = m[1].trim();
    // "the Phoenix Club" → "The Phoenix Club": a name, read on the invite.
    name = name.charAt(0).toUpperCase() + name.slice(1);
    if (NOT_A_PLACE.test(name)) return '';
    // "at Vida's" is atPossessive's; "at Dave & Buster's" names a business.
    if (/['’]s$/.test(name) && !/\s(?:&|and)\s/.test(name) && !/^(?:the\s+)?(?:St\.?|Saint)\s/i.test(name)) return '';
    // "Uncle Ray & Aunt Jo's" is two relatives' house, not a business.
    if (/['’]s$/.test(name) && name.split(/\s+(?:&|and)\s+/i).some((part) => isFamilyTitle(part.split(/\s+/)[0]))) return '';
    const town = resolveSpokenCity(name);
    if (town && town.city && town.city.toLowerCase() === name.toLowerCase()) return '';
    return name;
  })();

  // ── Milestone number ("80th birthday", "50th anniversary") ──────────────
  // A real signal that used to be silently discarded — carried into the event
  // NAME by the caller rather than invented as a new standalone field.
  const msm = t.match(/\b(\d{1,3}(?:st|nd|rd|th))\s+(?:birthday|anniversary)\b/i);
  // "she's turning 80", "mom turns 40 in June" — the same milestone said as a
  // verb rather than an ordinal. It was dropped entirely; the sweep found it.
  // The ordinal suffix is derived, not guessed: 1st/2nd/3rd/nth by the ordinary
  // English rule, including the 11th/12th/13th exceptions.
  const turnM = msm ? null : t.match(/\bturn(?:s|ing)\s+(\d{1,3})\b/i);
  const _ord = (n) => {
    const v = n % 100;
    if (v >= 11 && v <= 13) return n + 'th';
    return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  };
  const milestone = msm ? msm[1].toLowerCase()
    : (turnM ? _ord(parseInt(turnM[1], 10))
      : (_possMilestone && type === 'Birthday' ? _possMilestone[1].toLowerCase() : null));

  // ── City + state ("in Santa Fe, New Mexico") ─────────────────────────────
  // Routed through the SAME parseVenueLocation the manual "Which town?" field
  // already uses, so a two-word city and a full state name both resolve
  // correctly. A bare city with no state is deliberately NOT accepted here
  // either (same strict gate the manual field uses — a guessed state would be
  // worse than asking).
  // Three comma parts FIRST — "at City Park, New Orleans, LA" (live-drive find
  // 2026-07-27: the 2-part gate swallowed "City Park, New Orleans" as
  // city+state, the strict state gate refused it, and BOTH the venue and the
  // town were dropped). Part 1 is the venue VERBATIM; parts 2+3 go through the
  // same strict parseVenueLocation gate, so "at the park, food, and games"
  // can never invent a location ("games" is not a state).
  // BACK OFF A WORD AT A TIME (live-drive find 2026-08-03). The state group was
  // unbounded, so any capitalised word that merely FOLLOWED the state was pulled
  // into it: "in Santa Fe, New Mexico June 17-21 2028" parsed the state as
  // "New Mexico June", parseVenueLocation rightly refused it, and the town was
  // dropped entirely — while "…New Mexico in June of 2028" parsed fine. Same
  // city, different neighbouring word.
  //
  // A simple cap does not fix it ("Austin, Texas June" is two words and still
  // wrong), so try the LONGEST state candidate first and shorten until one
  // resolves. The strict gate is untouched: if no candidate is a real state,
  // this still returns null rather than guessing.
  const tryLoc = (city, stateText) => {
    const words = String(stateText || '').trim().split(/\s+/).filter(Boolean);
    for (let n = words.length; n >= 1; n -= 1) {
      try {
        const r = parseVenueLocation(city + ', ' + words.slice(0, n).join(' '));
        if (r) return r;
      } catch { /* shorter candidate next */ }
    }
    return null;
  };
  const l3 = t.match(/\b(?:in|at)\s+([A-Z][\w.'’-]*(?:\s+[\w.'’-]+){0,4}?),\s*([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){0,2}),\s*([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\b/);
  const loc3 = l3 ? tryLoc(l3[2], l3[3]) : null;
  const venueAt = loc3 && l3 ? l3[1].trim() : '';
  const lm = t.match(/\b(?:in|at)\s+([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){0,2}),\s*([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\b/);
  const locSaid = loc3 || (lm ? tryLoc(lm[1], lm[2]) : null);
  // NOT EVERY HOST WRITES A PREPOSITION (live drive 2026-08-04). Both patterns
  // above require "in"/"at" before the town, so the perfectly ordinary
  // "80th birthday for Linda Stewart, 10 of us, Santa Fe, NM resort spa,
  // June 17-21" dropped the town entirely — and with it the whole destination
  // stack, because isDestination reads `loc`: the app answered "Local event"
  // for a five-day trip to a Santa Fe resort. Hosts list facts comma-separated
  // as often as they write sentences.
  //
  // So: scan the comma-separated segments for a City, ST pair anywhere in the
  // text. This invents NOTHING — every candidate goes through the same strict
  // parseVenueLocation gate, which requires a real state and refuses digits, so
  // "Linda Stewart, 10 of us" and "Nessa Ostby, 10 people" are rejected on the
  // way past. Runs only when the prepositional forms found nothing.
  const locLoose = locSaid || (() => {
    const re = /([A-Z][\w.'’-]*(?:\s+[A-Z][\w.'’-]*){0,3})\s*,\s*([A-Za-z][\w.'’-]*(?:\s+[A-Za-z][\w.'’-]*){0,3})/g;
    let m;
    while ((m = re.exec(t)) !== null) {
      const r = tryLoc(m[1].trim(), m[2].trim());
      if (r) return r;
      // ── A FAILED CANDIDATE MUST NOT SWALLOW THE REAL ONE (2026-09-17) ────
      // On a miss, lastIndex sat after the whole match — including the STATE
      // half — so the very next pair was never tried. "…, 8100 Ryan Way,
      // Greenbelt, MD" matched "Ryan Way, Greenbelt" first, failed the state
      // gate (correctly), and resumed at ", MD" with no city in front of it:
      // the town was dropped from an ordinary sentence, taking weather, the
      // venue check and the home comparison with it. Any comma phrase sitting
      // in front of the town did this — a street line is just the common case.
      // Resuming after the CITY half lets "Greenbelt, MD" be tried on the next
      // pass. lastIndex still advances by at least one character each time, so
      // this terminates.
      re.lastIndex = m.index + m[1].length;
    }
    return null;
  })();
  // NO COMMA BEFORE THE STATE (live drive 2026-08-05): "Santa Fe NM, resort
  // spa" reads fine to a host but has no comma between city and abbreviation
  // — every pattern above requires one, so the whole destination stack was
  // silently dropped for phrasing this ordinary. A bare two-letter state
  // abbreviation glued straight onto the city is unambiguous on its own (it
  // still goes through parseVenueLocation's real state gate), so try it only
  // after the comma-bearing forms have had their chance.
  //
  // ── LOWER CASE IS A KNOWN LIMIT, AND THE FIX WAS TRIED AND REJECTED ──────
  // "baltimore md" resolves to NOTHING while "Baltimore MD" resolves fine, and
  // people text in lower case constantly — the 2026-09-23 drive corpus hit it
  // twice. It looks like a one-character fix (/i) and is not.
  //
  // A dozen state codes are also ordinary English words — ok, hi, me, in, or,
  // la, pa, id, oh, de, co. MEASURED with the relaxation in place, gated to
  // inputs carrying no capitals at all:
  //
  //     "cookout june 14, 20 people, food is on me"
  //        -> city "food is on", state ME
  //     "bday party 6/14/27 abt 45 ppl baltimore md"
  //        -> city "ppl baltimore"
  //
  // A wrong city moves weather, market, venue and the whole travel lane. This
  // parser has already shipped one wrong budget today; it is not shipping a
  // wrong town to save a host the shift key. The strict form stands, the limit
  // is recorded, and the host is asked for the town instead of guessed at.
  const locBare = locLoose || (() => {
    const re = /\b([A-Z][a-zA-Z.'’-]+(?:\s+[A-Z][a-zA-Z.'’-]+){0,2})\s+([A-Z]{2})\b(?!\.\w)/g;
    let m;
    while ((m = re.exec(t)) !== null) {
      const r = tryLoc(m[1].trim(), m[2]);
      if (r) return r;
    }
    return null;
  })();

  // ── LOWER CASE, SOLVED BY VALIDATING THE CITY INSTEAD OF THE STATE ───────
  //
  // OWNER RULING 2026-09-26: "we will need lowercase states." The rejection
  // recorded above stands as a rejection OF THE FIX THAT WAS TRIED — a bare
  // `/i` — and its two measured failures are the specification for this one:
  //
  //     "cookout june 14, 20 people, food is on me"  ->  city "food is on"
  //     "bday party 6/14/27 abt 45 ppl baltimore md" ->  city "ppl baltimore"
  //
  // BOTH FAILURES ARE THE CITY HALF, NOT THE STATE. `parseVenueLocation` was
  // never the problem: measured today it already accepts "baltimore, md",
  // "greenbelt, md" and even "asheville, north carolina". What a lowercase
  // match loses is the capital letter that used to mark where the city STARTS,
  // so the capture swallows whatever words precede it. Relaxing the state was
  // never going to work; validating the city is.
  //
  // TIER A — THE CITY VOUCHES FOR THE STATE. Shorten the captured phrase from
  // the LEFT, longest first, and keep the first sub-phrase the curated usCities
  // whitelist knows. "ppl baltimore" becomes Baltimore; "food is on" resolves at
  // no length and the match is dropped whole. Because the city is vouched for,
  // the abbreviation is accepted anywhere in the sentence — including the
  // fourteen that are also English words, since "or" after a real city is a
  // state and not a conjunction.
  //
  // TIER B — NO KNOWN CITY, SO THE SENTENCE MUST DELIMIT IT. The whitelist is
  // ~240 metros; "silver spring md" and "greenbelt md" are not in it and are
  // exactly what a host types. Three conditions together, and they are the
  // reason "in the park or the hall" cannot become Park, OR:
  //
  //   1. the abbreviation is NOT an ordinary English word. Checked against
  //      /usr/share/dict/words (web2) on 2026-09-26 — deliberately the most
  //      PERMISSIVE list available, because over-listing is the safe direction
  //      here: it only pushes more abbreviations up to Tier A. 23 of 50 are in
  //      it, which leaves md, tx, ny, nj, fl, va, nc, sc, ct, il and the rest
  //      usable structurally.
  //   2. something DELIMITS the start of the city — a location preposition
  //      ("in silver spring md") or a comma ("silver spring, md"). This is what
  //      kills "abt 45 ppl greenbelt md": nothing says where the town begins,
  //      so the town is not guessed at. It is also why Tier B can safely take a
  //      multi-word city, which a "just use the last word" rule could not —
  //      that rule reads "silver spring md" as Spring, MD.
  //   3. the abbreviation ends its clause. A state is the last thing in a
  //      place phrase; a conjunction is not.
  //
  // Everything still goes through `tryLoc` -> parseVenueLocation, so the real
  // state gate is untouched and no state is invented that a host did not type.
  //
  // ORDER MATTERS: this runs only after every capitalised form has failed, so a
  // host who does use the shift key gets the identical answer she got before.
  // The codes that are also English words are cityText's one set (STATE_CODE_IS_A_WORD).
  const _titleCase = (v) => String(v || '').replace(/\b[a-z]/g, (c) => c.toUpperCase());
  // Longest-first from the LEFT: the whitelist decides where the town begins.
  const _cityTail = (phrase) => {
    const w = String(phrase || '').trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < w.length; i += 1) {
      const hit = resolveSpokenCity(w.slice(i).join(' '));
      if (hit) return hit.city;
    }
    return null;
  };
  const locLower = locBare || (() => {
    // TIER A — anywhere in the sentence, because a known city is the anchor.
    const reA = /\b([a-z][a-z.'’-]*(?:\s+[a-z][a-z.'’-]*){0,3})[\s,]+([a-z]{2})\b(?!\.\w)/g;
    let m;
    while ((m = reA.exec(t)) !== null) {
      const city = _cityTail(m[1]);
      if (city) { const r = tryLoc(city, m[2]); if (r) return r; }
      reA.lastIndex = m.index + m[1].length;   // resume after the city half
    }
    // TIER B — delimited, clause-final, and never an English word.
    // Clause-final, OR followed by something that plainly starts a NEW fact —
    // a month or a number. "in greenbelt md aug 3 2027" is how hosts write it,
    // and a conjunction is not followed by a date. Safe here and nowhere else:
    // Tier B has already excluded every abbreviation that is an English word.
    const _ENDS = '(?=\\s*(?:[,.;]|$|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\\d))';
    const reB = new RegExp("(?:\\b(?:in|at|near)\\s+|,\\s*)([a-z][a-z.'’-]*(?:\\s+[a-z][a-z.'’-]*){0,2})[\\s,]+([a-z]{2})\\b" + _ENDS, 'g');
    while ((m = reB.exec(t)) !== null) {
      if (STATE_CODE_IS_A_WORD.has(m[2])) continue;
      const r = tryLoc(_titleCase(m[1]), m[2]);
      if (r) return r;
    }
    // TIER C — the full state NAME, spelled out and lower case. Measured today:
    // parseVenueLocation already reads "asheville, north carolina" perfectly;
    // only the capitalised capture above could reach it. A spelled-out state
    // name after a comma is not ambiguous the way a two-letter code is — there
    // is no English sentence where "…, north carolina," is a conjunction — so
    // this needs no word-collision guard, just the same strict gate.
    const reC = new RegExp('(?:\\b(?:in|at|near)\\s+|,\\s*)([a-z][a-z.\'’-]*(?:\\s+[a-z][a-z.\'’-]*){0,2})\\s*,\\s*('
      + Object.keys(US_STATE_NAME_TO_ABBR).map((n) => n.toLowerCase()).join('|') + ')\\b', 'g');
    while ((m = reC.exec(t)) !== null) {
      const r = tryLoc(_titleCase(m[1]), m[2]);
      if (r) return r;
    }
    return null;
  })();

  // ── THE STREET LINE (2026-09-17) ─────────────────────────────────────────
  // parseVenueLocation refuses any string containing digits (cityText.js), and
  // that is correct for a "City, ST" resolver — but it means a host who gives a
  // real address gets the one fact she was most specific about thrown away, and
  // then gets asked for it again in a separate field. venueAddress already
  // exists on the event and already feeds the invite and the rain note; nothing
  // ever filled it from what she typed.
  //
  // Matched narrowly: a house number, up to four street words, and a real
  // street-type suffix. The suffix requirement is what keeps this from reading
  // "5 people" or "20 guests" or "Aug 2" as an address — a number alone is
  // never enough. Unit/apartment tails are kept when written plainly.
  const STREET_SUFFIX = '(?:st|street|ave|avenue|rd|road|dr|drive|ln|lane|way|ct|court|blvd|boulevard|pl|place|ter|terrace|cir|circle|pkwy|parkway|hwy|highway|trl|trail|loop|run|row|walk|path)';
  // TWO GUARDS, both found on the live seed "this Sunday at 1 pm at 8100 Ryan Way"
  // (2026-09-17). Without them the house number matched the "1" of "1 pm" and the
  // lazy street-word run walked straight through the second "at", yielding the
  // address "1 pm at 8100 Ryan Way" — which then rode into the invite guests read
  // and into a Google Maps link that resolves nowhere.
  //   1. a number followed by am/pm is a TIME, never a house number;
  //   2. a street-word run may not cross a connective (at/on/in/from/to/for/and)
  //      or a bare time token — real street names do not contain them, and
  //      allowing it lets the match start arbitrarily far to the left.
  const NOT_STREET_WORD = '(?!(?:at|on|in|from|to|for|and|am|pm)\\b)';
  const addrM = t.match(new RegExp(
    `\\b(\\d{1,6}[A-Za-z]?(?!\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)\\b)\\s+(?:${NOT_STREET_WORD}[A-Za-z0-9.'’-]+\\s+){0,4}?${STREET_SUFFIX}\\.?)` +
    `((?:\\s*,?\\s*(?:apt|apartment|unit|suite|ste|#)\\s*[\\w-]+)?)\\b`, 'i'));
  const venueAddress = addrM ? (addrM[1] + (addrM[2] || '')).replace(/\s+/g, ' ').trim() : '';

  // ── A BARE ZIP IS UNAMBIGUOUS (2026-09-18) ───────────────────────────────
  // "Cookout in 20770 for 30" resolved to NOTHING. parseVenueLocation has
  // accepted a bare 5-digit ZIP since the day it was written — the ZIP is the
  // one location form that names exactly one place with no state to guess — but
  // every pattern above requires a "City, ST" SHAPE, so the parser never once
  // handed it a ZIP. The gate was fine; nothing was knocking on it.
  //
  // Narrow on purpose: only after a locative preposition, so "budget 15000",
  // "for 20000", "$12,500" and a bare year can never be read as a town. And
  // never a number the street parser already claimed as a HOUSE NUMBER — "at
  // 20770 Main St" is an address, not a ZIP, and venueAddress (computed right
  // above) is what says so.
  // ── THE STATE SPELLED OUT, WITH NO COMMA (drive 2026-09-23) ──────────────
  // The 2026-08-05 drive above fixed "Santa Fe NM". It did not fix "Santa Fe
  // New Mexico", and people write it that way constantly. MEASURED on the
  // Santa Fe 80th: the host typed "in Santa Fe New Mexico" and the parse screen
  // asked "Which town?" — the one thing she had been most explicit about.
  // "Austin Texas" and "Baltimore Maryland" failed identically, so this was
  // never about Santa Fe.
  //
  // NARROWER than locBare on purpose: it requires a locative preposition. A
  // bare two-letter abbreviation is unambiguous glued to a town; a spelled-out
  // name is a common word ("...in Washington", "New York") and needs the
  // preposition to be a location claim rather than a coincidence. Longest names
  // first so "New Mexico" is never read as "Mexico" or "New".
  const locName = locLower || (() => {
    const names = Object.keys(US_STATE_NAME_TO_ABBR)
      .sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(
      `\\b(?:in|at|near|around)\\s+([A-Z][a-zA-Z.'\u2019-]+(?:\\s+[A-Z][a-zA-Z.'\u2019-]+){0,2}?)\\s+(${names.join('|')})\\b`,
      'i');
    const m = t.match(re);
    if (!m) return null;
    // ── THE `i` FLAG ATE THE PROPER-NOUN TEST (2026-10-18, Sprint 0 P1-4) ──
    // The pattern is written `([A-Z][a-zA-Z…]+)\s+(<state names>)`, and that
    // leading [A-Z] is load-bearing — the comment ~80 lines up calls the
    // capital "a cheap proper-noun test standing between 'in the backyard' and
    // a fabricated destination event." But `i` is on the whole regex so the
    // state names can be typed in any case, and a case-insensitive [A-Z]
    // matches lowercase. The test silently stopped happening, and
    // "40 guests in the Maryland/DC area" committed `venueCity: "the"` — which
    // geocodes to nothing, taking weather, the shopping list, lodging search
    // and maps quietly down with it.
    //
    // Guarded by name rather than by re-tightening the case, because the flag
    // is genuinely wanted for the state half and splitting the pattern in two
    // would be a bigger change than the defect. NOT_A_PLACE is this file's own
    // list and already names `the`, `our` and `my`; it moved to module scope
    // in this commit for no other reason than that this branch could not see
    // it from here.
    const town = m[1].trim();
    if (!town || town.split(/\s+/).some((w) => NOT_A_PLACE.test(w))) return null;
    return tryLoc(town, m[2].trim());
  })();

  const locZip = locName || (() => {
    const m = t.match(/\b(?:in|at|near|around|zip|zipcode)\s+(\d{5})(?:-\d{4})?\b/i);
    if (!m) return null;
    if (venueAddress && venueAddress.includes(m[1])) return null;
    try { return parseVenueLocation(m[1]); } catch { return null; }
  })();
  const loc = locZip;

  // ── THE ZIP OF A FULL ADDRESS IS KEPT (owner ruling 11/24/2026) ──────────
  // "123 Maple St, Springfield, VA 22150" resolved the town and the state and
  // dropped the ZIP. A bare ZIP is the ZIP; otherwise only five digits written
  // straight after the state that resolved count, so a house number, a budget
  // or a headcount can never be read as one.
  // The "<STATE> <ZIP>" rule is cityText's readState, the one reader that
  // typedPlaceEdit uses too (owner 12/4/2026: one source). It is pinned to the
  // state this sentence resolved, so the code counts in any case here
  // ("springfield, va 22150"), and read anywhere in the sentence.
  const venueZip = (() => {
    if (!loc) return '';
    if (loc.zip) return loc.zip;
    if (!loc.state) return '';
    const hit = readState(t, { position: 'anywhere', state: loc.state });
    return hit && !(venueAddress && venueAddress.includes(hit.zip)) ? hit.zip : '';
  })();

  // ── Destination modifier — a real signal, surfaced as a SUGGESTION ───────
  // (the host confirms/edits it via a real toggle, same "suggest don't
  // invent" pattern as the guest-count typical and the month+year date
  // options) never silently committed as a fact from wording alone.
  // Vacation AREAS (host ask 2026-07-27): "Deep Creek Lake" is not a City, ST —
  // the strict gate is right to reject it — but it IS a destination with a
  // recognizable name and a real hub town. The curated registry supplies all
  // three facts honestly; the hub town (not the area) anchors weather/maps.
  const area = matchVacationArea(t);

  // ── THE PARK, NOT THE TOWN IT SITS IN (2026-09-25) ───────────────────────
  // Same shape of loss as the vacation area above, one step further out.
  // MEASURED: "50th birthday nov 2027 8 couples 5 nights Disneyland" parsed to
  // isDestination false, venueCity null — eight couples, five nights, answered
  // "Local event" — while the same sentence with "in Anaheim" flagged
  // correctly. Hosts name the park; the park is the most specific fact in the
  // sentence and it was the one fact thrown away.
  //
  // The gazetteer carries city + state off the operator's own published
  // address, and REFUSES an ambiguous bare brand ("Six Flags", "Busch
  // Gardens") rather than guessing one of its locations — see
  // knowledge/landmarkGazetteer.js for the sources and the refusals.
  // A STREET IS NOT A TRIP (50-host run, 11/16/2026): "1530 S Disneyland Dr,
  // Anaheim" matched Disneyland and made a local party a destination. The
  // street line she typed is read for landmarks without itself.
  const landmark = matchLandmark(venueAddress ? t.split(venueAddress).join(' ') : t);

  // ── What isDestination ACTUALLY means ────────────────────────────────────
  // Read the decisions it gates: "How many guests are traveling in", "How are
  // guests staying", "Are you providing group transport". The flag is about
  // GUESTS TRAVELLING, not about the host leaving home. That distinction sets
  // the two rules below.
  //
  // STRONG signals — explicit travel language, or a named vacation area. These
  // stand on their own and are never suppressed by the home comparison: "18
  // people flying in" is a travel event even when the party is in your own town.
  //
  // The old pattern was `fly (?:in|out)`, which required the bare stem and so
  // missed the ordinary gerund — "flying in" did not match, and one missed
  // boolean silently removes the entire travel stack (travelPlan returns
  // relevant:false, destinationDecisionsFor returns [], the destination tasks
  // and vendor categories never layer on). Stems and travel nouns now count.
  const TRAVEL_STRONG = new RegExp([
    '\\bdestination\\b',
    '\\bout[- ]of[- ]town\\b', '\\boutta town\\b',
    '\\bflights?\\b',
    '\\b(?:fly|flies|flying|flew)\\s+(?:in|out|into|down|up|over)\\b',
    '\\b(?:travel|travels|travell?ing)\\s+(?:in|out|from|down|up|over)\\b',
    '\\bcoming\\s+in\\s+from\\b', '\\bin\\s+town\\s+for\\b',
    // "half are traveling", "room block for travelers", "out-of-towners"
    // (host-panel rerun, 11/17/2026): who is travelling, said plainly.
    '\\b(?:are|is|guests?|people|family|folks|friends|relatives)\\s+travell?ing\\b', '\\btravell?ers\\b', '\\bout[- ]of[- ]towners\\b',
    '\\b(?:weekend|day|road)\\s+trip\\b', '\\btrip\\s+to\\b',
    '\\bgetaway\\b', '\\bretreat\\b',
    '\\bdriv(?:e|ing)\\s+(?:up|down|out|in)\\b',
  ].join('|'), 'i');
  // A place abroad she named ("Cancun, Mexico"): the town reader knows US towns only, so this reads the place she said
  // (lib/intlDestination) when no US place was found. Only ever what she wrote.
  const intl = (!loc && !area && !landmark) ? readIntlDestination(t) : null;
  const tTravel = groupTravelWords(t);
  const travelSaid = TRAVEL_STRONG.test(tTravel) || !!area || !!landmark || !!intl;

  // A bare place name after travel phrasing — "weekend trip to Asheville".
  // parseVenueLocation deliberately refuses a city with no state (a guessed
  // state is worse than asking), and that strict gate is right for COMMITTING a
  // location. But the destination flag does not need a state: it needs to know
  // the place is not home. Captured for that comparison only; it never becomes
  // venueCity.
  const awayM = t.match(/\b(?:trip|getaway|retreat|flying|driving|heading|going|traveling|traveling)\s+(?:up\s+|down\s+|out\s+|back\s+|over\s+)?to\s+([A-Z][\w.'’-]+(?:\s+[A-Z][\w.'’-]+){0,2})\b/);
  const awayPlace = awayM ? awayM[1].trim() : '';

  // WEAK signal — a city was parsed at all. On its own this over-fires: a
  // gathering "in Annapolis, MD" hosted BY someone in Annapolis was being
  // flagged as a destination event purely because a city resolved. The host's
  // own area is the missing half of the comparison; it already exists on the
  // profile ("Your area"), and eventGeoQuery reads it — the parser simply was
  // never handed it. With it, the weak signal only counts when the place
  // differs from home, which removes false positives as well as adding misses.
  // A BARE "in <City>" WITH NO STATE (live probe, 2026-08-03).
  // The comment above states the rule correctly — "the destination flag does not
  // need a state: it needs to know the place is not home" — but the only
  // stateless path was `awayPlace`, which requires a travel verb followed by
  // "to". So "Family reunion in Asheville Aug 3 to Aug 7 2027, 24 people"
  // produced placeName '' → placeAway false → isDestination FALSE, on a
  // five-day event with a named city. That silently removed the entire
  // destination stack: the lodging axis, kitchenConsequence, the reveal's
  // lodging stage and foodSpanNote are all gated on isDestination === true.
  //
  // Captured for the home comparison ONLY, exactly like awayPlace — it never
  // becomes venueCity, because committing a city without a state is still the
  // thing parseVenueLocation rightly refuses to do.
  //
  // Guarded against the obvious false friends: "in June", "in Saturday" and
  // bare years are not places.
  //
  // The multi-word capture must be TRIMMED, not just head-checked. "Reunion in
  // Annapolis Aug 3" matches "Annapolis Aug" — two capitalised words — and
  // "annapolisaug" never equals the host's "annapolis", so a hometown event
  // read as a destination. Same over-capture that made the venue parser read
  // "New Mexico June" as a state. Trailing non-place words are dropped.
  const inM = t.match(/\bin\s+([A-Z][\w.'’-]+(?:\s+[A-Z][\w.'’-]+){0,2})\b/);
  const trimPlace = (raw) => {
    const words = String(raw || '').trim().split(/\s+/).filter(Boolean);
    while (words.length && NOT_A_PLACE.test(words[words.length - 1])) words.pop();
    if (!words.length || NOT_A_PLACE.test(words[0])) return '';
    return words.join(' ');
  };
  const spokenPlace = inM ? trimPlace(inM[1]) : '';

  // ── A HOST TYPING FAST DOES NOT CAPITALISE (2026-09-26) ───────────────────
  //
  // The capture above requires an initial capital, so measured on the pinned
  // corpus: "birthday in Chicago june 14" resolved the town and "birthday in
  // miami june 14" returned venueCity null. Same sentence, same city, one
  // shift key. The town is what gates weather, the shopping list, lodging
  // search and maps, so a host who lowercases loses all four.
  //
  // WHY A SECOND PASS RATHER THAN DROPPING THE [A-Z]. That capital is doing
  // two jobs, and only one of them is finding a city. `placeName` below feeds
  // the DESTINATION gate off the raw captured words whether or not they
  // resolve, so the capital is also a cheap proper-noun test standing between
  // "in the backyard" and a fabricated destination event. Loosening it in
  // place would have admitted every lowercase noun after "in" to that gate.
  //
  // So the lowercase pass is whitelist-ONLY: it exists purely to be handed to
  // resolveSpokenCity, which admits a name solely by membership in the curated
  // usCities list and invents no state. A word that is not a known city
  // resolves to nothing and reaches nothing — the loosening cannot produce a
  // place the strict path would have refused, only recover one it dropped for
  // want of a capital letter.
  //
  // TWO-LETTER STATE ABBREVIATIONS ARE DELIBERATELY NOT PART OF THIS, and that
  // is not an oversight. Thirteen of the fifty are ordinary lowercase English
  // words — al co de hi id in la me ma ne ok or pa — so a case-insensitive
  // abbreviation match turns "in the park or the hall" into Park, OR. The
  // capital letter is the only thing separating a state from a conjunction
  // there, and it stays. "in Austin TX" resolves the state; "in austin tx"
  // recovers the CITY through the whitelist below and leaves the state for the
  // host, which is this file's standing rule anyway: never invent a state.
  const inLowerM = t.match(/\bin\s+([a-z][\w.'’-]+(?:\s+[a-z][\w.'’-]+){0,2})\b/);

  // ── AND THE SAME LOSS ON "trip to" / "flying to" ─────────────────────────
  //
  // Measured in the same sweep: "trip to Nashville" carried the town and "trip
  // to nashville" did not, while "flying to denver" lost the town AND flipped
  // isDestination to false — deleting the entire travel stack (lodging,
  // transport, the reveal's lodging stage) that this file's own header calls
  // the costlier failure, over a shift key.
  const awayLowerM = t.match(new RegExp(
    '\\b(?:trip|getaway|retreat|flying|driving|heading|going|traveling)\\s+'
    + '(?:up\\s+|down\\s+|out\\s+|back\\s+|over\\s+)?to\\s+([a-z][\\w.\'’-]+(?:\\s+[a-z][\\w.\'’-]+){0,2})\\b'));

  // A trailing word the whitelist cannot use must not sink the town with it:
  // "in austin tx" and "to nashville aug 3" both carry the city in the FIRST
  // word(s). Try the longest phrase first so "las vegas" and "winston salem"
  // win over their own first words, then shorten. Whitelist-gated at every
  // step, so a shorter prefix can no more invent a place than the full phrase.
  const resolveLoose = (raw) => {
    const words = trimPlace(raw).split(/\s+/).filter(Boolean);
    for (let n = words.length; n > 0; n -= 1) {
      const hit = resolveSpokenCity(words.slice(0, n).join(' '));
      if (hit) return hit;
    }
    return null;
  };

  // ── THE TOWN SHE NAMED, CARRIED (2026-09-18) ─────────────────────────────
  // Both captures above end with the same sentence — "it never becomes
  // venueCity" — and that was measured as a real loss, not a safe default:
  // "Reunion in Asheville Aug 3 to Aug 7 2027" and "Bachelorette weekend trip
  // to Nashville" flagged isDestination correctly and then reported venueCity
  // '', so weather, the shopping list, lodging search and maps all had nothing
  // to anchor on for an event whose town was typed in the first sentence.
  //
  // WHAT CHANGED IS ONLY THE CITY HALF. resolveSpokenCity (cityText.js) admits
  // a name ONLY if it is in the curated usCities whitelist, and it returns
  // state: null ALWAYS — so the rule those comments were really protecting
  // ("committing a city without a state is the thing parseVenueLocation rightly
  // refuses") still holds exactly: no state is invented here, and the strict
  // gate is untouched and still refuses bare cities everywhere it runs.
  //
  // The town is a PRE-FILL, not a commitment: HostShellV2 (~1382) shows it in
  // the editable town field, and its creation seam (~6558) still runs the field
  // through parseVenueLocation, so a state-less town is offered to the host to
  // complete rather than written to the event behind her. Her word, visible and
  // editable, beats an empty field she has to retype.
  //
  // "in <Town>" and "trip to <Town>" only — never a bare "at <X>", which in
  // host speech names a VENUE ("at Hilton", "at the clubhouse"), not a town.
  // THE CAPITALISED PATHS GET THE SAME SHORTENING, because they had the same
  // bug and it was louder there: "reunion flying to Denver Aug 3 2027" carried
  // NO city, while the lowercase spelling of that sentence carried Denver — the
  // capture took "Denver Aug" and the whitelist, correctly, does not know it.
  // One resolver for all four captures, so a trailing word cannot sink a town
  // on one path and not another.
  const spokenCity = loc ? null
    : (resolveLoose(spokenPlace) || resolveLoose(awayPlace)
      || (inLowerM ? resolveLoose(inLowerM[1]) : null)
      || (awayLowerM ? resolveLoose(awayLowerM[1]) : null));

  // A STATE SHE NAMED ON ITS OWN (gold run, 11/5/2026): "cookout in Maryland
  // for 30" dropped the state silently. Only when nothing else located the
  // event, only a full state name the state table knows, and never a region —
  // "Maryland/DC" or "the … area" spans states, so it is disclosed (see
  // unusedClauses), not guessed. The town is still asked.
  const stateOnly = (loc || area || landmark || spokenCity) ? null : (() => {
    const names = Object.keys(US_STATE_NAME_TO_ABBR).sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const m = t.match(new RegExp(`\\bin\\s+(${names})\\b(?!\\s*[/&-]|\\s+(?:area|region)\\b)`, 'i'));
    if (m) return US_STATE_NAME_TO_ABBR[m[1].toLowerCase()] || null;
    // A PARK'S STATE (batch 11, #233 Left): "Sandy Point State Park, MD" is a
    // park, not a town (cityText), and its ", MD" was dropped with the town.
    // The same park words parseVenueLocation refuses as a town; the state goes
    // through the same state table (an abbreviation or a full name).
    const pk = t.match(new RegExp(`\\b(?:state|national|county|regional|memorial)\\s+(?:park|forest|beach|seashore)\\s*,\\s*([A-Z]{2}|${names})\\b`, 'i'));
    if (!pk) return null;
    const said = pk[1].trim();
    return /^[A-Z]{2}$/.test(said) ? (isUsStateAbbr(said) ? said : null)
      : (US_STATE_NAME_TO_ABBR[said.toLowerCase()] || null);
  })();

  const normCity = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const homeCity = normCity(opts.homeCity);
  // A lowercase town only reaches placeName once the WHITELIST has vouched for
  // it — never the raw captured words, which is what keeps "in the backyard"
  // out of the destination gate.
  const placeName = (loc && loc.city) || awayPlace || spokenPlace
    || (spokenCity && spokenCity.city) || '';
  // WITH NO KNOWN HOME, A BARE RESOLVED CITY STILL FLAGS — this is deliberate,
  // tested "prior behaviour" (destinationDetection.test.js, destinationBarePlace
  // .test.js): a miss here silently deletes the whole travel stack (lodging,
  // transport, the reveal's lodging stage), which this file's own header calls
  // the costlier failure. That tradeoff is intentional and stays.
  //
  // Live-drive find (2026-09-13): it over-fires for a NAMED PRIVATE HOME —
  // "Backyard BBQ at my brother's house in Greenbelt, MD" (no signed-in
  // profile) flagged a destination event purely because a city+state resolved,
  // which blends the budget band toward travel_led (home_hosted $30-120/head
  // times a multiple) for a plan that never left town. The text ALREADY says
  // whose home it is (`home`/`venuePhrase` below) — that is a real signal the
  // bare-city cases in the tests above never have ("in Savannah, Georgia" names
  // no one's house). So the carve-out is narrow: a named private home only
  // counts as away when we can actually compare it to a KNOWN home city; with
  // no profile, it stays local, exactly like the other `home` cases just above.
  // A bare city with no named home venue keeps the old fire-by-default rule.
  const namedPrivateHome = home || !!venuePhrase;
  const placeAway = !!placeName && (
    namedPrivateHome ? (!!homeCity && normCity(placeName) !== homeCity)
                      : (!homeCity || normCity(placeName) !== homeCity)
  );
  // `spokenCity` is in this list so that CASE CANNOT CHANGE THE ANSWER. Without
  // it, "in Chicago" flagged a destination and "in miami" — city resolved, same
  // sentence shape — did not, which is the same defect one layer down. It is
  // the whitelist-vouched city, never the raw captured words, so nothing
  // reaches this gate that resolveSpokenCity has not already admitted.
  // WHERE PEOPLE SLEEP IS SAID, NOT GUESSED (40-host lodging run, 11/16/2026):
  // "reunion in Santa Fe, NM … renting a couple of houses", "bachelorette in
  // Nashville, TN … need an Airbnb", "wedding weekend in Orlando, FL … hotel
  // room block" were saved as NOT trips — town+state alone is the uncommitted
  // 'place-named' guess — so Where everyone stays never appeared. Lodging she
  // named, in a town she named, is her own statement. Never for a private home
  // (a sleepover at her house), and never the venue's own name ("…Hotel").
  const _tNoVenue = withoutVenueHotel([namedAt, venueAt, venuePhrase].filter(Boolean).reduce((acc, n) => acc.split(n).join(' '), t));
  // A named venue counts as the place too ("…at the Majestic Garden Hotel …
  // family staying overnight there" names no town, only the party hotel).
  const lodgingSaid = !home && (!!placeName || !!namedAt || !!venueAt)
    && /\bstay(?:ing|s)?\s+(?:overnight|the\s+night)\b|\bairbnbs?\b|\bvrbos?\b|\brentals?\b|\brent(?:ed|ing)?\s+(?:(?:an?|a\s+couple\s+of|some|two|three|a\s+few)\s+)?(?:big\s+)?(?:house|houses|home|homes|cabins?|condos?|villas?)\b|\b(?:room|hotel)\s+blocks?\b|\bhotels?\b|\bcabins?\b|\blodging\b/i.test(_tNoVenue);
  const isDestination = travelSaid || lodgingSaid
    || ((!!loc || !!awayPlace || !!spokenPlace || !!spokenCity) && placeAway);

  // Why it was decided, for the "· heard" chip and any later explanation. Never
  // a silent commit: the host still confirms via the toggle.
  // A NAMED PARK IS ITS OWN REASON. It is not the host's own travel wording
  // ('travel-language') and it is emphatically not the bare-city guess
  // ('place-named', which HostShellV2 ~1613 deliberately declines to commit) —
  // it is a published fact about a place nobody lives. Reported as itself so
  // the chip can say what was actually heard.
  const destinationBasis = !isDestination ? null
    : (landmark && !TRAVEL_STRONG.test(tTravel) && !area) ? 'landmark-named'
    : travelSaid ? 'travel-language'
    : lodgingSaid ? 'stay-language'
    : (homeCity ? 'place-differs-from-your-area' : 'place-named');

  // ── The two axes that actually pick the destination decisions ────────────
  // One boolean cannot separate a staycation from a fly-in wedding, yet it gates
  // the same four rows for both. What decides them is narrower:
  //   overnight -> lodging ("How are guests staying")
  //   mode      -> transport ("Are you providing group transport"), airport runs
  // Both are HINTS ONLY. They pre-select the intake questions; they never commit,
  // because a guess here silently adds or removes whole decisions. null means
  // "not heard" — the host answers, and their answer wins.

  // Mode, strictly from what was said. Never inferred from distance: we hold no
  // city coordinates (usCitiesFull is names only), so any mileage would be made up.
  const saidFly = /\bflights?\b|\b(?:fly|flies|flying|flew)\b|\bairports?\b|\blanding\b/i.test(tTravel);
  const saidDrive = /\bdriv(?:e|es|ing)\b|\broad\s+trip\b|\bcaravan\b|\bcarpool\b/i.test(tTravel);
  const travelMode = (saidFly && saidDrive) ? 'mixed' : saidFly ? 'fly' : saidDrive ? 'drive' : null;

  // "NIGHT" IS AN OVERNIGHT ONLY AS A DURATION (owner acceptance run, 11/5/2026).
  // A bare `\bnights?\b` matched the event's own name, so every game night, trivia
  // night and date night was planned as people sleeping over, and the chip said
  // "Staying overnight · heard" about something the host never said. A number or
  // quantifier before it ("two nights", "for the night"), or a sleepover word, is.
  //
  // Overnight. A multi-day span is the strongest honest signal there is — if the
  // plan runs across days, people are sleeping somewhere. Lodging words say it
  // outright. A staycation is local AND overnight, which is exactly the case the
  // single boolean could not express.
  // THE PARTY'S HOTEL IS NOT WHERE ANYONE SLEEPS (50-host run, 11/16/2026):
  // "…at Anaheim Majestic Garden Hotel" lit "Staying overnight" because the
  // venue's own name holds the word. The venue name she gave is read for stay
  // words without itself; "everyone staying at the hotel" still counts.
  const tStay = withoutVenueHotel([namedAt, venueAt, venuePhrase].filter(Boolean).reduce((acc, n) => acc.split(n).join(' '), t));
  const saidOvernight = /\bovernight\b|\b(?:\d+|one|two|three|four|five|six|seven|a\s+couple(?:\s+of)?|a\s+few|several|for\s+the)\s+nights?\b|\bsleep\s*overs?\b|\bslumber\s+part(?:y|ies)\b|\bstaycation\b|\bstay(?:ing|cation)?\s+over\b|\bhotels?\b|\bairbnb\b|\bvrbo\b|\brentals?\b|\blodging\b|\broom\s+block\b|\bcabins?\b/i.test(tStay);
  const overnight = (endDate || saidOvernight) ? true : null;
  // SAID beats DERIVED when both are true (2026-08-06). This read `endDate ?
  // 'multi-day-span' : 'said-so'`, so a host who wrote the word "overnight" AND
  // gave a span was recorded as having it inferred from her dates — the app
  // forgetting something she actually told it. The basis names where the fact
  // CAME from, and the strongest source wins.
  const overnightBasis = !overnight ? null : (saidOvernight ? 'said-so' : 'multi-day-span');

  // ── HOW LONG, NOT JUST WHETHER (2026-09-25) ──────────────────────
  //
  // Measured on the host's failing string and six variants: a span appeared
  // ONLY from explicit dates. Every natural duration phrase was discarded —
  //
  //   "5 nights in Anaheim"   → overnight: true, and nothing else
  //   "5 days in Anaheim"     → NOTHING, not even overnight
  //   "5-day trip to Anaheim" → NOTHING
  //   "weekend in Anaheim"    → NOTHING
  //   "Nov 12-16 2027"        → date + endDate ✓
  //
  // The whole multi-day system hangs off date+endDate (lib/dates spanNights),
  // and foodSpan uses it to say "sized for the main gathering, not all 5 days".
  // A host who says "5 nights" is telling us precisely that, and we threw it
  // away.
  //
  // NIGHTS IS THE STORED UNIT because that is what spanNights computes and what
  // lodging counts. "5 days" is four nights; "a long weekend" is deliberately
  // NOT guessed, because it means three nights to some hosts and two to others
  // and inventing one would put a wrong date on a plan.
  const nights = (() => {
    const explicit = t.match(/\b(\d{1,2})\s*(?:-|\s)?\s*nights?\b/i);
    if (explicit) return parseInt(explicit[1], 10);
    // A COUNTDOWN IS NOT A DURATION (2026-09-29). "party in 5 days" says WHEN,
    // and this read it as four nights. The date→endDate derivation above has
    // always guarded on `rel` for exactly this reason; the field did not,
    // which stayed invisible only because nothing read the field. It is read
    // now, so the guard has to be here too.
    //
    // The guard is on the DAY form alone, deliberately. Only "N days" is
    // ambiguous between a countdown and a length — nobody says "party in 5
    // nights", so "in 3 weeks, 2 nights at the cabin" keeps its two nights.
    const dayForm = rel ? null : t.match(/\b(\d{1,2})\s*(?:-|\s)?\s*days?\b/i);
    if (dayForm) {
      const d = parseInt(dayForm[1], 10);
      return d > 1 ? d - 1 : 0;     // 5 days is 4 nights
    }
    // "THURSDAY TO SUNDAY" IS THREE NIGHTS EVEN WITHOUT A START (11/21/2026,
    // aMultiDayTripIsHeardAtCreation). The weekday span block above only reads
    // an END off a start some stricter matcher earned, so with no start the
    // length was dropped too. The length is not ambiguous; which Thursday is,
    // and that stays unresolved — `datesToConfirm` asks for it.
    if (!date) {
      const ws = t.match(new RegExp(`\\b${_WD_SPAN}\\s*(?:to|through|thru|until|-|–|—)\\s*${_WD_SPAN}\\b`, 'i'));
      if (ws) {
        const add = (_dowOf(ws[2]) - _dowOf(ws[1]) + 7) % 7;
        if (_dowOf(ws[1]) >= 0 && _dowOf(ws[2]) >= 0 && add > 0) return add;
      }
    }
    // A plain "weekend" is two nights by near-universal use. "Long weekend" is
    // ambiguous and is left alone rather than guessed.
    if (/\blong\s+weekend\b/i.test(t)) return null;
    // "JULY 4TH WEEKEND" IS NOT JULY 4 PLUS TWO NIGHTS (11/21/2026). The day she
    // named sits somewhere inside the weekend — July 4, 2027 is a Sunday — so
    // counting two nights forward from it invents a span. The day stands as the
    // start she said; which days the weekend covers is asked.
    if (date && !endDate && SAID_DAY_WEEKEND.test(t)) return null;
    // "THIS/NEXT WEEKEND" NAMES A DATE (11/15/2026, nextWeekendIsWhenNotHowLong
    // .test.js): "Friendsgiving next weekend Saturday" saved two nights and the
    // $39 pass for a one-evening dinner. With no trip or stay wording it is when,
    // not how long; "girls trip next weekend" keeps its two nights.
    if (/\b(?:this|next|coming|following)\s+weekend\b/i.test(t) && !travelSaid && !saidOvernight && !/\b(?:trip|getaway|away)\b/i.test(t)) return null;
    if (/\bweekend\b/i.test(t)) return 2;
    return null;
  })();

  // ── A MULTI-DAY TRIP IS A TRIP (owner report 11/21/2026, "Multi day trip
  // not being picked up at creation") ──────────────────────────────────────
  // "trip to Nashville Dec 3 – Dec 6 for 8" and "12/3-12/6 Nashville trip"
  // heard both dates and no occasion, so "Put my plan together" never appeared
  // and the host was sent to an occasion list that does not lead with Group
  // Trip. The taxonomy refuses a bare "trip" on purpose (a business trip, a
  // field trip, a day trip are not this), and that refusal stands for a trip
  // with nothing else said. A trip the host says spans days — two dates, a
  // night count, a weekend — is a group trip, and only when nothing more
  // specific named the occasion ("bachelorette weekend" keeps its own; an
  // NYE trip over Dec 31 is the one exception, below).
  const _tripSaid = TRIP_WORD.test(t) && !NOT_A_GROUP_TRIP.test(t);
  // A weekend spans days too, even when which days is still owed ("July 4th
  // weekend trip to the lake", owner 11/22/2026: "dates first as the main ask").
  const _spanSaid = !!endDate || nights > 0 || /\bweekend\b/i.test(t);
  // ── A HOLIDAY INSIDE THE TRIP IS ITS NIGHT (owner ruling 11/22/2026: "trip
  // wins") ────────────────────────────────────────────────────────────────
  // "New Year's Eve trip to Nashville Dec 30 – Jan 2" was a one-night party
  // playbook laid over four days. A trip whose days include Dec 31 is a Group
  // Trip, and Dec 31 is the night of its celebration dinner, as she said it
  // (tripMeals.celebrationFieldsToPersist writes it). A party on the night
  // itself, or a trip that misses the 31st, keeps what it was.
  const _nyeNight = (() => {
    if (type !== "New Year's Eve Party" || !_tripSaid || !date) return null;
    const last = endDate || (nights > 0 ? (() => {
      const [y, m, d] = date.split('-').map(Number);
      const e = new Date(y, m - 1, d + nights, 12);
      return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;
    })() : null);
    if (!last) return null;
    const eve = `${date.slice(0, 4)}-12-31`;
    // Dec 31 must be a night of the trip: on or after the first day, before the last.
    return date <= eve && eve < last ? eve : null;
  })();
  // A TRIP WITH HER SPOUSE OR PARTNER, and no one else named, is a trip for two
  // (12/10/2026: "trip with my wife to Rome" named no type, and "weekend getaway
  // with my husband" fell to the group trip below). Only when no type was named
  // ("50th birthday trip with my husband" is a Birthday), only when nobody else
  // comes ("with my wife and kids", "with my wife's family" are not this), and
  // never a business, field or day trip (NOT_A_GROUP_TRIP).
  const _pairTrip = !type && !NOT_A_GROUP_TRIP.test(t)
    && /\b(?:trip|getaway|vacation|escape|weekend\s+away)\s+(?:away\s+)?with\s+(?:my|our)\s+(?:wife|husband|spouse|partner|fianc[eé]e?|girlfriend|boyfriend|significant\s+other)(?![a-z\u00e9])(?!['’]s)(?!\s*(?:,|and\b|&|\+|plus\b))/i.test(t);
  const _tripType = _pairTrip ? 'Couples Trip'
    : ((!type && _tripSaid && _spanSaid) || _nyeNight ? 'Group Trip' : null);
  // A PLAN FOR TWO, SAID FOR MORE THAN TWO (12/10/2026). "couples trip for 8" and
  // "two couples trip" name a trip of several couples; a plan declared for a pair
  // (`meta.audience: 'pair'`) says where more than two people go
  // (`meta.moreThanTwoGoTo`), and that is the plan it gets. Reads the declaration,
  // names no type. A count she gave (guests, N couples), or "N other couples" /
  // "another couple", is what says more than two.
  const _namedType = _tripType || type;
  const _pairPlan = _namedType ? ALL_PLAYBOOKS.find((pb) => pb && pb.type === _namedType && pb.meta && pb.meta.audience === 'pair') : null;
  const _moreThanTwo = (guests != null && guests > 2) || (guestPairs != null && guestPairs > 1)
    || /\b(?:(?:two|three|four|five|six|seven|eight|nine|ten)|(?:[2-9]|\d{2}))\s+(?:other\s+)?couples\b|\b(?:another|other)\s+couples?\b/i.test(t);
  const _pairOverflow = _pairPlan && _pairPlan.meta.moreThanTwoGoTo && _moreThanTwo ? _pairPlan.meta.moreThanTwoGoTo : null;
  const typeOut = _pairOverflow || _tripType || type;
  // The type the sentence named before routing moved it: the default event name
  // reads it (eventFromSentence) so the name does not keep the old plan's words.
  const typeRoutedFrom = _pairOverflow ? _namedType : null;
  const typeBasisOut = (_tripType || _pairOverflow) ? 'named' : typeBasis;

  // ── THE DAYS ARE OWED, NOT GUESSED ──────────────────────────────────────
  // True when the sentence clearly means more than one day and the last day
  // was not said: a night count with no end, "a long weekend", a trip type
  // with only a start. The creation flow writes it as `datesToConfirm` and the
  // reveal and Date & time ask for the range ("Which dates?") instead of
  // treating the event as one day. Never a span; never a date.
  const datesToConfirm = !endDate && !!(
    nights > 0
    || /\blong\s+weekend\b/i.test(t)
    || (date && SAID_DAY_WEEKEND.test(t))
    || _tripSaid
    || /^(?:Group Trip|Team Retreat|Wellness Retreat)$/.test(String(typeOut || ''))
  );

  // ── WHAT KIND OF ROOF, NOT JUST THAT THERE IS ONE (2026-09-25) ────────────
  //
  // Host: "If parser mentions an accommodation it should know. Airbnb Arbor
  // etc." The words were already half-read — `saidOvernight` above matches
  // airbnb/vrbo/hotel/cabin and sets `overnight: true`. It throws away WHICH,
  // and which is the part that decides something.
  //
  // `lodgingIntel.kitchenSignal` is three-valued (kitchen true / false / NOT
  // TOLD) and `foodSpanNote` branches hard on it: a rental with a kitchen keeps
  // the shopping list and says "the other meals are still yours to plan"; a
  // hotel withholds the list entirely, because a grocery list is not the plan
  // for a hotel stay. Today a host who types "airbnb" lands in NOT TOLD and
  // gets neither. That module's own comment names this hole: "a host who books
  // a hotel by phone and types the name reaches `kitchen === null`
  // permanently."
  //
  // NO SECOND SOURCE OF TRUTH. This emits a KIND, not a kitchen boolean. The
  // creation flow writes it to `foodChoices.dest_lodging`, which is the field
  // kitchenSignal already reads first and trusts most ("told beats inferred").
  // Deciding the kitchen here would put a second answer next to the one the
  // host can give on the lodging surface, and those two would drift.
  //
  // AMBIGUOUS WORDS ARE REFUSED, not guessed. "Suite" and "lodge" and "resort"
  // can each be either — plenty of suites have kitchenettes and plenty of
  // resorts are condos — and a wrong guess here silently withholds a shopping
  // list from a host who needs one. Only words that settle it appear below.
  const lodgingKind = (() => {
    // Rental platforms and dwelling words: a kitchen comes with the building.
    if (/\bairbnb\b|\bvrbo\b|\bhomeaway\b|\bhouse\s+rental\b|\brental\s+house\b|\bbeach\s+house\b|\blake\s+house\b|\bcabins?\b|\bvillas?\b|\bcondos?\b|\bcottages?\b/i.test(t)) return 'rental';
    // A room block IS a hotel — that is what a block is (lodgingIntel says so).
    if (/\bhotels?\b|\bmotels?\b|\broom\s+block\b/i.test(withoutVenueHotel(t))) return 'hotel';
    return null;
  })();

  // NO endDate IS DERIVED HERE, deliberately. The date block above ALREADY
  // turns a duration into an endDate whenever a start date resolved (see
  // "Duration form" there) — I wrote that derivation a second time before
  // reading far enough, which would have been two places computing one fact,
  // the exact defect this file's own comments warn about elsewhere.
  //
  // What was genuinely missing is the case with NO start day: "nov 2027 … 5
  // nights" has a month and no date, so that block cannot fire and the
  // duration was dropped on the floor. `nights` now carries it out of the
  // parser so the creation flow can apply it the moment a real date is picked.
  // Inventing a day from a month to make a span would be worse than waiting.

  // TIME OF DAY — the coarse word the host actually said. This used to be dropped entirely,
  // so "cookout in the afternoon" created an event with NO time signal at all, and the
  // grounded start-time default (which needs a bucket OR a forecast to propose from) had
  // nothing to work with — the one thing the host told us about WHEN was thrown away. This is
  // the BUCKET, never a clock: "afternoon", not "3:00 PM". eventWhen/startTime turn it into a
  // proposed hour later, which the host still owns. Order matters — check "late" and specific
  // words before the generic ones so "late morning" doesn't match "morning".
  const tFull = t;
  const timeOfDay = (() => {
    const t = startWords(tFull);
    if (/\blate night\b/i.test(t)) return 'late';
    if (/\bmorning\b|\bbrunch\b|\bam\b/i.test(t)) return 'morning';
    if (/\bafternoon\b|\bmidday\b|\bnoon\b/i.test(t)) return 'afternoon';
    if (/\bevening\b|\bsunset\b|\bdinner\b/i.test(t)) return 'evening';
    if (/\bnight\b|\bpm party\b/i.test(t)) return 'night';
    return null;
  })();

  // ── THE CLOCK SHE ACTUALLY SAID (2026-09-17) ─────────────────────────────
  // The bucket above is deliberately coarse, and the comment explaining why is
  // right: the app must never INVENT an hour. That was the 15:00 bug — a time
  // shown as fact and sent to a caterer that nobody chose (see lib/startTime.js).
  //
  // But "never invent" is not "never listen". startTime.js's own tier 2 is THE
  // HOST'S OWN WORD, and `startTimeIsConfirmed` exists precisely to separate a
  // time the host owns from a derived proposal. A host who types "Sunday at
  // 1pm" HAS decided; dropping it on the floor and then proposing an hour back
  // to her is the app ignoring the strongest signal it will ever get about when
  // the event starts. "BBQ at my brother's house today at 3pm" is already in
  // this file's own date comment as a real host sentence — the date was rescued
  // then, the "3pm" was not.
  //
  // So: extracted ONLY when said, never derived from the bucket, and always
  // with a basis the UI can be honest about — the same three-state treatment
  // overnightBasis and destinationBasis already get in this file.
  //   'said-exact'       — "1pm", "6:30 PM": the meridiem is on the page.
  //   'said-with-bucket' — "afternoon at 1": the host's own bucket disambiguates.
  //   'said-hour-only'   — "at 1" alone: the NUMBER is hers, the half of the day
  //                        is a reading of it, so it is marked as the weakest.
  const startTimeParsed = (() => {
    // A HOUSE NUMBER IS NOT A TIME (owner's Vida run, 11/5/2026). "at 12 Sample
    // Rd" read as 12:00 PM, said-with-bucket, and reached every guest's invite.
    // Street addresses are blanked out of the text this search reads: a house
    // number, one to three Capitalized words, then a street suffix. Names are
    // matched case-SENSITIVELY on purpose — that is what tells "at 7 Oak Lane"
    // (an address) from "at 7 at the lake" (a time); the time patterns below
    // stay case-insensitive. Only the time search sees the blanked copy.
    const tNoStreet = noStreet(tFull);
    const t = startWords(othersRangesOut(tNoStreet));
    // "at 1", "at 1:30", "at 1pm", "1:30pm", "kickoff at 1", "doors at 6:30".
    // Anchored on a preposition/cue or an explicit meridiem so it cannot eat a
    // guest count ("for 20"), a budget ("$3,000") or a date ("Aug 2").
    const m = t.match(/\b(?:at|from|starts?(?:\s+at)?|kick(?:s)?\s*off(?:\s+at)?|doors(?:\s+(?:at|open(?:\s+at)?))?)\s+(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m?\.?\b/i)
           || t.match(/\b(\d{1,2})(?::(\d{2}))\s*([ap])\.?m?\.?\b/i)
           || t.match(/\b(\d{1,2})\s*([ap])\.m?\.?\b/i)
           || t.match(/\b(\d{1,2})\s*([ap])m\b/i)
           || t.match(/\b(?:at|from|starts?(?:\s+at)?|kick(?:s)?\s*off(?:\s+at)?|doors(?:\s+(?:at|open(?:\s+at)?))?)\s+(\d{1,2})(?::(\d{2}))?\b(?!\s*(?:guests?|people|ppl|folks))/i);
    // NOON AND MIDNIGHT ARE EXACT TIMES. Found by the same sweep: "at noon"
    // produced startTime null and timeOfDay "afternoon" — the host named an
    // exact hour and the app downgraded it to a vague part of the day, then
    // asked them for the time it had just been told. "Half past six" is here for
    // the same reason: it is a stated clock time, not a hedge.
    const wordTime = t.match(/\b(?:at\s+)?(noon|midday|midnight)\b/i);
    if (wordTime) {
      const w = wordTime[1].toLowerCase();
      return { startTime: w === 'midnight' ? '12:00 AM' : '12:00 PM', startTimeBasis: 'said-exact' };
    }
    // The hour after "half past" is a WORD at least as often as a digit — the
    // first version of this only read digits and missed the phrasing it was
    // written for.
    const _HOURWORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
      seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    // THE MERIDIEM IS OPTIONAL HERE, and the first version wrongly required it.
    // "dinner at 6:30" already resolves to 6:30 PM through the grading below —
    // the word "dinner" supplies the bucket — so refusing "dinner at half past
    // six" in the same sentence was inconsistent rather than careful. It feeds
    // the shared grading instead of returning its own verdict, so it is read
    // exactly as the digit form beside it would be, basis and all.
    const halfPast = t.match(
      /\b(?:at\s+)?half\s+past\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*([ap])?\.?m?\.?\b/i);
    let forced = null;
    // A TIME RANGE STARTS AT ITS FIRST TIME (run 2, R2-1): "from 2-6pm" saved
    // 6:00 PM — the end — as the start, and it reached the invite. Read only when
    // the range ENDS in am/pm, so a count or an age span is never a time. The
    // start takes its own meridiem, else the end's — unless that would put it
    // after the end ("11-2pm" is 11 AM).
    const range = othersRangesOut(tNoStreet).match(RANGE_TIME);
    if (range) {
      const sh = parseInt(range[1], 10); const eh = parseInt(range[4], 10);
      const endMer = range[6].toLowerCase();
      let sMer = (range[3] || '').toLowerCase();
      if (!sMer) sMer = (endMer === 'p' && sh !== 12 && eh !== 12 && sh > eh) ? 'a' : endMer;
      if (sh >= 1 && sh <= 12) forced = { h: sh, min: range[2] ? parseInt(range[2], 10) : 0, mer: sMer };
    }
    if (halfPast && !forced) {
      const raw = halfPast[1].toLowerCase();
      const hh = /^\d+$/.test(raw) ? parseInt(raw, 10) : _HOURWORD[raw];
      if (hh) forced = { h: hh, min: 30, mer: (halfPast[2] || '').toLowerCase() };
    }
    if (!m && !forced) return null;
    // The meridiem is whichever capture group came back as a/p — the shapes
    // above put it in different slots, so find it rather than index blindly.
    const groups = m ? m.slice(1).filter((g) => g != null) : [];
    const mer = forced ? forced.mer : (groups.find((g) => /^[ap]$/i.test(g)) || '').toLowerCase();
    const nums = groups.filter((g) => /^\d+$/.test(g));
    let h = forced ? forced.h : parseInt(nums[0], 10);
    const min = forced ? forced.min : (nums.length > 1 ? parseInt(nums[1], 10) : 0);
    if (!(h >= 1 && h <= 24) || !(min >= 0 && min <= 59)) return null;
    let basis;
    if (mer) {
      if (mer === 'p' && h < 12) h += 12;
      if (mer === 'a' && h === 12) h = 0;
      basis = 'said-exact';
    } else if (h > 12) {
      basis = 'said-exact';                         // 24-hour clock needs no reading
    } else if (timeOfDay === 'afternoon' || timeOfDay === 'evening' || timeOfDay === 'night' || timeOfDay === 'late') {
      if (h < 12) h += 12;
      basis = 'said-with-bucket';
    } else if (timeOfDay === 'morning') {
      basis = 'said-with-bucket';
    } else {
      // No meridiem, no bucket. A gathering at "1" is 1 PM, not 1 AM — but that
      // is a READING, so it says so rather than passing as something she typed.
      if (h >= 1 && h <= 6) h += 12;
      basis = 'said-hour-only';
    }
    if (h === 24) h = 0;
    const h12 = h % 12 || 12;
    return { startTime: `${h12}:${String(min).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`, startTimeBasis: basis };
  })();

  // THE END SHE SAID (batch 4, W8): a range's last time, or "until / ends at …". Saved only when the half of the day is
  // hers, or follows from the start she gave: with no start, nothing is saved.
  const endTime = (() => {
    // An end with no start of hers stays as said, listed as not used (GAPS4 #1).
    const from = parseClock(startTimeParsed && startTimeParsed.startTime);
    if (from == null) return null;
    const s = clockWords(noStreet(t));
    // Of her ranges, the one that ends latest after the start ("ceremony 4 to 5pm, reception 6 to 11pm").
    const ends = herRanges(s).map((m) => clock24(`${m[4]}:${m[5] || '00'} ${m[6].toUpperCase()}M`)).filter(Boolean);
    const after = (x) => (parseClock(x) - from + 1440) % 1440;
    if (ends.length) return ends.reduce((a, b) => (after(b) > after(a) ? b : a));
    for (const m of s.matchAll(END_TIME)) {
      if (/^(?:st|nd|rd|th|\s*(?:days?|weeks?|months?|years?|guests?|people)\b)/i.test(s.slice(m.index + m[0].length))) continue;
      if (!partys(s, m.index)) continue;
      const said = /(noon|midday|midnight|(\d{1,2})(?::(\d{2}))?(?:\s*([ap])\.?m\b\.?)?)$/i.exec(m[0]);
      if (/^midnight$/i.test(said[1])) return '00:00';
      if (/^(?:noon|midday)$/i.test(said[1])) return '12:00';
      const h = Number(said[2]); const min = said[3] || '00';
      if (said[4]) { const at = clock24(`${h}:${min} ${said[4].toUpperCase()}M`); if (at) return at; continue; }
      if (h > 12 && said[3]) { const at = clock24(`${h}:${min}`); if (at) return at; continue; }
      if (h < 1 || h > 12) continue;
      const am = (h % 12) * 60 + Number(min);
      const at = [am, am + 720].find((x) => x > from) ?? am;   // the first such time after the start
      return clock24(`${Math.floor(at / 60)}:${min}`) || null;
    }
    return null;
  })();

  // ── Secondary type — a DUAL / compound event ("retirement AND 50th birthday") ─
  // The primary `type` is the resolved one; if the text clearly names a SECOND
  // occasion, carry it so the caller can build a compound event instead of silently
  // dropping half of it. A "Nth birthday/anniversary" milestone names that type even
  // on its own. Only ever a type the host actually said — never invented.
  let secondaryType = null;
  if (type) {
    // A SECOND OCCASION IS JOINED, NOT ADJACENT (2026-08-17). This was bare
    // substring inclusion, so "retirement dinner for 30" matched Dinner Party as
    // a second occasion and the reveal named the event "My Retirement & Dinner"
    // — the FIRST thing a new host reads about their own event, and wrong.
    // "dinner" there is a descriptor of the retirement, not a second party.
    //
    // This block's own comment already states the rule: fire only when the text
    // "clearly names a SECOND occasion". A conjunction is what makes it clear —
    // "retirement AND 50th birthday" is two, "retirement dinner" is one. Adjacency
    // never was evidence, so the match now requires a joiner between the two.
    const lower = t.toLowerCase();
    // ── AND A COMMA IS NOT A CONJUNCTION (2026-10-06) ──────────────────
    // The list above used to read `and | & | + | , | plus | slash | /`. The
    // comment four lines up states the rule in English — "A conjunction is
    // what makes it clear" — and a comma is not one, nor is a slash. The two
    // members that were not conjunctions were exactly the two this rule's
    // gate never exercised, so the class the 2026-08-17 fix closed reopened
    // through the one character nobody tested.
    //
    // It cost the Santa Fe 80th its name. "...for 3 nights, dinner at an
    // adobe courtyard" matched `, dinner`, and "Mom's 80th Birthday & Dinner"
    // was stamped on the header of every screen after the reveal — the first
    // thing a host reads about their own event, and wrong, which is verbatim
    // the harm the original fix was written to stop.
    //
    // The intake asks for exactly this shape: "Say it like you'd text a
    // friend" invites run-on prose, where a comma is a clause separator and
    // nothing else.
    //
    // UNDER-REPORTING IS THE SAFE DIRECTION HERE, and it is a choice. A host
    // who genuinely means two occasions can write "and", which this still
    // honours. Losing a second occasion drops a signal; inventing one puts a
    // party the host is not throwing into the NAME of the one they are.
    //
    // THE LIST IS THE RULE — the comment cannot be. Any addition here is a
    // new way to name a second occasion and needs its own case in
    // dualEventNeedsAJoiner.test.js, which now covers both positions.
    const JOINED = (key) => new RegExp(
      '(?:\\band\\b|&|\\+|\\bplus\\b)\\s*(?:a\\s+|an\\s+|the\\s+)?' + key
      + '|' + key + '\\s*(?:\\band\\b|&|\\+|\\bplus\\b)', 'i').test(lower);
    const mentioned = HOST_TYPES.filter((ht) => {
      const key = ht.toLowerCase().replace(' party', '');
      return key.length > 3 && lower.includes(key) && JOINED(key);
    });
    // ── AND THE MILESTONE PATH NEVER ASKED FOR A JOINER AT ALL ─────────
    // Removing the comma above was not enough, and the tests found it: with
    // `,` and `/` gone, "birthday, graduation" STILL named a second occasion,
    // because this line adds its answer to `others` directly and the joiner
    // rule never ran on it. So the whole requirement could be bypassed by the
    // bare word "birthday" — a hole wider than the comma, and one the gate
    // could not see because every case in it says "50th birthday", which
    // reaches `others` through here rather than through JOINED.
    // It is the same rule and it applies the same way: a milestone is a
    // SECOND occasion only when something joins it to the first. "retirement
    // and 50th birthday" is two and still resolves; "retirement 50th
    // birthday" and "birthday, graduation" are one apiece.
    // The joiner is tested against the PHRASE as written, not the bare noun.
    // First cut asked `JOINED('birthday')`, which requires the joiner adjacent
    // to the key — so "retirement and 50th birthday", the one dual case this
    // file exists to protect, went red because "50th " sits in between. The
    // ordinal is part of the phrase and has to be matched with it.
    const msOrdinal = t.match(/\b(\d{1,3}(?:st|nd|rd|th)\s+(?:birthday|anniversary))\b/i);
    const milestoneWord = msOrdinal
      ? (/birthday/i.test(msOrdinal[1]) ? 'Birthday' : 'Anniversary')
      : (/\bbirthday\b/i.test(t) ? 'Birthday' : null);
    const milestonePhrase = msOrdinal ? msOrdinal[1].toLowerCase() : 'birthday';
    const milestoneType = (milestoneWord && JOINED(milestonePhrase)) ? milestoneWord : null;
    const others = [...new Set([...mentioned, ...(milestoneType ? [milestoneType] : [])])]
      .filter((x) => x && x !== type && HOST_TYPES.includes(x));
    if (others.length) secondaryType = others[0];
  }

  // ── Theme ("black and gold theme", "theme is X", "X-themed") ─────────────────
  // A real signal the host said; carried so the caller can seed the event's theme
  // instead of dropping it. Captured as the raw phrase, never invented.
  let theme = null;
  let themeBasis = null;
  const thm = t.match(/\b([a-z][a-z\s&/-]{1,28}?)[- ]themed?\b/i)
    || t.match(/\btheme\s*(?:is|:)?\s*([a-z][a-z\s&/-]{1,28}?)(?:[,.]|$)/i);
  if (thm && thm[1]) {
    // ONLY THE THEME WORDS (owner, 11/21/2026). The lazy capture starts at the
    // earliest word that reaches "theme", so "…8 kids with a neon glow theme"
    // stored "kids with a neon glow" and the masthead printed "budget and a neon
    // glow". What she named is what follows the last filler word. "and" is not
    // one: "black and gold" is a palette.
    const raw = thm[1].trim().replace(/\s+/g, ' ')
      .split(/\b(?:with|a|an|the|for|of|in|at|on|to|including|party|budget|plus|kids?|children|guests?|people)\b/i)
      .pop().trim();
    if (raw && !/^the$/i.test(raw)) { theme = raw; themeBasis = 'stated'; }
  }

  // ── A COLOUR PAIR IS A THEME, SAID THE COMMONEST WAY ────────────────────
  //
  // MEASURED 2026-10-18: "black and gold theme" → theme "black and gold";
  // "black and gold" → NULL, with both words reported to the host under
  // "Didn't make it into the plan". She said the same thing twice as far as
  // she is concerned, and the way most people say it was the way that failed.
  //
  // NARROW ON PURPOSE, because a colour word in a sentence is not a decision:
  //   · TWO OR MORE colours. "gold" alone is a word; a palette has a pairing.
  //   · The run must be colours and separators and NOTHING else, so
  //     "black tie optional" (a dress code) and "red velvet cake" (a cake)
  //     are not palettes.
  //   · A closed vocabulary. No part of this infers a colour it has not been
  //     given a name for.
  //
  // Recorded as `themeBasis: 'colors'`, weaker than the host using the word,
  // and kept distinguishable rather than flattened — the same provenance
  // discipline as typeBasis and destinationBasis.
  if (!theme) {
    const C = 'black|white|gold|silver|ivory|cream|champagne|blush|rose|pink|red|burgundy'
      + '|maroon|coral|peach|orange|amber|yellow|mustard|green|emerald|sage|mint|olive'
      + '|teal|aqua|turquoise|blue|navy|cobalt|lavender|lilac|plum|violet|purple'
      + '|brown|copper|bronze|tan|beige|taupe|grey|gray|charcoal|slate';
    const pair = t.match(new RegExp(
      `\\b((?:${C})(?:\\s*(?:,|&|/|and)\\s*(?:${C}))+)\\b`, 'i'));
    if (pair && pair[1]) {
      theme = pair[1].trim().replace(/\s+/g, ' ');
      themeBasis = 'colors';
    }
  }

  // ── Per-person money — "$200 a person", "per head", "each", "pp" ─────────────
  // The amount the host typed is per-guest, not the total; multiply by the parsed
  // count so budget means what they meant (host report 2026-07-27: "$200 a person
  // for the rental house" for 10 people parsed as a $200 TOTAL budget).
  if (budget != null && guests
    && /^\s*(?:(?:a|per)\s+(?:person|head|guest|adult)|each\b|pp\b)/i.test(t.slice(bm.index + bm[0].length))) {
    budget = budget * guests;
  }

  // ── Rented roof — Airbnb/VRBO/cabin/lake house is a VENUE, not home ──────────
  // venueKind '' reads as UNANSWERED downstream (venueFor, 12/20/2026: never
  // assumed home); a destination rental is a venue, and 'venue' is the consumed vocabulary.
  const lodging = /\b(airbnb|vrbo|lake\s*house|beach\s*house|cabin|rental\s+(?:house|home|condo)|rent(?:ed|ing)?\s+(?:an?\s+)?(?:airbnb|vrbo|house|cabin|condo))\b/i.test(t);

  // ── THE HOST ANSWERED A QUESTION THE APP WAS GOING TO ASK ──────────────────
  //
  // "…and the altitude is hard on her" went into DIDN'T MAKE IT INTO THE PLAN,
  // under the line "the plan won't know about them", while `dest_health` —
  // "Any guests with heart or lung conditions?" — sat three taps away, authored
  // for exactly this, CDC-grounded, with a pacing task gated behind a Yes.
  // Not a missing capability: a wired engine with its intake disconnected.
  //
  // WHAT THIS WILL NOT READ, and each line is a rule somebody can check:
  //
  //   AGE. `dest_health`'s own authoring comment records that the
  //   meta-analysis behind it found NO age link to altitude illness — heart
  //   and lung health is what predicts who struggles. "80th" is not evidence
  //   and must never reach this field.
  //
  //   A MOBILITY AID. A walker is not a cardiopulmonary condition, and it
  //   still never reaches THIS field.
  //
  //   UPDATED 2026-10-18 (Sprint 0 P1-2): the reason given here was "no slot
  //   exists for it and inventing one would be the worse error." A slot now
  //   exists — `accessNeeds`, written at the creation seam by
  //   `heardAccessNeeds` in lib/accessNeeds.js — so "she uses a walker" is no
  //   longer in the disclosure block. It resolves to a STEP-FREE REQUIREMENT,
  //   which is a statement about a route and a seat, and never to a condition.
  //   Deliberately not routed here: this field answers "does altitude or a
  //   heart/lung problem put someone at risk", and a walker is not evidence of
  //   either. Two different questions, two slots, neither borrowing the
  //   other's meaning.
  //
  //   ALTITUDE AS SCENERY. "the altitude is beautiful", "we love the thin
  //   mountain air" — the clause has to say someone finds it HARD, not that a
  //   mountain exists. The difficulty word is what is being matched, not the
  //   noun.
  //
  // It carries the host's own words rather than a boolean, because the
  // recommendation this feeds has to quote them back as its reason. A
  // proposal that cannot say why it was made is the thing this repo spends
  // most of its gates refusing.
  const healthNoted = (() => {
    const HARD = '(?:hard|rough|tough|difficult|a\\s+struggle|bothers?|gets\\s+to|does\\s+not\\s+agree\\s+with|doesn.t\\s+agree\\s+with|affects?)';
    const SUBJ = '(?:the\\s+)?(?:altitude|elevation|thin\\s+air|high\\s+altitude)';
    const pats = [
      // "the altitude is hard on her" / "elevation bothers him"
      new RegExp(`${SUBJ}\\s+(?:is\\s+|are\\s+|really\\s+)?${HARD}\\b[^.,;]*`, 'i'),
      // "she struggles with the altitude" / "he has trouble with elevation"
      new RegExp(`\\b\\w+\\s+(?:struggles?|has\\s+trouble|has\\s+a\\s+hard\\s+time)\\s+(?:with\\s+)?${SUBJ}[^.,;]*`, 'i'),
      // An explicitly named cardiopulmonary condition — the thing the question
      // is actually about, however it is phrased.
      new RegExp('[^.,;]*\\b(?:heart\\s+(?:condition|problem|trouble)|lung\\s+(?:condition|problem)|copd|emphysema|asthma|on\\s+oxygen|breathing\\s+(?:problem|trouble|issues?))\\b[^.,;]*', 'i'),
    ];
    for (const re of pats) {
      const m = t.match(re);
      if (m && m[0]) return { yes: true, quote: m[0].trim().replace(/^(?:and|but)\s+/i, '') };
    }
    return null;
  })();

  // ── "<Name> is hosting" NAMES THE HOST (owner acceptance run, 11/5/2026) ──
  // "Vida is hosting a girls' game night…" saved as "My Game Night" with no host
  // anywhere and nothing disclosed. A host is not an honoree — nobody is being
  // celebrated — so this is its own field, and only a capitalized name at the
  // very start of the sentence counts, never a pronoun or "This".
  // A Friendsgiving celebrates nobody, so "Marcus's Friendsgiving" names whose
  // table it is: the host (50-host run, 11/16/2026; NOT_WHO keeps it from
  // becoming an honoree).
  const hostName = (() => {
    const m = t.match(/^\s*([A-Z][a-z'’\-]{1,20})\s+(?:is|will\s+be)\s+(?:hosting|throwing|having)\b/)
      || t.match(/\b([A-Z][a-z\-]{1,20})[’']s\s+friends\s*giving\b/i);
    if (!m) return null;
    return /^(?:this|that|it|he|she|we|they|there|who|everyone|someone|my|our)$/i.test(m[1]) ? null : m[1];
  })();

  // Kept only when it is after the party's day; then it is used, not "set aside".
  const rainKept = () => {
    if (!rainSaid || !date || !(rainSaid > date)) return {};
    setAside.splice(rainAt, 1);
    return { rainDate: rainSaid };
  };

  return {
    hostName,
    // The second place she named ("…then reception at Ruby Hall"): the first stays the venue.
    secondPlace: _secondPlace(t),
    // The day she named that has no plan yet ('' when none): said back to her, never swapped for another party.
    // An anniversary that is not a couple's is said back in her words.
    noPlanFor: !typeOut && _noPlan.length ? (_noPlan[0][1] === 'anniversary' ? _noPlan[0][0].exec(tType)[0].toLowerCase() : _noPlan[0][1]) : '',
    type: typeOut, typeRoutedFrom, typeBasis: typeBasisOut, typeHeard, secondaryType, theme, themeBasis, guests, guestPairs, budget, moneyAsk, setAside, ...rainKept(), date, dateBasis, weekdayClash, impossibleDate, endDate, datesToConfirm, monthYear, milestone, nights, lodgingKind,
    // The trip's night the host named by its holiday, and that holiday (null when none).
    celebrationNight: _nyeNight, celebrationOccasion: _nyeNight ? 'New Year’s Eve' : null,
    isDestination, destinationBasis, travelMode, overnight, overnightBasis, timeOfDay,
    healthNoted,
    startTime: startTimeParsed ? startTimeParsed.startTime : null,
    startTimeBasis: startTimeParsed ? startTimeParsed.startTimeBasis : null,
    endTime,
    venueAddress: venueAddress || null,
    venueZip: venueZip || null,
    honoree: (hm && hm[1]) || (mourned && mourned.person) || null,
    // A NAMED ROOM IS A BOOKED VENUE. The church-hall/VFW/rec-center forms added
    // 2026-09-23 produced a venue NAME with an empty venueKind, so the shell
    // kept treating a booked hall as "no venue yet" — the exact lane this field
    // exists to switch. A phrase carrying my/our is still a home.
    venueKind: home || /\bmy|our\b/i.test(venuePhrase) ? 'home'
      : (lodging || venueAt || venuePhrase || atPossessive || namedAt ? 'venue' : ''),
    // The NAME does not carry its street (11/15/2026, atSomeonesIsAPlace): "at
    // Vida's - 120 Maple Ave, Pasadena" kept "Vida's - 120 Maple Ave" while the
    // street was already in venueAddress. Strip only that exact street.
    venue: venuePhrase || (venueAt && venueAddress
      ? (venueAt.replace(new RegExp('\\s*[-–—,]\\s*' + venueAddress.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), '').trim() || venueAt)
      : venueAt) || (home ? (/backyard/i.test(t) ? 'Backyard' : 'Home') : (atPossessive || namedAt || (area ? area.label : ''))),
    // Order is strongest-first: a said "City, ST" or ZIP, then a curated
    // vacation area's real hub town, then a named landmark's published city
    // (it carries a real state, so it outranks the next one), then the bare
    // town she named — which carries NO state, because none was said
    // (resolveSpokenCity, cityText.js).
    //
    // ONE EXCEPTION, added 2026-09-27: a CITY NICKNAME ("vegas", "philly",
    // "NYC", "NOLA") carries a real state out of resolveSpokenCity, because a
    // nickname admitted to that table names exactly one city nationally and the
    // state is part of what the word means — see CITY_NICKNAMES in cityText.js
    // for the inclusion rule and the rows it rejects. A bare real city name
    // still carries state null, unchanged; `spokenCity.state` is simply null in
    // that case, so this reads it rather than hard-coding the old null.
    venueCity: loc ? (loc.zip || loc.city)
      : (area ? area.hubTown : (landmark ? landmark.city : (spokenCity ? spokenCity.city : (intl ? intl.city : null)))),
    venueCountry: intl ? intl.country : null,
    venueState: loc ? (loc.state || null)
      : (area ? area.state : (landmark ? landmark.state : (spokenCity ? (spokenCity.state || null) : stateOnly))),
    vacationArea: area ? area.id : null,
    // "No kids." / "adults only" → the invite policy InviteV2 + doItForMe already
    // consume; never invented — only when the host said it.
    // Widened 2026-09-23 by the field sweep: "21 and up" and "grown folks only"
    // are how an adults-only event is actually announced, and "kid friendly"
    // without the hyphen missed a rule written only for the hyphenated form.
    kidsPolicy: /\bno\s+(?:kids|children|littles)\b|\badults?[\s-]only\b|\b21\s*(?:\+|and\s+(?:up|over))\b|\bgrown\s*folks?\s+only\b/i.test(t) ? 'adults_only'
      : /\bkids?\s+(?:are\s+)?welcome\b|\bfamily[\s-]?friendly\b|\bkid[\s-]?friendly\b|\bbring\s+(?:the\s+)?(?:kids|children|littles|whole\s+family)\b/i.test(t) ? 'kids_welcome' : null,
  };
}

// ─── WHAT THE APP DID NOT USE ───────────────────────────────────────────────
//
// Found driving an 80th birthday from the cold open, 2026-09-23. The host typed:
//
//   "Mom's 80th birthday party on June 14 2027, about 45 people, at the church
//    hall in Baltimore, sit-down lunch, she uses a walker"
//
// and THREE of those facts vanished without a word: the walker, the sit-down
// lunch, and the church hall. Not misparsed — dropped in silence. For an 80th
// birthday, mobility is the constraint that decides venue access, seating and
// where the cake table goes, and the plan never mentioned it.
//
// The fix is NOT a walker parser. Adding one extractor leaves the next dropped
// fact just as silent. The fix is for the app to say what it did not use, so
// the host can carry it themselves instead of assuming the app has it.
//
// ── HOW "DID NOT USE" IS DECIDED: EXACTLY, NOT BY GUESSING ──────────────────
//
// Re-parse the sentence with one clause removed. If all 25 fields come back
// IDENTICAL, that clause provably contributed nothing — no heuristic about
// which words "look like" a venue, no keyword list to fall behind the parser.
// It is the parser's own behaviour used as the measurement.
//
// This matters because an over-eager version of this feature would be worse
// than the bug: telling a host "I didn't catch 'about 45 people'" when it did
// would destroy the trust the disclosure exists to protect.
// A comma inside "$6,000" is not a break.
const _CLAUSE_SPLIT = /\s*(?:,(?!\d{3}(?!\d))|\band\b|;)\s*/i;

// Words that carry no meaning alone, so a phrase made only of them is noise
// rather than a fact we dropped.
const _FILLER = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'at', 'with',
  'is', 'are', 'be', 'it', 'we', 'i', 'my', 'our', 'us', 'plus', 'also',
]);

/**
 * The clauses the parser did NOT use — what to tell the host it ignored.
 *
 * ── IT WENT SILENT EXACTLY WHEN A HOST TYPED NATURALLY (2026-09-25) ─────────
 *
 * Host-reported string: "50th birthday nov 2027 8 couples 5 nights Disneyland
 * 2 excursions airbnb accomodations". This returned [] — a clean bill of
 * health — while the parser had dropped five facts on the floor.
 *
 * The cause was one line. Clauses were split on commas, "and" or semicolons;
 * that sentence has none of them, so it was ONE clause and the function bailed
 * at "nothing to compare against". Add commas to the identical words and it
 * correctly reported ["8 couples","5 nights","Disneyland","2 excursions"]. The
 * self-knowledge was intact and gated on punctuation the host never typed.
 *
 * WHY THIS MATTERS MORE THAN THE PARSE ITSELF. A reference scan of Google
 * Maps, Airbnb, TripIt, Joy, Evite and Punchbowl (9/25/2026) found that NO
 * leader extracts a place from a sentence either — Google Maps typed with this
 * exact sentence returns zero predictions. What every leader does instead is
 * refuse OUT LOUD and name a recovery: "Add a missing place to Google Maps",
 * Joy's "add it to Google Maps first, then come back", TripIt emailing you
 * that it could not read your forward. Refusing is not the failure. Refusing
 * silently is, and that is what we shipped.
 *
 * THE FALLBACK IS PER-WORD, not a smarter sentence splitter. Removing one word
 * and re-parsing asks the only question that matters — did this word change
 * what we understood — and needs no grammar. Adjacent unused words are merged
 * back into phrases so the host reads "2 excursions", not "2" and "excursions".
 * Short strings only, so N re-parses is cheap.
 */
// A REGION SHE NAMED IS NEVER SWALLOWED (gold run, GOLD-01, 11/5/2026). "…about
// 75 guests in the Maryland/DC area…" was absorbed: its clause also carried the
// guest count, so the clause test saw it as used, while the plan held no place.
// A region spans states and is not guessed into one; when the plan ended up with
// no town and no state, the phrase itself is reported as not applied.
export function unusedClauses(text, opts = {}) {
  const raw = _unusedClausesCore(text, opts);
  let p = null;
  try { p = parseSmartEventText(text, opts); } catch { return raw; }
  if (!p) return raw;
  // The weekday she is being asked about was heard: a phrase that is only that weekday, with its part of the day or a
  // "which", is not listed (12/25/2026).
  const asked = p.weekdayClash && p.weekdayClash.said.slice(0, 3).toLowerCase();
  const isAsked = (w) => w.startsWith(asked) && new RegExp(`^(?:${DAY_WORDS})$`).test(w);
  const beside = new RegExp(`^(?:${PARTS_OF_DAY}|which)$`);
  const kept = asked ? raw.filter((c) => {
    const words = String(c).toLowerCase().split(/[^a-z']+/).filter((w) => w && !_FILLER.has(w));
    return !words.some(isAsked) || words.some((w) => !isAsked(w) && !beside.test(w));
  }) : raw;
  const out = [...kept];
  // What the parser set aside on purpose is listed even when its clause also carried something used.
  for (const phrase of p.setAside || []) {
    const low = phrase.toLowerCase();
    if (out.some((c) => String(c).toLowerCase().includes(low))) continue;
    // A piece of the phrase the clause test listed by itself says nothing more.
    for (let i = out.length - 1; i >= 0; i -= 1) if (low.includes(String(out[i]).toLowerCase())) out.splice(i, 1);
    out.push(phrase);
  }
  const said = (phrase) => out.some((c) => String(c).toLowerCase().includes(phrase.replace(/^(?:the|at)\s+/, '').toLowerCase()));
  const m = String(text || '').match(/\bin\s+(the\s+[A-Z][\w.]*(?:\s*[/&]\s*[A-Z][\w.]*)*\s+area)\b/);
  if (m && !p.venueCity && !p.venueState) {
    const phrase = m[1].replace(/^the\s+/, 'the ');
    if (!said(phrase)) out.push(phrase);
  }
  // A PHRASE INSIDE A USED CLAUSE (audit lane B, 11/22/2026). The clause test
  // above judges whole clauses, so a clause that gave anything hid everything
  // else in it. This asks the same differential question of one phrase:
  // remove it, and did anything creation derives change?
  const tx = String(text || '');
  const derive = _deriver(opts);
  const fullDerived = JSON.stringify(derive(tx));
  const unusedAt = (index, length) => {
    const without = (tx.slice(0, index) + tx.slice(index + length)).replace(/\s{2,}/g, ' ').trim();
    return JSON.stringify(derive(without)) === fullDerived;
  };
  // A PLACE SHE NAMED IS NEVER SWALLOWED EITHER (run 2, R2-6): "…next friday
  // at chuck e cheese, like 20 kids" kept no place, and its clause counted as
  // used because the date beside it was read — so nothing said so, and the plan
  // asked "Where is the event?". Venue NAMES stay strict (capitalized or a
  // City, ST); when the plan ended up with no place at all, an "at …" phrase
  // she wrote is reported as not applied. Times, home and relatives are not places.
  const at = String(text || '').match(/\bat\s+((?!(?:home|my|our|his|her|their|the house|night|noon|midnight|dusk|sunset|sunrise|least|most|once|all|first|last|about|around|\d))[a-z][a-z'’&.-]*(?:\s+[a-z][a-z'’&.-]*){0,4}?)(?=\s*(?:[,.;!]|$|\s(?:on|for|with|this|next|from|at|in|by|and|around|about)\b))/i);
  // A town is not a venue (audit lane B, 11/22/2026): "at a restaurant in
  // Atlanta" kept Atlanta and lost the restaurant without a word. With a town,
  // the phrase is reported only when nothing creation derives read it.
  if (at && !p.venue && !p.venueAddress && !p.venueKind && !said('at ' + at[1])
    // A hotel or restaurant with no name is listed for a day of mourning even when a town read with it (review of audit 2.1).
    && (!p.venueCity || unusedAt(at.index, at[0].length) || (/^an? (?:hotel|restaurant)$/i.test(at[1]) && !!mourningPlan(p)))) out.push('at ' + at[1]);
  // A WEEKDAY, "THIS/NEXT WEEKEND" OR A MONTH THE PLAN COULD NOT APPLY: a bare
  // weekday is the next one since the owner ruling of 11/22/2026, so what is
  // left is "a Saturday next September" or "reunion in June" — no date set, and
  // nothing said so. Reported only when the plan has no date and the word
  // changed nothing.
  if (!p.date) {
    const re = new RegExp('\\b(?:(?:this|next|coming)\\s+weekend|((?:sun|mon|tues|wednes|thurs|fri|satur)day)(?:\\s+(?:night|morning|afternoon|evening))?'
      + '|(?:(?:the\\s+)?(?:first|last|second|third|fourth)\\s+weekend\\s+)?(?:(?:in|of|during)\\s+)?(?:early\\s+|late\\s+|mid-?\\s*)?((?:jan|febr)uary|march|april|june|july|august|september|october|november|december))\\b', 'gi');
    for (const m of tx.matchAll(re)) {
      const word = m[1] || m[2] || m[0];
      const index = m.index + m[0].lastIndexOf(word);
      if (unusedAt(index, word.length) && !said(m[0])) out.push(m[0]);
    }
  }
  return out;
}

// Everything creation derives from a sentence: the parse plus the seam readers
// the caller passes (see the note in _unusedClausesCore). Shared by the clause
// test and the phrase checks in unusedClauses, so both ask the same question.
function _deriver(opts = {}) {
  const alsoDerives = Array.isArray(opts.alsoDerives) ? opts.alsoDerives.filter((f) => typeof f === 'function') : [];
  return (s) => {
    let p;
    // The which-day question is asked, not derived: it is left out, so it cannot change what counts as read.
    try { const { weekdayClash: _asked, setAside: _set, ...rest } = parseSmartEventText(s, opts); p = rest; } catch { return null; }
    if (!alsoDerives.length) return p;
    const out = { ...p };
    alsoDerives.forEach((fn, i) => {
      // A seam consumer that throws must not be read as "derived nothing" —
      // that would silently restore the false alarm it was added to remove.
      // Null is a value; the comparison below treats it like any other.
      try { out[`_derived${i}`] = fn(s); } catch { out[`_derived${i}`] = '__threw__'; }
    });
    return out;
  };
}

function _unusedClausesCore(text, opts = {}) {
  const t = String(text || '').trim();
  if (t.length < 12) return [];

  // ── THE PARSER IS NOT THE ONLY THING THAT READS HER SENTENCE ─────────────
  //
  // MEASURED 2026-10-18, three clauses, all consumed and all reported dropped:
  //
  //   "a house with a hot tub"  → lodgingWants: ['hottub']   "Didn't make it"
  //   "resort spa"              → lodgingStyle: 'resort spa' "Didn't make it"
  //   "she uses a walker"       → accessNeeds: [...]         "Didn't make it"
  //
  // The creation seam (HostShellV2:8222-8224) calls `heardMustHaves`,
  // `heardStayStyle` and `heardAccessNeeds` on the SAME text and writes real
  // fields from them. This function only ever re-parsed, so everything those
  // three consumed looked unread. Three false alarms in the mechanism whose
  // own rule is that "a false alarm costs them the belief that the list means
  // anything" — and the count grows by one every time a new seam consumer is
  // added, which is exactly how the third one appeared.
  //
  // INJECTED, NOT IMPORTED. Reaching for `lodgingIntel` from here would drag
  // it onto the parse path, and the parse path is on the guest invite's
  // critical chunk — `guestPayloadGate.spec.mjs` exists because that import
  // graph has regressed once already. The caller passes the functions it
  // actually uses; this file stays leaf.
  //
  // The differential mechanism is UNCHANGED. It still asks "does removing this
  // clause change what we derived?" — the only difference is that "what we
  // derived" now means everything creation derives, not just the parse.
  const derive = _deriver(opts);

  const full = derive(t);
  if (!full) return [];
  const same = (a, b) => {
    const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
    for (const k of keys) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return false;
    return true;
  };
  const unchanged = (without) => {
    if (!without || without === t) return false;
    const p = derive(without);
    if (!p) return false;
    return same(p, full);
  };

  // ── A CLAUSE THE PLAN STILL CARRIES IS REDUNDANCY, NOT A MISS ─────────────
  //
  // MEASURED 2026-09-26, on the most ordinary US date format there is:
  //
  //   "birthday party on June 14, 2027, 30 people, in Austin TX"  ->  ["2027"]
  //
  // The host was told the YEAR did not make it into the plan while the plan's
  // date was 2027-06-14. Removing "2027" genuinely changes nothing — June 14
  // already resolves to the next June 14, which IS 2027 — so the
  // unchanged-output test is satisfied and the host-facing sentence is still
  // false. Four date shapes were probed ("November, 2027", "nov, 2027",
  // "June 14, 2027", "May 2, 2027") and all four reported it.
  //
  // This is the ruling the per-word branch below already makes for
  // "accomodations" sitting beside "airbnb" — a fact we honoured is not a fact
  // we dropped — applied to whole clauses. Contributing nothing to the OUTPUT
  // and being absent FROM the output are different questions, and only the
  // second one licenses the sentence "the plan won't know about it".
  //
  // It can only ever remove reports, which is the direction this function is
  // deliberately biased in: a miss we stay quiet about costs the host one fact,
  // a false alarm costs them the belief that the list means anything.
  const carried = JSON.stringify(full || {}).toLowerCase();
  const alreadyInThePlan = (clause) => {
    // A DATE THE PLAN APPLIED WAS NOT DROPPED (owner acceptance run, 11/5/2026):
    // "this Saturday, November 7" saved 2026-11-07 and still listed "November 7"
    // under "didn't make it", because the token check reads "november" against a
    // plan that stores the date as digits. Ask the parser what the clause means.
    if (full && full.date) {
      try { const p = parseSmartEventText(clause, opts); if (p && p.date === full.date) return true; } catch { /* fall through */ }
    }
    const toks = String(clause).toLowerCase().match(/[a-z0-9]+/g) || [];
    if (!toks.length) return false;
    // Connective words carry no fact, so they cannot keep a clause alive; every
    // token that DOES carry one must be in the parse.
    //
    // The exemption was a LENGTH (<= 2 characters) and is now the file's own
    // _FILLER list, because length is a proxy that misses the ordinary ones.
    // Measured 2026-09-29, right after the range matcher learned to read a year
    // on both sides: "June 14 2027 to June 17 2027" resolved correctly and the
    // confirm screen still said it had ignored "2027 for" — each year is
    // individually removable while the other anchors the span, so both read as
    // unused, and "for" at three letters was one character too long to be
    // excused. Naming a fact we honoured is the same lie as staying quiet about
    // one we dropped, pointed the other way.
    return toks.every((tk) => (_FILLER.has(tk)
      ? true : (tk.length <= 2 ? new RegExp('\\b' + tk + '\\b').test(carried) : carried.includes(tk))));
  };

  // Punctuated input keeps the original clause reading — a host who wrote
  // commas told us where the boundaries are, and that beats guessing them.
  const clauses = t.split(_CLAUSE_SPLIT).map((c) => c.trim()).filter((c) => c && !_FILLER.has(c.toLowerCase()));
  if (clauses.length >= 2) {
    const out = [];
    for (const c of clauses) {
      if (unchanged(t.split(c).join(' ').replace(/\s{2,}/g, ' ').trim())
        && !alreadyInThePlan(c)) out.push(c);
    }
    return out;
  }

  // No punctuation to go on: ask the question per word instead.
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length < 3) return [];
  const used = words.map((_, i) => !unchanged(
    words.slice(0, i).concat(words.slice(i + 1)).join(' ').trim(),
  ));

  // ── A LONE WORD BESIDE A USED ONE IS REDUNDANCY, NOT A MISS ───────────────
  //
  // Measured while building this: "cookout in the backyard for 20 people"
  // reported ["people"]. Removing "people" changes nothing BECAUSE "for 20"
  // already matched the count — the word is half of a fact we used, and the
  // per-word test cannot see that from one removal. Telling a host we ignored
  // "people" there is crying wolf in the exact mechanism meant to earn trust.
  //
  // Same shape on the reported sentence: "accomodations" sits beside "airbnb",
  // which we DID read as the lodging kind. The word is redundant, not dropped.
  //
  // So a single-word run is only reported when it stands alone — neither
  // neighbour was used. A run of two or more words is reported regardless,
  // because "2 excursions" being individually AND jointly removable is exactly
  // what a genuinely unread fact looks like.
  //
  // This under-reports on purpose. A miss we stay quiet about costs the host
  // one fact; a false alarm costs them the belief that the list means anything.
  const out = [];
  let run = [];
  let runStart = -1;
  const flush = (endExclusive) => {
    if (!run.length) { runStart = -1; return; }
    const meaty = run.some((w) => {
      const bare = w.replace(/[^a-z0-9]/gi, '').toLowerCase();
      return bare.length > 0 && !_FILLER.has(bare);
    });
    const leftUsed = runStart > 0 && used[runStart - 1];
    const rightUsed = endExclusive < words.length && used[endExclusive];
    const standsAlone = !leftUsed && !rightUsed;
    // Filler at either END is the edge of a phrase we DID use ("saturday at my
    // backyard": "at my" belongs to the backyard), so it is trimmed from what the
    // host is shown; the decision to report still reads the whole run (round 2,
    // 11/16/2026: the list showed "saturday at my").
    const bare = (w) => w.replace(/[^a-z0-9]/gi, '').toLowerCase();
    let a = 0, z = run.length;
    while (a < z && _FILLER.has(bare(run[a]))) a += 1;
    while (z > a && _FILLER.has(bare(run[z - 1]))) z -= 1;
    const phrase = run.slice(a, z).join(' ');
    if (meaty && (run.length > 1 || standsAlone) && !alreadyInThePlan(phrase)) out.push(phrase);
    run = []; runStart = -1;
  };
  for (let i = 0; i < words.length; i += 1) {
    if (used[i]) { flush(i); }
    else { if (!run.length) runStart = i; run.push(words[i]); }
  }
  flush(words.length);
  return out;
}
