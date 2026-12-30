// ─── THE WORDS THAT NAME A MOURNING GATHERING — ONE LIST (12/30/2026) ────────
// Seven files each kept their own and none agreed: "Funeral for my dad" was
// quiet on one screen and "You're invited!" on the next, while "Memorial Day
// cookout" read as mourning. Every reader asks lib/solemn isSolemnEvent, or
// this file where there is only a sentence. The server's copy is
// backend/app/email_frame.py; griefIsNeverAParty.test.js holds the two equal.
// No imports: the guest's invite and the node scripts both load it.

// Taken out first: days, places and phrases that only share a word with grief.
export const PLACES_SOURCE = String.raw`\b(?:memorial|remembrance)\s+(?:day|weekend)\b|\bmemorial\s+(?:park|hall|hospital|church|library|stadium|arena|coliseum|auditorium|gym|gymnasium|field|center|building|bridge|beach|school|plaza|highway|drive|pool|forest)\b|\bmemorial\s+(?!(?:at|in|for|service|dinner|and)\b)\w+\s+(?:church|hospital|school|stadium|center|library)\b|\b(?:lincoln|jefferson|war|veterans|vietnam)\s+memorial\b|\bwake[\s-]+(?:up|forest|county|island|tech|board\w*|surf\w*|park)\b|\bin\s+the\s+wake\s+of\b`;
export const WORDS_SOURCE = String.raw`\b(?:repasts?|funerals?|homegoings?|home[\s-]going|celebrations?\s+of\s+life|life\s+celebration|memorials?|in\s+memoriam|in\s+loving\s+memory|remembrance|mourn(?:ing|ers)?|wake|shiva|yahrzeit|burial|graveside|interment|angelversary|nine[\s-]night|death\s+anniversary|(?:headstone|gravestone|tombstone)\s+unveiling|scattering\s+of\s+ashes|ash\s+scattering)\b`;

const PLACES = new RegExp(PLACES_SOURCE, 'gi');
const WORDS = new RegExp(WORDS_SOURCE, 'i');

/** { word, index } of the first word that names mourning; null when none does. */
export function griefIn(text) {
  const m = WORDS.exec(String(text || '').replace(PLACES, (x) => ' '.repeat(x.length)));
  return m ? { word: m[0], index: m.index } : null;
}

/** Half-typed in the occasion search ("fune", "memor"). */
export const startsAGriefWord = (q) => q.length > 3 && ['funeral', 'memorial', 'remembrance', 'burial'].some((w) => w.startsWith(q));

// The Repast plan is the meal after a funeral or memorial: a hall, a ham, the
// burial, a check-in three weeks later. It is given only where that is true.
const NOT_THE_MEAL_AFTER = /\b(?:shiva|yahrzeit|unveiling|ashes|ash|angelversary|nine[\s-]night|remembrance|in\s+loving\s+memory|in\s+memoriam|mourning|anniversary|annual|(?:\d+|\w+)(?:st|nd|rd|th)?[\s-]years?)\b/i;
export const isRepastText = (text) => !!griefIn(text) && (/\brepast/i.test(text) || !NOT_THE_MEAL_AFTER.test(text));

// Her own word for the day, for its name: "Dad’s Funeral", "Son’s One Year
// Memorial Dinner". A phrase that cannot follow a name reads "Memorial".
const NAMES_THE_DAY = new RegExp(String.raw`(?:\b(?:\d+|one|two|three|four|five|ten|first)[\s-]year\s+)?` + WORDS_SOURCE + String.raw`(?:\s+(?:service|dinner|reception|celebration|gathering|luncheon|lunch|brunch)\b)?`, 'i');
const title = (s) => s.trim().split(/\s+/).map((w) => (/^of$/i.test(w) ? 'of' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
export function griefOccasion(text) {
  const hit = griefIn(text);
  if (!hit) return '';
  if (/^(?:in\s|mourn)/i.test(hit.word)) return 'Memorial';
  const clean = String(text).replace(PLACES, (x) => ' '.repeat(x.length));
  const m = NAMES_THE_DAY.exec(clean);
  return title(m ? m[0] : hit.word);
}
