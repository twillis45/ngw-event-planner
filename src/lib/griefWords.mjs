// ─── THE WORDS THAT NAME A MOURNING GATHERING — ONE LIST (12/30/2026) ────────
// Seven files each kept their own and none agreed: "Funeral for my dad" was
// quiet on one screen and "You're invited!" on the next, while "Memorial Day
// cookout" read as mourning. Every reader asks lib/solemn isSolemnEvent, or
// this file where there is only a sentence. The server's copy is
// backend/app/email_frame.py; griefIsNeverAParty.test.js holds the two equal.
// The guest's invite and the node scripts both load it: keep it small.
import { KIN_SOURCE, isTitle, isFamilyTitle, isCallName } from './kinWords.mjs';
import { DATE_WORDS } from './dateWords.mjs';

// Taken out first: days, places and phrases that only share a word with grief.
export const PLACES_SOURCE = String.raw`\b(?:memorial|remembrance)\s+(?:day|weekend)\b|\bmemorial\s+(?:park|hall|hospital|church|library|stadium|arena|coliseum|auditorium|gym|gymnasium|field|center|building|bridge|beach|school|plaza|highway|drive|pool|forest)\b|\bmemorial\s+(?!(?:at|in|for|service|dinner|and)\b)\w+\s+(?:church|hospital|school|stadium|center|library)\b|\b(?:lincoln|jefferson|war|veterans|vietnam)\s+memorial\b|\bwake[\s-]+(?:up|forest|county|island|tech|board\w*|surf\w*|park)\b|\bin\s+the\s+wake\s+of\b|\bmemorial\s+(?:(?!(?:at|in|for|service|dinner|lunch|luncheon|gathering|reception|and)\b)[\w'’-]+\s+){0,2}(?:scholarships?|fund|fundraiser|foundation|gala|golf|tournament|\d+k|run|walk|ride|race|marathon|classic|cup|game|awards?|lecture|auction)\b|\bof\s+the\s+visitation\b|\bvisitation\s+(?:church|parish|school|academy|weekend|rights|schedule)\b|\b(?:gala|golf|tournament|\d+k|run|walk|ride|race|scholarships?|fundraiser|auction|benefit)\b(?:\s+\w+){0,3}\s+in\s+(?:loving\s+)?memory\s+of\b`;
export const WORDS_SOURCE = String.raw`\b(?:repasts?|funerals?|homegoings?|home[\s-]going|celebrations?\s+of\s+(?:(?:his|her|their)\s+)?life(?!\s+(?:achievements?|work)\b)|life\s+celebration|memorials?|memoial(?=\s+dinner\b)|in\s+memoriam|in\s+loving\s+memory|in\s+memory\s+of|in\s+(?:his|her|their)\s+memory|remembrance|mourn(?:ing|ers)?|wake|shiva|yahrzeit|burial|graveside|interment|angelversary|nine[\s-]night|death\s+anniversary|(?:headstone|gravestone|tombstone)\s+unveiling|visitation|viewing\s+(?:for|of)\s+(?:(?:my|our|his|her|their)\s+)?(?:mom|mother|dad|father|grandma|grandpa|grandmother|grandfather|aunt|uncle|sister|brother|husband|wife|son|daughter|cousin|friend|loved\s+one)|pass(?:ed|es|ing)\s+away|celebrat(?:e|ing)\s+(?:the\s+(?:life|lives)(?:\s+and\s+legacy)?\s+of(?!\s+the\s+party\b)|(?:(?:his|her|their)|(?:(?:my|our)\s+)?\w+(?:\s+\w+)?['’]s)\s+life\b(?!-)(?!\s+(?:achievements?|milestones?|work|changes?)\b))|scattering\s+of\s+ashes|ash\s+scattering)\b`;

const PLACES = new RegExp(PLACES_SOURCE, 'gi');
const WORDS = new RegExp(WORDS_SOURCE, 'i');

/** { word, index } of the first word that names mourning; null when none does. */
export function griefIn(text) {
  const m = WORDS.exec(String(text || '').replace(PLACES, (x) => ' '.repeat(x.length)));
  return m ? { word: m[0], index: m.index } : null;
}

// ── SHE SAYS SOMEONE DIED, AND PEOPLE ARE COMING (12/30/2026) ───────────────
// "My dad passed away, gathering at my house Saturday": no word names the day, so
// it went out as "You're invited!". Read from her sentence only; creation then
// names the day a Memorial, which is the word the flag reads.
// "Passed the bar", "passed on the venue", "lost 30 pounds" and "lost my dad's
// grill" are not this: "passed" needs a full stop or a time after it, and "lost"
// needs a person who is not followed by 's.
const AUX = "(?:['’]s|\\s+(?:has|had|have|just|recently|suddenly|unexpectedly|peacefully|sadly))*";
const DIED = `${AUX}\\s+(?:died(?!\\s+(?:down|out|laughing|of\\s+laughter)\\b)|passed\\s+away|passed(?=\\s*(?:$|[,.;–—-])|\\s+(?:(?:last|this)(?!\\s+\\w+['’]s\\b)|yesterday|today|recently|suddenly|unexpectedly|peacefully|earlier|after|before|and|so|at\\s+\\d+|a\\s+(?:few|couple|week|month|year)|(?:one|two|three|four|five|six|\\d+)\\s+\\w+\\s+ago|surrounded\\s+by|from\\s+cancer|in\\s+(?:${DATE_WORDS}|\\d{4}|(?:his|her)\\s+sleep|hospice)|(?:on\\s+)?(?:${DATE_WORDS})|on\\s+the\\s+\\d)\\b(?!['’]s)|\\s+on(?:\\s*[,.;!]|$)))`;
const WHOSE = '(?:(?:my|our|his|her|their|a|an)\\s+)';
const DEAR = '(?:(?:dear|beloved|sweet|precious|wonderful|great|older|younger|little|big|good)\\s+)*';
const NAME = "[A-Z][a-z][a-zA-Z'-]*";
const NOT_A_PERSON = `(?!(?:I|We|He|She|They|It|You|Everyone|Everybody|Nobody|Someone|The|This|That|My|Our|His|Her|Phone|Battery|Car|Laptop|Computer|Power|Internet|Wifi|Music|Grill|Congress|Team|Time|Game|Round|Money|Track|Count|${DATE_WORDS.replace(/(^|\|)(\w)/g, (m, a, b) => a + b.toUpperCase())})\\b)`;
const KIN_NAMED = `(${KIN_SOURCE})(?:\\s+(${NAME}))?`;
// [says it, then who]. In the second, group 1 is the relation and 2 the name.
const LOSSES = [
  [new RegExp(`\\b${WHOSE}?${DEAR}${KIN_SOURCE}(?:\\s+[a-z'-]+)?${DIED}`, 'i'), new RegExp(`\\b${DEAR}(${KIN_SOURCE})(?:\\s+(?!(?:has|had|have|just|recently|suddenly|unexpectedly|peacefully|sadly|died|passed)\\b)([a-z][a-z-]+))?${DIED}`, 'i')],
  [new RegExp(`\\b${NOT_A_PERSON}${NAME}(?:\\s+${NAME})?${DIED}`), new RegExp(`\\b()${NOT_A_PERSON}(${NAME}(?:\\s+${NAME})?)${DIED}`)],
  [new RegExp(`\\blost\\s+${WHOSE}?${DEAR}${KIN_SOURCE}\\b(?!['’]s|\\s+(?:keys?|number)\\b)`, 'i'), new RegExp(`\\b[Ll]ost\\s+${WHOSE}?${DEAR}${KIN_NAMED}`)],
  [new RegExp(`\\b[Ww]e(?:['’]ve|\\s+have)?(?:\\s+(?:just|recently|sadly))*\\s+lost\\s+${NOT_A_PERSON}${NAME}\\b(?!['’]s|\\s+\\d)`), new RegExp(`\\blost\\s+()(${NAME}(?:\\s+${NAME})?)`)],
  [/\blost\s+(?:his|her|their)\s+(?:battle|fight|life)\b/i, null],
  [new RegExp(`\\b(?:passing|death|loss)\\s+of\\s+${WHOSE}?${DEAR}${KIN_SOURCE}\\b(?!['’]s)`, 'i'), new RegExp(`\\bof\\s+${WHOSE}?${DEAR}${KIN_NAMED}`)],
  [new RegExp(`\\b(?:his|her|their|(?:my|our)\\s+${KIN_SOURCE}['’]s)\\s+passing\\b`, 'i'), null],
];
// "Eli passed! NCLEX party": a bare "passed" beside a test is the test.
const A_TEST = /\b(?:exams?|tests?|boards|bar\s+exam|nclex|finals|licen[sc]e|certification)\b/i;
// "My daughter passed, party Saturday": a bare "passed" beside a party is good news,
// and so is "passed!". "Celebration of life" is not that party: a mourning word
// anywhere settles it, and so do words that only fit a death.
// "Party of 40" and "a 40 person party" are headcounts; "party of the year" is not.
const NOT_A_PARTY = /\bpart(?:y|ies)\s+of\s+(?!the\b|a\s+lifetime\b)|\b(?:person|people|guest)s?\s+party\b|\bno\s+party\b/gi;
const GOOD_NEWS = /\b(?:party|parties|celebrat\w*|congrat\w*)\b/i;
const ONLY_A_DEATH = /\b(?:peacefully|suddenly|unexpectedly|in\s+(?:his|her|their)\s+sleep|in\s+hospice|(?:remember(?:ing)?|celebrat(?:e|ing)|honou?r(?:ing)?)\s+(?:him|her|them)|in\s+(?:his|her)\s+honou?r|(?:his|her)\s+memory|long\s+(?:illness|battle)|surrounded\s+by\s+(?:family|loved\s+ones)|from\s+cancer|(?:passed|died)\s+at\s+(?:age\s+)?(?:[2-9]\d|1[3-9]|10\d)(?!\s*(?:am|pm|:)))\b/i;
const isGoodNews = (s) => GOOD_NEWS.test(s.replace(NOT_A_PARTY, ' ')) && !griefIn(s) && !ONLY_A_DEATH.test(s);
const BARE_PASSED = /\bpassed\b(?!\s+away)/i;
/** A bare "passed" is the only sign anyone died, so she is asked (owner, 12/30/2026). "Passed!" is good news. */
export function passedOnly(text) {
  const s = String(text || '');
  if (griefIn(s) || ONLY_A_DEATH.test(s) || /\bpassed\s*!/i.test(s)) return false;
  const hit = lossIn(s, true);
  return !!hit && BARE_PASSED.test(hit.word);
}
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

/** { word, index, person } when the sentence says someone died; null when not.
 *  `person` is how a guest would know them ("Uncle Ray", "Dad", "Rosa"), or ''. */
/** `said` is her answer to "Is this a memorial?": true and false outrank what a bare "passed" reads as. */
export function lossIn(text, said) {
  const s = String(text || '');
  for (const [says, who] of LOSSES) {
    const m = says.exec(s);
    if (!m || (BARE_PASSED.test(m[0]) && (said === false || A_TEST.test(s) || (said !== true && isGoodNews(s))))) continue;
    const w = who && who.exec(s);
    const [rel, name] = w ? [w[1] || '', w[2] || ''] : ['', ''];
    // Someone else's relative ("her father", "Mom's friend") is not named for her.
    const theirs = (w && /(?:\b(?:his|her|their)|['’]s)\s+$/i.test(s.slice(0, w.index))) || /\b(?:his|her|their)\s/i.test(m[0]);
    const person = name ? (isFamilyTitle(rel) || (/^[A-Z]/.test(rel) && isTitle(rel)) ? `${cap(rel)} ` : '') + name.replace(/^[a-z]/, (c) => c.toUpperCase())
      : !theirs && rel && (isCallName(rel) || said === true) ? cap(rel) : '';   // "Yes": it is named for them
    return { word: m[0], index: m.index, person };
  }
  return null;
}

/** What makes the sentence a mourning one: { word, index, person, onlyLoss }.
 *  `onlyLoss`: she said someone died and named no gathering ("Funeral" does). */
export function mourningIn(text, said) {
  const hit = griefIn(text); const loss = lossIn(text, said);
  const says = hit && !/^pass/i.test(hit.word) ? hit : null;
  if (!hit && !loss) return null;
  return { ...(says || loss || hit), person: loss ? loss.person : '', onlyLoss: !says };
}

/** Half-typed in the occasion search ("fune", "memor", "celebration of l"). */
export const startsAGriefWord = (q) => (q.length > 3 && ['funeral', 'memorial', 'remembrance', 'burial', 'visitation', 'viewing'].some((w) => w.startsWith(q)))
  || (q.length > 13 && 'celebration of life'.startsWith(q));

// The Repast plan is the meal after a funeral or memorial: a hall, a ham, the
// burial, a check-in three weeks later. It is given only where that is true.
const NOT_THE_MEAL_AFTER = /\b(?:shiva|yahrzeit|unveiling|ashes|ash|angelversary|nine[\s-]night|remembrance|in\s+(?:loving\s+)?memory|in\s+(?:his|her|their)\s+memory|in\s+memoriam|mourning|pet|dog|cat|anniversary|annual|(?:\d+|\w+)(?:st|nd|rd|th)?[\s-]years?)\b/i;
// Shiva, and the day a year on (a yahrzeit too, or her own words "memorial dinner"), each have their own plan (audit 2.1, owner 1/1/2027).
const YEAR_ON = /\byahrzeit\b|\b(?:one|1|first|1st)[\s-]*year\b|\b(?:first|1st)\s+(?:\w+\s+)?anniversary\b/i;
export const laterMourningType = (text) => (/\brepast/i.test(text) ? null : /\bshiva\b/i.test(text) ? 'Shiva' : YEAR_ON.test(text) || /\bmemo(?:ri|i)al\s+dinner\b/i.test(text) ? 'Memorial dinner' : null);

export const isRepastText = (text, said) => !!mourningIn(text, said) && (/\brepast/i.test(text) || !NOT_THE_MEAL_AFTER.test(text));

// Her own word for the day, for its name: "Dad’s Funeral", "Son’s One Year
// Memorial Dinner". A phrase that cannot follow a name reads "Memorial".
const NAMES_THE_DAY = new RegExp(String.raw`(?:\b(?:\d+|one|two|three|four|five|ten|first)[\s-]year\s+)?` + WORDS_SOURCE + String.raw`(?:\s+(?:service|dinner|reception|celebration|gathering|luncheon|lunch|brunch)\b)?`, 'i');
const title = (s) => s.trim().split(/\s+/).map((w) => (/^of$/i.test(w) ? 'of' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
export function griefOccasion(text, said) {
  const hit = mourningIn(text, said);
  if (!hit) return '';
  if (hit.onlyLoss || /^(?:in\s|mourn)/i.test(hit.word)) return 'Memorial';
  if (/^celebrat(?:ing|e)\b|^celebrations?\s+of\s+(?:his|her|their)\b/i.test(hit.word)) return 'Celebration of Life';
  if (/^viewing/i.test(hit.word)) return 'Viewing';
  const clean = String(text).replace(PLACES, (x) => ' '.repeat(x.length));
  const m = NAMES_THE_DAY.exec(clean);
  return title(m ? m[0] : hit.word);
}
