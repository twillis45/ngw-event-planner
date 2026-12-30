// ─── THE EVENT IS NAMED FROM HER OWN WORDS (six root causes, cause 6) ────────
//
// "Thanksgiving dinner at my house for 14…" was saved as "My Thanksgiving
// Hosting": with no honoree and no host name heard, creation fell back to
// "My " + the playbook's type. Her sentence already named it.
//
// eventNameFrom: her own words when her sentence opens with whose event it is
// and what ("Aunt Rosa's Thanksgiving Dinner", owner ruling 11/24/2026), else
// the honoree's or host's name when she gave one, else the occasion phrase her sentence opens with ("Thanksgiving dinner" →
// "Thanksgiving Dinner"), else the occasion itself ("Thanksgiving"). Never
// "My <Type>". A name this falls back to is a placeholder, and
// lib/outwardReady asks her for a real one before anything goes out.

const STOP = /^(?:at|for|on|in|with|this|next|from|by|to|around|about|near|here|there|and|plus|w\/|@)$/i;
const LEAD = /^(?:a|an|the|our|my|we're|were|we|i'm|im|i|am|are|having|hosting|throwing|planning|doing)$/i;
const SMALL = /^(?:and|or|of|the|a|an|for|at|in|on|to|with|&)$/i;
// Month and weekday words, whole or short. smartParseEvent's NOT_A_PLACE reads the two together.
export const MONTH_WORDS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
export const DAY_WORDS = 'mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?';
export const DATE_WORDS = `${MONTH_WORDS}|${DAY_WORDS}`;
export const PARTS_OF_DAY = 'morning|afternoon|evening|night';
// The months in calendar order, by their first three letters: the one list every reader of a typed month indexes.
export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
// "second Saturday", "last week": a count that belongs to the day after it.
const COUNT_WORDS = 'first|second|third|fourth|fifth|last';
// What, right after the occasion, is plainly WHEN: a month with its day number, a weekday with a date or a part of
// the day, or today/tonight/tomorrow. A month or weekday on its own stays, since it can be part of a name
// ("Aunt May", "Good Friday", "Taco Tuesday").
const WHEN_RUN = new RegExp(
  `^(?:(?:(?:${DAY_WORDS})\\.?,?\\s+)?(?:${MONTH_WORDS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`
  + `|(?:${DAY_WORDS})\\.?,?\\s+(?:\\d{1,2}/\\d{1,2}\\b|(?:${PARTS_OF_DAY})(?=$|[,.;!]|\\s+(?:at|for|with|in|on|from|\\d|(?:${MONTH_WORDS})\\b)))`
  + '|(?:today|tonight|tomorrow)\\b)', 'i');
// A date from here on: "June 5", "June 2027", "June the 5th", "the 5th".
const MONTH_DATE = new RegExp(`^(?:(?:${MONTH_WORDS})\\.?\\s+(?:the\\s+)?(?:\\d{1,2}(?:st|nd|rd|th)?|\\d{4})|the\\s+\\d{1,2}(?:st|nd|rd|th))\\b`, 'i');
// A date with no day number, or one counted by weeks: "early June", "Mid-June", "end of May", "second Saturday".
const VAGUE_DATE = new RegExp(
  `^(?:(?:early|mid|late)(?:\\s+in\\s+|\\s+|-)(?:${MONTH_WORDS})|(?:end|start|beginning|middle)\\s+of\\s+(?:${MONTH_WORDS})`
  + `|(?:${COUNT_WORDS})\\s+(?:${DAY_WORDS}|week(?:end)?))\\b`, 'i');
// After one of these a month is a name or part of a phrase: "Aunt May", "Mark & May", "Fourth of July".
const MONTH_NAME_LEAD = /^(?:aunt|auntie|uncle|cousin|grandma|grandpa|nana|miss|mr|mrs|ms|dr|&|and|of)\.?$/i;
const WEEKDAY = new RegExp(`^(?:${DAY_WORDS})$`, 'i');
const PART_OF_DAY = new RegExp(`^(?:${PARTS_OF_DAY})$`, 'i');
const COUNT = new RegExp(`^(?:${COUNT_WORDS})$`, 'i');
// Between two weekdays ("Saturday or Sunday"): it leaves with the day that leaves.
const DAY_JOINER = /^(?:or|and|to|through|&)$/i;
// A weekday after one of these is a name ("Taco Tuesday"), whatever the date. lib/weekdayClash reads it too.
export const NAMED_WEEKDAY_LEAD = /^(?:taco|easter|palm|good|black|fat|holy|super|bowl|meatless|business|cyber|giving|shrove|ash)$/i;
// Words that only lead into a date ("early June", "the week of June 5"): they leave with it.
const DATE_LEAD = /^(?:early|mid|late|sometime|around|the|end|start|beginning|middle|week|weekend|noon|midday|midnight)$/i;
// A season is her person's name too ("Aunt Summer"): see where it is taken as part of the date.
const SEASON = /^(?:spring|summer|fall|autumn|winter)$/i;
const OF_LEAD = /^(?:end|start|beginning|middle|week|weekend)$/i;
const GATHERING = /^(?:party|gathering|get-together)$/i;
// Words after a weekday that make it a name ("Sunday Funday", "Monday Night Football"). lib/weekdayClash reads it too.
export const NAMED_WEEKDAY_NEXT = /^\s*(?:funday|night\s+football)\b/i;
// "sun", "mon"… for every day from a "YYYY-MM-DD" date to the last one (a week says them all).
const weekdaysFrom = (date, endDate) => {
  const out = [];
  for (let d = new Date(date); out.length < 7 && d <= new Date(endDate || date); d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }).toLowerCase());
  }
  return out;
};
const titleCase = (words) => words.map((w, i) => (i > 0 && SMALL.test(w) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

const MAX_WORDS = 5;

// The phrase her sentence opens with, title-cased, and whether it says WHOSE
// event it is ("Aunt Rosa's Thanksgiving Dinner"): a possessive before the
// occasion. A possessive after the occasion ("Game night Vida's house") ends
// the phrase, as before. '' when it does not name the occasion.
function phraseOf(sentence, occasion, date = '', endDate = '') {
  const words = String(sentence || '').replace(/[“”"]/g, '').trim().split(/\s+/).filter(Boolean);
  // It must name the occasion: share a word with it (Thanksgiving, Game, Crab…).
  const straight = (x) => x.toLowerCase().replace(/’/g, "'");
  const occ = straight(String(occasion || '')).split(/\s+/).filter((x) => x.length > 2);
  const names = (w) => occ.includes(straight(w));
  let i = 0;
  while (i < words.length && LEAD.test(words[i].replace(/[,.;:!?]+$/, ''))) i += 1;
  const out = [];
  let whoseAt = -1;
  const start = i;
  for (; i < words.length; i += 1) {
    const raw = words[i];
    const w = raw.replace(/[,.;:!?()]+$/, '');
    if (!w || STOP.test(w) || /\d/.test(w)) break;
    // A possessive that is part of the occasion's own name ("New Year's Eve") is not a person: the phrase runs through it.
    if (/['’]s$/i.test(w) && !names(w)) {
      if (out.some(names)) break;
      whoseAt = out.length;
    }
    out.push(w);
    if (raw !== w) break;   // punctuation ends the phrase
  }
  // ── WHERE A NAME ENDS (one rule, 12/26/2026): where her date begins. The date begins at a month with its number,
  // "the 5th", "early June", "second Saturday", today/tonight/tomorrow, or a weekday with a date or part of day right after the occasion, and it takes
  // the words that only lead into it. Only AFTER the occasion: "Sunday brunch" keeps its day.
  const heads = (w) => names(w) || GATHERING.test(w);
  const ofLead = (j) => /^of$/i.test(out[j - 1]) && j > 1 && OF_LEAD.test(out[j - 2]);
  // A season leads into the date after another such word ("early Summer"), or typed small and not after a person word.
  const seasonLead = (j) => SEASON.test(out[j - 1])
    && (DATE_LEAD.test(out[j - 2]) || (out[j - 1] === out[j - 1].toLowerCase() && (!MONTH_NAME_LEAD.test(out[j - 2]) || ofLead(j - 1))));
  let cut = 1;
  for (; cut <= out.length; cut += 1) {
    const rest = words.slice(start + cut).join(' ');
    const prev = out[cut - 1];
    if (MONTH_DATE.test(rest) && (!MONTH_NAME_LEAD.test(prev) || ofLead(cut))) break;
    if (VAGUE_DATE.test(rest) && (!occ.length || out.slice(0, cut).some(names))) break;
    if (cut < out.length && names(prev) && !(NAMED_WEEKDAY_LEAD.test(prev) && WEEKDAY.test(out[cut])) && WHEN_RUN.test(rest)) break;
  }
  if (cut <= out.length) {
    while (cut > 1) {
      if (ofLead(cut)) cut -= 2;
      else if ((DATE_LEAD.test(out[cut - 1]) || seasonLead(cut)) && !names(out[cut - 1])) cut -= 1;
      else break;
    }
    out.length = Math.max(cut, 1);
    if (out.length > 1 && out[out.length - 1] === '&') out.pop();
  }
  // The five-word limit comes after her date is found, so a date past the fifth word still ends the name.
  if (out.length > MAX_WORDS) out.length = MAX_WORDS;
  // ONE NAME RULE (owner, 12/25/2026): a weekday that is not the saved date's is not in the name, wherever it sits
  // ("Mom's Sunday brunch" on a Wednesday is "Mom's Brunch"). Kept: a day inside a span, a weekday that is part of a name
  // ("Taco Tuesday", "Sunday Funday") or of the occasion's own, and a short form ("Sun", "Wed") away from the occasion.
  if (date) {
    const saved = weekdaysFrom(date, endDate);
    // Where the joiner at j takes its first day from (past a part of the day), or -1 when it does not join two weekdays.
    const joins = (j) => {
      if (!DAY_JOINER.test(out[j] || '') || !WEEKDAY.test(out[j + 1] || '')) return -1;
      const i = PART_OF_DAY.test(out[j - 1] || '') ? j - 2 : j - 1;
      return WEEKDAY.test(out[i] || '') ? i : -1;
    };
    // A joined short form ("Sat or Sun brunch") counts as next to the occasion.
    const joined = (k) => joins(k - 1) >= 0 || joins(k + 1) >= 0 || joins(k + 2) === k;
    const stale = (w, k) => WEEKDAY.test(w) && !saved.includes(w.slice(0, 3).toLowerCase()) && !names(w)
      && !NAMED_WEEKDAY_LEAD.test(out[k - 1] || '') && !NAMED_WEEKDAY_NEXT.test(out.slice(k + 1).join(' '))
      && (/day$/i.test(w) || joined(k) || heads(out[k - 1] || '') || heads(out[k + 1] || ''));
    // Its part of the day and its count go with it: "Saturday night dinner" is "Dinner", "second Saturday brunch" is
    // "Brunch", never "Night Dinner" or "Second Brunch".
    const kept = out.filter((w, k) => !stale(w, k) && !(PART_OF_DAY.test(w) && k > 0 && stale(out[k - 1], k - 1))
      && !(COUNT.test(w) && k + 1 < out.length && stale(out[k + 1], k + 1))
      && !(joins(k) >= 0 && (stale(out[joins(k)], joins(k)) || stale(out[k + 1], k + 1))));
    out.length = 0; out.push(...kept);
  }
  if (!out.length || (occ.length && !out.some(names))) return { phrase: '', whose: false };
  // "Aunt Rosa's" alone is whose, not what: the occasion must follow it.
  return { phrase: titleCase(out), whose: whoseAt >= 0 && whoseAt < out.length && !/['’]s$/i.test(out[out.length - 1]) };
}

/** The occasion phrase her sentence opens with, title-cased; '' when none. */
export function occasionPhraseFrom(sentence, occasion) {
  return phraseOf(sentence, occasion).phrase;
}

/**
 * eventNameFrom({ sentence, honoree, hostName, milestoneName, phraseIsStale }) →
 *   { name, placeholder } — placeholder is true when nothing she said named it.
 */
export function eventNameFrom({ sentence = '', honoree = '', hostName = '', milestoneName = '', phraseIsStale = false, date = '', endDate = '' } = {}) {
  const occasion = String(milestoneName || '').trim() || 'Event';
  // HER WORDS NAME IT (owner ruling, 11/24/2026): "Aunt Rosa's Thanksgiving
  // Dinner for 14" is "Aunt Rosa's Thanksgiving Dinner", not the honoree plus
  // the type ("Aunt Rosa’s Thanksgiving Hosting").
  const { phrase: own, whose } = phraseOf(sentence, occasion, date, endDate);
  if (whose) return { name: own, placeholder: false };
  if (String(honoree || '').trim()) return { name: `${String(honoree).trim()}’s ${occasion}`, placeholder: false };
  if (String(hostName || '').trim()) return { name: `${String(hostName).trim()}’s ${occasion}`, placeholder: false };
  // `phraseIsStale`: routing moved the type, so the sentence's opening words name
  // the plan she was moved off ("couples trip" over a trip with friends). Her
  // own naming (a possessive, who it is for) was handled above and stands.
  const phrase = phraseIsStale ? '' : own;
  if (phrase && phrase.toLowerCase() !== occasion.toLowerCase()) return { name: phrase, placeholder: false };
  return { name: phrase || occasion, placeholder: true };
}
