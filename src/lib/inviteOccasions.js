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
// `gatherLine` is a second, later tier of line for occasions that are a KIND OF
// GATHERING, not a milestone (a brunch can be for a birthday; a game night for a
// retirement). It is read only after every `line` row has missed, so a "Birthday
// Brunch" still reads as a birthday and a wrapper never overrides the milestone.
//
// `milestones` (on the two generic rows: birthday, wedding/anniversary) maps a
// number the event's NAME states to a line that names it. Only a number the name
// states is ever printed; a number not listed keeps the row's generic line.
//
// Palettes are the eleven in inviteTone.INVITE_PALETTES; none is added here.
// PURE.
// Adult milestones (owner, 12/9/2026). No age jokes. One table per kind.
const MILESTONE_BIRTHDAY = {
  18: 'Eighteen, and worth celebrating',
  21: 'Twenty-one, and worth a toast',
  30: 'Thirty, and worth a proper party',
  40: 'Forty years, and a party to match',
  50: 'Fifty years, and a party to match',
  60: 'Sixty years, and a reason to gather',
  70: 'Seventy years, well worth celebrating',
  75: 'Seventy-five years, well worth celebrating',
  80: 'Eighty years, and a reason to celebrate',
  90: 'Ninety years, and a day worth honoring',
  100: 'One hundred years, and a day worth honoring',
};
const MILESTONE_ANNIVERSARY = {
  10: 'Ten years, and a toast to many more',
  25: 'Twenty-five years of choosing each other',
  30: 'Thirty years together, and a reason to gather',
  40: 'Forty years together, and a reason to gather',
  50: 'Fifty years together, and a celebration to match',
  60: 'Sixty years together, and a day worth honoring',
};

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
  // More specific birthdays and reveals come BEFORE the generic birthday and
  // baby rows, so "Sweet 16", a child's birthday and a gender reveal each read as
  // themselves, not as "Another year" or "Something wonderful".
  { id: 'sweet16-line', re: /sweet\s*(16|sixteen)/i, line: 'Sixteen, and worth a proper party' },
  { id: 'quince-line', re: /quincea|quince\b/i, line: 'Fifteen years, and a celebration to match' },
  { id: 'gender-reveal-line', re: /gender\s*reveal/i, line: 'One big reveal, best shared with you' },
  // Needs the word AFTER it too: a bare /kids|children/ matched "Children's Hospital
  // Gala" and "kids welcome" in any name, giving a gala a child's-birthday line.
  { id: 'kids-birthday-line', re: /\b(kid|child)(ren)?['’]?s?\s+(birthday|party|bash)|\b(1st|first)\s+birthday/i, line: 'A little one’s big day' },
  { id: 'birthday-line', re: /birthday/i, line: 'Another year, celebrated right',
    milestones: { kind: /birthday/i, turning: true, lines: MILESTONE_BIRTHDAY } },
  { id: 'graduation', re: /graduat/i, palette: 'ecru-sky', line: 'They did the work — come cheer' },
  { id: 'baby', re: /baby\s*shower|christening|baptism|communion|confirmation/i, palette: 'ecru-sky' },
  { id: 'baby-line', re: /baby|shower/i, line: 'Something wonderful is coming' },
  { id: 'tea-garden', re: /\btea\b|garden\s*party/i, palette: 'sage-mauve' },
  { id: 'milestone', re: /\b(?:2[1-9]|[3-9]\d|1\d\d)(?:st|nd|rd|th)\b|turning\s*\d+|milestone/i, palette: 'aubergine-lilac' },
  { id: 'kids-brunch', re: /kid|sweet\s*16|sweet\s*sixteen|brunch|first\s*birthday|1st\s*birthday/i, palette: 'butter-berry' },
  { id: 'wedding-line', re: /wedding|anniversary/i, line: 'Two names, one day',
    milestones: { kind: /anniversar/i, turning: false, lines: MILESTONE_ANNIVERSARY } },
  // Lines for the rest of the celebrations, after every row above (the old order).
  { id: 'engagement-line', re: /engagement/i, line: 'They said yes — come celebrate' },
  { id: 'vow-renewal-line', re: /vow\s*renewal/i, line: 'Still choosing each other — come celebrate' },
  { id: 'elope-line', re: /elope/i, line: 'Married, and ready to celebrate with you' },
  { id: 'reunion-line', re: /reunion/i, line: 'It’s been too long — come catch up' },
  { id: 'bachelor-line', re: /bachelor/i, line: 'Celebrating before the big day' },
  { id: 'housewarming-line', re: /house.?warming/i, line: 'Come see the new place' },
  { id: 'thanksgiving-line', re: /friendsgiving|thanksgiving/i, line: 'Come grateful, come hungry' },
  { id: 'halloween-line', re: /halloween/i, line: 'Come in the Halloween spirit' },
  { id: 'new-year-line', re: /new\s*year/i, line: 'Ring in the new year together' },
  { id: 'kwanzaa-line', re: /kwanzaa/i, line: 'Gather together and celebrate the season' },
  { id: 'juneteenth-line', re: /juneteenth/i, line: 'Come together and celebrate Juneteenth' },
  // The gathering tier: tried only after every `line` above has missed.
  { id: 'holiday-gather', re: /holiday/i, gatherLine: 'The season is better together' },
  { id: 'game-night-gather', re: /game\s*night/i, gatherLine: 'Come ready to play' },
  { id: 'watch-party-gather', re: /watch\s*party/i, gatherLine: 'Better watched together' },
  { id: 'brunch-gather', re: /brunch/i, gatherLine: 'Come hungry, stay a while' },
  { id: 'day-party-gather', re: /day\s*party/i, gatherLine: 'Come spend the day' },
  { id: 'sunday-dinner-gather', re: /sunday\s*dinner/i, gatherLine: 'Pull up a chair' },
];

/** The first row with `field` ('palette' or 'line') whose pattern matches `text`, or null. */
export function occasionHit(text, field) {
  const t = String(text == null ? '' : text);
  return OCCASIONS.find((o) => o[field] && o.re.test(t)) || null;
}

// ─── ADULT MILESTONES NAME THE MILESTONE (12/9/2026) ───
// When the event NAME states the number ("50th Birthday", "turning 50",
// "Fiftieth Anniversary") the generic row's line may name it. Only a number the
// name states is printed; a number not listed (33rd, 47th, 5th) keeps the
// generic line, never a guess.
const WORD_ORDINALS = {
  eighteenth: 18, 'twenty-first': 21, thirtieth: 30, fortieth: 40, fiftieth: 50,
  sixtieth: 60, seventieth: 70, 'seventy-fifth': 75, eightieth: 80, ninetieth: 90,
  hundredth: 100, tenth: 10, 'twenty-fifth': 25,
};
const WORD_ORD_RE = new RegExp('\\b(' + Object.keys(WORD_ORDINALS).map((w) => w.replace('-', '[-\\s]?')).join('|') + ')\\b', 'gi');

// The one number the name states for this occasion, or 0 when it states none or
// more than one unrelated number (an address like "5th Avenue").
function statedMilestone(text, m) {
  const t = String(text == null ? '' : text)
    .replace(WORD_ORD_RE, (w) => (WORD_ORDINALS[w.toLowerCase().replace(/\s+/, '-')] || 0) + 'th');
  if (!m.kind.test(t) && !(m.turning && /\bturn(?:s|ing)\s+\d/i.test(t))) return 0;
  const near = t.match(/\b(\d{1,3})(?:st|nd|rd|th)\s+(?:wedding\s+|golden\s+|silver\s+)?(?:birthday|anniversary)\b/i)
    || t.match(/\bturn(?:s|ing)\s+(\d{1,3})\b/i);
  if (near) return parseInt(near[1], 10);
  const all = [...new Set([...t.matchAll(/\b(\d{1,3})(?:st|nd|rd|th)\b/gi)].map((x) => parseInt(x[1], 10)))];
  return all.length === 1 ? all[0] : 0;
}

/** The line for `row` (a row from occasionHit) refined by the milestone `text` states; the row's own line when none applies. */
export function occasionLine(row, text, field = 'line') {
  if (!row) return '';
  if (field === 'line' && row.milestones) {
    const n = statedMilestone(text, row.milestones);
    if (n && row.milestones.lines[n]) return row.milestones.lines[n];
  }
  return row[field];
}
