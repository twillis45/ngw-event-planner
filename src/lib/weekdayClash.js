// ─── THE WEEKDAY SHE SAID AGAINST THE DATE SHE TYPED (owner, 12/25/2026) ─────
// "Sunday brunch Dec 30" where Dec 30 is a Wednesday: ask which day. The typed date still wins when she does not answer
// (owner, 11/22/2026). Ask only for a weekday plainly used as a date; when unsure, say nothing.
import { localISO } from './dates';
import { MONTHS, MONTH_WORDS, DAY_WORDS, PARTS_OF_DAY, NAMED_WEEKDAY_LEAD, NAMED_WEEKDAY_NEXT } from './eventName';

const MD = `(${MONTH_WORDS})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?`;
const DM = `(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+of\\s+(${MONTH_WORDS})`;
const TYPED = new RegExp(`\\b(?:${MD}|${DM}|(\\d{1,2})/(\\d{1,2})(?:/\\d{2,4})?|today|tonight|tomorrow)\\b`, 'gi');
// The words that may stand before a weekday used as a date (an occasion may too).
const LEAD = /^(?:|a|an|the|our|my|is|on|this|next|coming|for|and|or|it's|its|\d+)$/i;
// Between a weekday and the date after it: punctuation, a part of the day, "the".
const BEFORE_DATE = new RegExp(`^[\\s,]*(?:(?:${PARTS_OF_DAY})\\b[\\s,]*)?(?:the\\s+)?$`, 'i');
export const weekdayName = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });

// The first typed day in her sentence that IS the saved date: a date the app worked out ("in 2 weeks") is not typed.
function typedAt(t, d) {
  for (const m of t.matchAll(TYPED)) {
    const month = m[1] || m[4] ? MONTHS.indexOf((m[1] || m[4]).slice(0, 3).toLowerCase()) : m[5] ? Number(m[5]) - 1 : null;
    if (month === null || (month === d.getMonth() && Number(m[2] || m[3] || m[6]) === d.getDate())) return m;
  }
  return null;
}

/**
 * weekdayClash({ text, date, now, isOccasion }) → { said, date, other } | null.
 * `said` is the weekday she said, `date` the typed day, `other` the closest `said` to it (the next one after it when that
 * closest day is already past).
 */
export function weekdayClash({ text, date, now, isOccasion }) {
  const t = String(text || '').replace(/[‘’]/g, "'");
  if (!date) return null;
  const today = new Date(now); today.setHours(12, 0, 0, 0);
  const d = new Date(date + 'T12:00:00');
  if (d < today) return null;                      // a past date already has its own line
  const typed = typedAt(t, d);
  if (!typed) return null;
  const s = typed.index; const e = s + typed[0].length;
  const claims = [];
  for (const m of t.matchAll(new RegExp(`\\b(?:${DAY_WORDS})\\b\\.?`, 'gi'))) {
    const word = m[0].replace('.', '').toLowerCase();
    const dow = [0, 1, 2, 3, 4, 5, 6].find((i) => weekdayName(`2026-11-0${i + 1}`).toLowerCase().startsWith(word.slice(0, 3)));
    const end = m.index + m[0].length;
    const lead = t.slice(0, m.index);
    const before = (lead.match(/([\w']*)[\s(]*$/) || [])[1] || '';
    // An occasion may be two words ("Baby shower Saturday"), unless the second one names the weekday ("Taco Tuesday") or the
    // first is an occasion alone ("dinner Ruby Tuesday").
    const two = (lead.match(/([\w']+ [\w']+)[\s(]*$/) || [])[1];
    const prevOk = /[,.;:(]\s*$/.test(lead) || LEAD.test(before) || isOccasion(before)
      || (!!two && !NAMED_WEEKDAY_LEAD.test(before) && !isOccasion(two.split(' ')[0]) && isOccasion(two));
    const touches = prevOk && ((end <= s && BEFORE_DATE.test(t.slice(end, s)))
      || (m.index >= e && /^[\s,(]*(?:which is\s+)?(?:a\s+)?$/i.test(t.slice(e, m.index))));
    // Or a full weekday right before an occasion: "Sunday brunch", "Saturday night dinner party".
    const next = t.slice(end).match(new RegExp(`^\\s+(?:(?:${PARTS_OF_DAY})\\s+)?([a-z']+)(\\s+[a-z']+)?`, 'i'));
    const full = word === weekdayName(`2026-11-0${dow + 1}`).toLowerCase();
    const names = full && prevOk && !!next && !NAMED_WEEKDAY_NEXT.test(t.slice(end)) && (isOccasion(next[1]) || isOccasion(next[1] + (next[2] || '')));
    if (touches || names) claims.push({ dow, touches });
  }
  if (!claims.length || claims.some((c) => c.dow === d.getDay())) return null;
  const { dow } = claims.find((c) => c.touches) || claims[0];
  let add = (dow - d.getDay() + 7) % 7; if (add > 3) add -= 7;
  const other = new Date(d); other.setDate(other.getDate() + add);
  if (other < today) other.setDate(other.getDate() + 7);
  return { said: weekdayName(localISO(other)), date, other: localISO(other) };
}
