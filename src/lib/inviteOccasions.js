// ─── THE OCCASION TABLE: ONE SOURCE FOR "MATCH MY EVENT" AND THE SUGGESTED LINE ───
// Two regex lists used to answer "what kind of event is this?" separately:
// inviteTone's BY_TYPE (the palette) and inviteDeck's DECK_LINES (the line under
// the name). They disagreed (a Bridal Shower got the baby line, a Wedding got
// the month's palette, "Holiday Bridal Shower" read as a holiday). This is the
// one list; both read it through occasionHit().
//
// FIRST MATCH WINS, PER FIELD: a row may carry a palette, a line, or both, and a
// reader takes the first row that has the field it wants. Specific rows come
// before generic ones (bridal before holiday, 25th before anniversary before
// holiday), and a row that only sets one field is how a field keeps an older
// priority without disturbing the other (the line keeps its order from before:
// retirement, birthday, graduation, baby, then wedding/anniversary).
//
// `retired` lists lines a row used to suggest and no longer does. A host who was
// shown (and saved) one still has the suggestion, unsigned, not "her words".
//
// Palettes are the eleven in inviteTone.INVITE_PALETTES; none is added here.
// PURE.
export const OCCASIONS = [
  // "Bridal Shower" had no line of its own and matched the baby row's /shower/.
  { id: 'bridal', re: /bridal/i, palette: 'sage-mauve', line: 'Celebrating the bride to be', retired: ['Something wonderful is coming'] },
  { id: 'thanksgiving', re: /thanksgiving|friendsgiving/i, palette: 'cloud-clay' },
  { id: 'cookout', re: /crab|crawfish|low.?country|fish\s*fry|cook.?out|bbq|barbecue/i, line: 'Good food, good people' },
  { id: 'anniversary-25', re: /25th\s*anniversary|silver\s*anniversary|hanukkah|chanukah/i, palette: 'dusty-silver' },
  // Before holiday: an anniversary dinner at the holidays is still an anniversary.
  { id: 'anniversary', re: /anniversary/i, palette: 'midnight-gold' },
  { id: 'holiday', re: /christmas|holiday/i, palette: 'forest-oxblood' },
  { id: 'new-year', re: /new\s*year|\bnye\b/i, palette: 'midnight-gold' },
  // Navy and gold: the formal, two-names palette, the same one anniversaries wear.
  { id: 'wedding', re: /wedding|rehearsal/i, palette: 'midnight-gold' },
  { id: 'engagement', re: /engagement|bachelorette/i, palette: 'clay-blush' },
  // Burgundy and champagne: a distinguished farewell, the deep paper nothing else uses.
  { id: 'retirement', re: /retire/i, palette: 'burgundy-champagne', line: 'A career worth celebrating' },
  // Teal and burnt orange: warm and nostalgic, and not a holiday color.
  { id: 'reunion', re: /reunion/i, palette: 'teal-orange' },
  { id: 'housewarming', re: /housewarming|house\s*warming/i, palette: 'cloud-clay' },
  // Blue and silver (the Hanukkah palette): the colors of the occasion.
  { id: 'mitzvah', re: /mitzvah/i, palette: 'dusty-silver' },
  // Blush and clay, the palette of the other formal girl's-milestone invites.
  { id: 'quinceanera', re: /quince/i, palette: 'clay-blush' },
  // Plain birthdays keep the month's palette; a milestone one (an ordinal from
  // 21st up, "turning 40", "milestone") gets the deep lilac.
  { id: 'birthday-line', re: /birthday/i, line: 'Another year, celebrated right' },
  { id: 'graduation', re: /graduat/i, palette: 'ecru-sky', line: 'They did the work — come cheer' },
  { id: 'baby', re: /baby\s*shower|christening|baptism|communion|confirmation/i, palette: 'ecru-sky' },
  { id: 'baby-line', re: /baby|shower/i, line: 'Something wonderful is coming' },
  { id: 'tea-garden', re: /\btea\b|garden\s*party/i, palette: 'sage-mauve' },
  { id: 'milestone', re: /\b(?:2[1-9]|[3-9]\d|1\d\d)(?:st|nd|rd|th)\b|turning\s*\d+|milestone/i, palette: 'aubergine-lilac' },
  { id: 'kids-brunch', re: /kid|sweet\s*16|sweet\s*sixteen|brunch|first\s*birthday|1st\s*birthday/i, palette: 'butter-berry' },
  { id: 'wedding-line', re: /wedding|anniversary/i, line: 'Two names, one day' },
];

/** The first row with `field` ('palette' or 'line') whose pattern matches `text`, or null. */
export function occasionHit(text, field) {
  const t = String(text == null ? '' : text);
  return OCCASIONS.find((o) => o[field] && o.re.test(t)) || null;
}
