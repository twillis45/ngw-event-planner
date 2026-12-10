// ─── THE LINE UNDER THE NAME FITS THE OCCASION (12/9/2026) ───────────────────
// Only six kinds of event had their own line under the name; every other
// celebration read "It wouldn’t be the same without you". Now the celebrations
// where a specific line is truthful have one. The host's own message still
// wins (theHostsMessageIsTheInvitesLine). Corporate, fundraiser, board,
// conference, retreat, client-dinner and group-trip types keep the default:
// no warm line is truthful for all of them.
import { suggestedInviteLine, inviteMessage, INVITE_MESSAGE_MAX } from '../inviteDeck';

const DEFAULT = 'It wouldn’t be the same without you';
const line = (type, name = type) => suggestedInviteLine({ type, name });

const NEW_LINES = {
  'Sweet 16': 'Sixteen, and worth a proper party',
  'Quinceañera': 'Fifteen years, and a celebration to match',
  'Gender Reveal': 'One big reveal, best shared with you',
  'Kids Birthday': 'A little one’s big day',
  'First Birthday': 'A little one’s big day',
  'Engagement Party': 'They said yes — come celebrate',
  'Vow Renewal': 'Still choosing each other — come celebrate',
  'Elopement': 'Married, and ready to celebrate with you',
  'Reunion': 'It’s been too long — come catch up',
  'Bachelor Party': 'Celebrating before the big day',
  'Bachelorette Party': 'Celebrating before the big day',
  'Housewarming': 'Come see the new place',
  'Friendsgiving': 'Come grateful, come hungry',
  'Thanksgiving': 'Come grateful, come hungry',
  'Halloween Party': 'Come in the Halloween spirit',
  'New Year\'s Eve': 'Ring in the new year together',
  'Kwanzaa': 'Gather together and celebrate the season',
  'Juneteenth': 'Come together and celebrate Juneteenth',
  'Holiday Party': 'The season is better together',
  'Game Night': 'Come ready to play',
  'Watch Party': 'Better watched together',
  'Brunch': 'Come hungry, stay a while',
  'Day Party': 'Come spend the day',
  'Sunday Dinner': 'Pull up a chair',
};

test.each(Object.entries(NEW_LINES))('%s gets its own line', (type, expected) => {
  expect(line(type)).toBe(expected);
});

test('the six lines that already existed are unchanged for their types', () => {
  expect(line('Crab Feast')).toBe('Good food, good people');
  expect(line('Retirement')).toBe('A career worth celebrating');
  expect(line('Birthday')).toBe('Another year, celebrated right');
  expect(line('Graduation')).toBe('They did the work — come cheer');
  expect(line('Baby Shower')).toBe('Something wonderful is coming');
  expect(line('Wedding')).toBe('Two names, one day');
  expect(line('Anniversary')).toBe('Two names, one day');
});

test('a sweet 16, a child’s birthday and a gender reveal are not read as a plain birthday or baby shower', () => {
  expect(line('Sweet 16', 'Mia’s Sweet 16 Birthday')).toBe(NEW_LINES['Sweet 16']);
  expect(line('Kids Birthday', 'Leo’s Birthday Bash')).toBe(NEW_LINES['Kids Birthday']);
  expect(line('Gender Reveal', 'Baby Shower and Gender Reveal')).toBe(NEW_LINES['Gender Reveal']);
});

test('compound events keep the identity’s order: a birthday with a retirement reads as the birthday', () => {
  expect(line('Birthday', 'Retirement and Birthday')).toBe('Another year, celebrated right');
  expect(line('Retirement', 'Retirement and Birthday')).toBe('A career worth celebrating');
});

test('a kind of gathering never overrides a milestone it is wrapped around', () => {
  expect(line('Brunch', 'Mom’s 60th Birthday Brunch')).toBe('Sixty years, and a reason to gather');
  expect(line('Day Party', 'Retirement Day Party')).toBe('A career worth celebrating');
  expect(line('Game Night', 'Birthday Game Night')).toBe('Another year, celebrated right');
});

test('corporate, fundraiser, board, conference, retreat, client dinner and group trip keep the default', () => {
  for (const type of ['Fundraiser Gala', 'Board Meeting', 'Conference', 'Team Retreat', 'Client Dinner', 'Group Trip']) {
    expect([type, line(type)]).toEqual([type, DEFAULT]);
  }
});

test('somber events still read In loving memory, and the host’s own words still win', () => {
  expect(inviteMessage({ type: 'Reunion', name: 'Reunion' }, { somber: true }).text).toBe('In loving memory');
  const mine = inviteMessage({ type: 'Reunion', name: 'Reunion', deckLine: 'See you there', hostName: 'Dana Reyes' });
  expect(mine.text).toBe('See you there');
});

test('every line is short, unsigned and has no exclamation mark, as the existing copy has none', () => {
  for (const text of Object.values(NEW_LINES)) {
    expect(text.length).toBeLessThanOrEqual(60);
    expect(text.length).toBeLessThanOrEqual(INVITE_MESSAGE_MAX);
    expect(text).not.toMatch(/!/);
    expect(text).not.toMatch(/^—|—\s*$/);
  }
});

test('a bare mention of kids or children does not turn another occasion into a child’s birthday', () => {
  expect(line('Fundraiser Gala', 'Children’s Hospital Gala')).toBe('It wouldn’t be the same without you');
  expect(line('Birthday', 'Dana’s 40th (kids welcome)')).toBe('Forty years, and a party to match');
  expect(line('Birthday', 'Dana’s Birthday (kids welcome)')).toBe('Another year, celebrated right');
});

// ─── ADULT MILESTONES NAME THE MILESTONE (12/9/2026) ─────────────────────────
const GENERIC_BDAY = 'Another year, celebrated right';
const GENERIC_ANNIV = 'Two names, one day';
const BDAY = {
  18: 'Eighteen, and worth celebrating', 21: 'Twenty-one, and worth a toast',
  30: 'Thirty, and worth a proper party', 40: 'Forty years, and a party to match',
  50: 'Fifty years, and a party to match', 60: 'Sixty years, and a reason to gather',
  70: 'Seventy years, well worth celebrating', 75: 'Seventy-five years, well worth celebrating',
  80: 'Eighty years, and a reason to celebrate', 90: 'Ninety years, and a day worth honoring',
  100: 'One hundred years, and a day worth honoring',
};
const ANNIV = {
  10: 'Ten years, and a toast to many more', 25: 'Twenty-five years of choosing each other',
  30: 'Thirty years together, and a reason to gather', 40: 'Forty years together, and a reason to gather',
  50: 'Fifty years together, and a celebration to match', 60: 'Sixty years together, and a day worth honoring',
};
const ord = (n) => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')); };

test.each(Object.entries(BDAY))('a %s birthday gets its own line', (n, expected) => {
  expect(line('Birthday', `Sam’s ${ord(+n)} Birthday`)).toBe(expected);
});
test.each(Object.entries(ANNIV))('a %s anniversary gets its own line', (n, expected) => {
  expect(line('Anniversary', `${ord(+n)} Anniversary`)).toBe(expected);
});

test('"turning 50" and a spelled-out ordinal read as the same milestone', () => {
  expect(line('Birthday', 'Dad turning 50')).toBe(BDAY[50]);
  expect(line('Birthday', 'Mom Turns 80 in June')).toBe(BDAY[80]);
  expect(line('Birthday', 'Fiftieth Birthday')).toBe(BDAY[50]);
  expect(line('Anniversary', 'Twenty-fifth Anniversary')).toBe(ANNIV[25]);
});

test('precedence traps: only the two generic winners are ever refined', () => {
  expect(line('Brunch', 'Dana’s 50th Birthday Brunch')).toBe(BDAY[50]);
  expect(line('Retirement', 'Retirement + 60th Birthday')).toBe('A career worth celebrating');
  expect(line('Sweet 16', 'Mia’s Sweet 16')).toBe(NEW_LINES['Sweet 16']);
  expect(line('Kids Birthday', 'Kids’ 5th Birthday Party')).toBe(NEW_LINES['Kids Birthday']);
  expect(line('First Birthday', '1st Birthday')).toBe(NEW_LINES['First Birthday']);
  expect(line('Birthday', 'Dana’s Birthday')).toBe(GENERIC_BDAY);
  expect(line('Anniversary', 'Our Anniversary')).toBe(GENERIC_ANNIV);
  expect(line('Birthday', 'Ryan’s 50th')).toBe(BDAY[50]);
  expect(line('Reunion', 'Class of 2027 · 50th reunion')).toBe(NEW_LINES['Reunion']);
  expect(line('Anniversary', '50th Anniversary')).not.toBe(line('Birthday', '50th Birthday'));
});

test('a number the table does not cover, or an ordinal that is not the age, keeps the generic line', () => {
  expect(line('Birthday', '33rd Birthday')).toBe(GENERIC_BDAY);
  expect(line('Birthday', 'Leo’s 5th Birthday')).toBe(GENERIC_BDAY);
  expect(line('Anniversary', '7th Anniversary')).toBe(GENERIC_ANNIV);
  expect(line('Wedding', 'Wedding at 21st Street Hall')).toBe(GENERIC_ANNIV);
  expect(line('Birthday', 'Party at 5th Avenue Bistro')).toBe(GENERIC_BDAY);
});

test('every milestone line is short, has no exclamation mark and names only the number in the name', () => {
  const word = { 18: 'eighteen', 21: 'twenty-one', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty',
    70: 'seventy', 75: 'seventy-five', 80: 'eighty', 90: 'ninety', 100: 'one hundred', 10: 'ten', 25: 'twenty-five' };
  const first = (t) => t.toLowerCase().replace(/[,].*$/, '').replace(/ (years|of|together).*$/, '');
  for (const [table, mk] of [[BDAY, (n) => line('Birthday', `${ord(n)} Birthday`)], [ANNIV, (n) => line('Anniversary', `${ord(n)} Anniversary`)]]) {
    for (const n of Object.keys(table).map(Number)) {
      const text = mk(n);
      expect(text.length).toBeLessThanOrEqual(50);
      expect(text).not.toMatch(/!|\d/);
      expect([n, first(text)]).toEqual([n, word[n]]);   // opens with ITS number in words, no other
    }
  }
});
