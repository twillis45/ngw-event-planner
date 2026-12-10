// ─── "MATCH MY EVENT" READS THE OCCASION, ONE TABLE (PR 1 of the invite pack plan) ───
// The palette ("Match my event") and the suggested line under the name used to
// come from two regex lists (inviteTone BY_TYPE, inviteDeck DECK_LINES) that
// disagreed: a Bridal Shower got the baby line, a Wedding fell to the month's
// palette, "Holiday Bridal Shower" read as a holiday. Both now read
// lib/inviteOccasions. Existing invites do not move: only "Match my event"
// (inviteStyle 'auto') can resolve differently, and a saved message keeps its
// words and its signature.
import { autoInvitePalette, invitePaletteFor, inviteTone, INVITE_PALETTES } from '../inviteTone';
import { suggestedInviteLine, inviteMessage } from '../inviteDeck';

const BABY = 'Something wonderful is coming';
const BRIDE = 'Celebrating the bride to be';
const DEFAULT = 'It wouldn’t be the same without you';
const DATE = '2026-06-10';   // June: the month palette is butter-berry, so a row that picks anything else proves itself

describe('occasion name → palette and line, one table', () => {
  test.each([
    // [type, palette, line]
    ['Bridal Shower', 'sage-mauve', BRIDE],
    ['Holiday Bridal Shower', 'sage-mauve', BRIDE],        // bridal beats holiday
    ['Baby Shower', 'ecru-sky', BABY],
    ['25th Anniversary', 'dusty-silver', 'Twenty-five years of choosing each other'],
    ['Anniversary', 'midnight-gold', 'Two names, one day'],
    ['Holiday Anniversary Dinner', 'midnight-gold', 'Two names, one day'],  // anniversary beats holiday
    ['New Year’s Eve Party', 'midnight-gold', 'Ring in the new year together'],
    ['Holiday Party', 'forest-oxblood', 'The season is better together'],
    ['Wedding', 'midnight-gold', 'Two names, one day'],
    ['Rehearsal Dinner', 'midnight-gold', DEFAULT],
    ['Engagement Party', 'clay-blush', 'They said yes — come celebrate'],
    ['Retirement Party', 'burgundy-champagne', 'A career worth celebrating'],
    ['60th Birthday', 'aubergine-lilac', 'Sixty years, and a reason to gather'],
    ['Birthday Party', 'butter-berry', 'Another year, celebrated right'],   // plain birthday: month palette
    ['Sweet 16', 'butter-berry', 'Sixteen, and worth a proper party'],
    ['Quinceañera', 'clay-blush', 'Fifteen years, and a celebration to match'],
    ['Bat Mitzvah', 'dusty-silver', DEFAULT],
    ['Bar Mitzvah', 'dusty-silver', DEFAULT],
    ['Baptism', 'ecru-sky', DEFAULT],
    ['First Communion', 'ecru-sky', DEFAULT],
    ['Confirmation', 'ecru-sky', DEFAULT],
    ['Housewarming', 'cloud-clay', 'Come see the new place'],
    ['Family Reunion', 'teal-orange', 'It’s been too long — come catch up'],
    ['Graduation Party', 'ecru-sky', 'They did the work — come cheer'],
    ['Thanksgiving', 'cloud-clay', 'Come grateful, come hungry'],
    ['Crab Feast', 'butter-berry', 'Good food, good people'],
  ])('%s → %s, “%s”', (type, palette, line) => {
    const ev = { type, name: type, date: DATE };
    expect(autoInvitePalette(ev)).toBe(palette);
    expect(suggestedInviteLine(ev)).toBe(line);
  });

  test('a type with no occasion keeps the month palette and the default line', () => {
    expect(autoInvitePalette({ type: 'Dinner Party', date: '2026-04-10' })).toBe('sage-mauve');
    expect(suggestedInviteLine({ type: 'Dinner Party', name: 'Dinner Party' })).toBe(DEFAULT);
  });

  test('a bridal shower never reads the baby line, in the name or the type', () => {
    expect(suggestedInviteLine({ type: 'Bridal Shower', name: 'Jess’s Bridal Shower' })).not.toBe(BABY);
    expect(suggestedInviteLine({ type: 'Other', name: 'Bridal Shower for Jess' })).toBe(BRIDE);
  });

  test('every palette the table picks is one of the eleven that exist', () => {
    const keys = new Set(INVITE_PALETTES.map((p) => p.key));
    for (const t of ['Wedding', 'Rehearsal Dinner', 'Retirement', '50th Birthday', 'Quinceañera', 'Bar Mitzvah',
      'Communion', 'Housewarming', 'Reunion']) {
      expect(keys.has(autoInvitePalette({ type: t, date: DATE }))).toBe(true);
    }
  });
});

describe('existing events do not change', () => {
  const TYPES = ['Wedding', 'Bridal Shower', 'Holiday Bridal Shower', 'Retirement', '60th Birthday', 'Quinceañera', 'Bat Mitzvah',
    'Baby Shower', 'Housewarming', 'Reunion', '25th Anniversary', 'Thanksgiving'];

  test('an empty inviteStyle is today’s cream, whatever the occasion', () => {
    for (const type of TYPES) {
      const ev = { type, name: type, date: DATE, inviteStyle: '' };
      expect(invitePaletteFor(ev)).toBe(null);
      expect(inviteTone(ev)).toBe('light');
    }
  });

  test('bright, elegant and an explicit palette ignore the occasion', () => {
    for (const type of TYPES) {
      expect(invitePaletteFor({ type, name: type, date: DATE, inviteStyle: 'bright' })).toBe(null);
      expect(invitePaletteFor({ type, name: type, date: DATE, inviteStyle: 'elegant' })).toBe(null);
      expect(inviteTone({ type, name: type, date: DATE, inviteStyle: 'elegant' })).toBe('dark');
      for (const p of INVITE_PALETTES) {
        expect(invitePaletteFor({ type, name: type, date: DATE, inviteStyle: p.key }).key).toBe(p.key);
      }
    }
  });

  test('only "Match my event" resolves through the table', () => {
    expect(invitePaletteFor({ type: 'Wedding', name: 'Wedding', date: DATE, inviteStyle: 'auto' }).key).toBe('midnight-gold');
    expect(invitePaletteFor({ type: 'Wedding', name: 'Wedding', date: DATE, inviteStyle: '' })).toBe(null);
  });

  test('the formal and somber rulings still come first', () => {
    expect(autoInvitePalette({ type: 'Gala', name: 'Retirement Gala', date: DATE })).toBe('dark');
    expect(autoInvitePalette({ type: 'Memorial', name: 'Wedding Memorial', date: DATE })).toBe('muted');
  });
});

describe('a changed suggestion cannot flip a saved message or its signature', () => {
  const BRIDAL = { type: 'Bridal Shower', name: 'Jess’s Bridal Shower', hostName: 'Dana Reyes' };

  test('a stored-empty message follows the suggestion, unsigned', () => {
    const m = inviteMessage({ ...BRIDAL, deckLine: '' });
    expect(m).toEqual({ text: BRIDE, signedBy: '' });
  });

  test('the line a bridal host was shown (and saved) before is still the suggestion: unsigned, words kept', () => {
    const m = inviteMessage({ ...BRIDAL, deckLine: BABY });
    expect(m.text).toBe(BABY);
    expect(m.signedBy).toBe('');
  });

  test('her own words stay hers: shown as written, signed', () => {
    const m = inviteMessage({ ...BRIDAL, deckLine: 'Join us for brunch and mimosas' });
    expect(m).toEqual({ text: 'Join us for brunch and mimosas', signedBy: 'Dana' });
  });

  test('a baby shower host who saved the baby line is unchanged: unsigned', () => {
    expect(inviteMessage({ type: 'Baby Shower', name: 'Baby Shower', hostName: 'Dana Reyes', deckLine: BABY }).signedBy).toBe('');
  });

  test('on a past bridal shower the old line is not treated as her words', () => {
    const m = inviteMessage({ ...BRIDAL, deckLine: BABY }, { past: true });
    expect(m.text).toBe('A day worth remembering');
  });
});

describe('a saved line stays the suggestion when the suggestion gets more specific (12/9/2026)', () => {
  test('the default a host saved on a Housewarming is still unsigned', () => {
    const m = inviteMessage({ type: 'Housewarming', name: 'Housewarming', hostName: 'Dana Reyes', deckLine: DEFAULT });
    expect(m).toEqual({ text: DEFAULT, signedBy: '' });
  });

  test('the generic birthday line saved on a 50th birthday is still unsigned', () => {
    const m = inviteMessage({ type: 'Birthday', name: 'Sam’s 50th Birthday', hostName: 'Dana Reyes', deckLine: 'Another year, celebrated right' });
    expect(m.signedBy).toBe('');
  });
});
