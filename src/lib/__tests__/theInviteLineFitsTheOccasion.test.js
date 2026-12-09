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
  expect(line('Brunch', 'Mom’s 60th Birthday Brunch')).toBe('Another year, celebrated right');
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
  expect(line('Birthday', 'Dana’s 40th (kids welcome)')).toBe('Another year, celebrated right');
});
