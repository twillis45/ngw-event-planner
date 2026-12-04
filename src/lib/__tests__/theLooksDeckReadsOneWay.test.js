// THE LOOKS DECK READS ONE WAY (owner-approved invite renders, frame r2-1,
// 12/4/2026). The deck on Design this page, its "See them all" grid and the
// saved value all read lib/inviteLooks: the order, the card the deck opens on,
// what each card wears, and which page dots show.
import fs from 'fs';
import path from 'path';
import { inviteLooks, lookIndexFor, lookColors, lookDots, DOTS_MAX, lookArrangements, arrangementName, sameLook } from '../inviteLooks';
import { INVITE_PALETTES, paletteByKey, TODAY_CREAM, invitePalette, arrangementsFor } from '../inviteTone';

const THANKSGIVING = { type: 'Thanksgiving', name: 'Mom’s Thanksgiving', date: '2026-11-26' };

describe('inviteLooks: the order', () => {
  test('"Match my event" first, then every palette, the best fits first, each once', () => {
    const looks = inviteLooks({ ...THANKSGIVING, inviteStyle: 'auto' });
    expect(looks[0]).toEqual({ value: 'auto', name: 'Match my event' });
    expect(looks.slice(1).map((l) => l.value)).toHaveLength(INVITE_PALETTES.length);
    // Thanksgiving's fit (Cloud & Clay), then November's (also Cloud & Clay): once.
    expect(looks[1]).toEqual({ value: 'cloud-clay', name: 'Cloud & Clay' });
    expect(new Set(looks.map((l) => l.value)).size).toBe(looks.length);
  });
  test('a December plan lists its month’s palette right after the occasion’s', () => {
    const looks = inviteLooks({ type: 'Baby shower', date: '2026-12-12', inviteStyle: 'auto' });
    expect(looks.slice(1, 3).map((l) => l.value)).toEqual(['ecru-sky', 'forest-oxblood']);
  });
  test('her saved arrangement rides on her palette’s card; the others are as designed', () => {
    const looks = inviteLooks({ ...THANKSGIVING, inviteStyle: 'forest-oxblood:1' });
    expect(looks.find((l) => l.value.startsWith('forest-oxblood')).value).toBe('forest-oxblood:1');
    expect(looks.find((l) => l.value.startsWith('sage-mauve')).value).toBe('sage-mauve');
  });
  test('an older plan with no look keeps today’s cream as its own first card', () => {
    const looks = inviteLooks({ ...THANKSGIVING, inviteStyle: '' });
    expect(looks[0]).toEqual({ value: '', name: 'Today’s cream' });
    expect(looks[1].value).toBe('auto');
    expect(inviteLooks({ ...THANKSGIVING, inviteStyle: 'elegant' })[0]).toEqual({ value: 'elegant', name: 'Elegant dark' });
  });
});

describe('lookIndexFor: the deck opens on her look', () => {
  test.each([
    ['auto', 0], ['cloud-clay', 1], ['forest-oxblood:1', null], ['', 0],
  ])('%s', (stored, at) => {
    const ev = { ...THANKSGIVING, inviteStyle: stored };
    const looks = inviteLooks(ev);
    const i = lookIndexFor(looks, stored);
    expect(looks[i].value).toBe(stored);
    if (at != null) expect(i).toBe(at);
  });
  test('a value it does not know opens on the first card', () => {
    expect(lookIndexFor(inviteLooks(THANKSGIVING), 'no-such-look')).toBe(0);
  });
});

describe('lookColors: what a card wears', () => {
  test('a palette wears its own paper, ink and accent', () => {
    const c = lookColors(THANKSGIVING, 'forest-oxblood');
    expect(c).toMatchObject({ paper: paletteByKey('forest-oxblood').paper, ink: paletteByKey('forest-oxblood').ink });
  });
  test('"Match my event" wears what it resolves to', () => {
    expect(lookColors(THANKSGIVING, 'auto').paper).toBe(paletteByKey('cloud-clay').paper);
    // A formal occasion resolves to the dark stock, a quiet one to the muted stock.
    expect(lookColors({ type: 'Gala', name: 'Spring Gala', date: '2026-04-01' }, 'auto').paper).toBe(invitePalette('dark').bg);
  });
  test('no look wears today’s cream', () => {
    expect(lookColors(THANKSGIVING, '')).toMatchObject({ paper: TODAY_CREAM.paper, ink: TODAY_CREAM.ink });
  });
});

describe('lookDots: the page dots stop at 7', () => {
  test('fewer than 7 looks show them all', () => {
    expect(lookDots(4, 2)).toEqual([0, 1, 2, 3]);
  });
  test('more than 7 show a window of 7 that holds the current one', () => {
    expect(DOTS_MAX).toBe(7);
    expect(lookDots(12, 0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(lookDots(12, 6)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect(lookDots(12, 11)).toEqual([5, 6, 7, 8, 9, 10, 11]);
    for (let at = 0; at < 12; at++) { const d = lookDots(12, at); expect(d).toHaveLength(7); expect(d).toContain(at); }
  });
});

// ARRANGE STAYS (coordinator, 12/4/2026: "don't drop it"): a palette's
// arrangements are a "Colors ⌄" menu, each named from its actual order (which
// of paper, ink and accent becomes the paper and the words), never invented.
describe('lookArrangements: a palette card’s colors, named from their order', () => {
  test.each([
    [['paper', 'ink', 'accent'], 'As designed'],
    [['paper', 'accent', 'ink'], 'Accent words'],
    [['ink', 'paper', 'accent'], 'Ink paper'],
    [['ink', 'accent', 'paper'], 'Ink paper, accent words'],
    [['accent', 'paper', 'ink'], 'Accent paper'],
    [['accent', 'ink', 'paper'], 'Accent paper, ink words'],
  ])('%j reads "%s"', (order, name) => expect(arrangementName(order)).toBe(name));
  test('every passing arrangement of a palette, in its stored form, and only those', () => {
    for (const p of INVITE_PALETTES) {
      const offered = arrangementsFor(p.key);
      const got = lookArrangements(p.key + ':1');
      expect(got.map((a) => a.value)).toEqual(offered.map((o) => (o.index ? p.key + ':' + o.index : p.key)));
      expect(got.map((a) => a.name)).toEqual(offered.map((o) => arrangementName(o.order)));
      expect(new Set(got.map((a) => a.name)).size).toBe(got.length);
    }
  });
  test('"Match my event" and today’s cream have none', () => {
    expect(lookArrangements('auto')).toEqual([]);
    expect(lookArrangements('')).toEqual([]);
  });
  test('sameLook: one palette in one arrangement; "key" is "key:0"', () => {
    expect(sameLook('forest-oxblood', 'forest-oxblood:0')).toBe(true);
    expect(sameLook('forest-oxblood:1', 'forest-oxblood')).toBe(false);
    expect(sameLook('auto', 'auto')).toBe(true);
    expect(sameLook('', 'auto')).toBe(false);
  });
});

// THE SWEEP: Design this page shows the deck, the deck reads its looks from
// lib/inviteLooks, and neither keeps a copy of the order, the fits or the dots.
test('Design this page shows the Looks deck, which reads lib/inviteLooks and keeps no copy', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'guestsKit', f), 'utf8');
  const page = read('InviteDesignPage.jsx');
  const deck = read('LooksDeck.jsx');
  expect(page).toMatch(/<LooksDeck ev=\{ev\} put=\{put\}/);
  expect(deck).toMatch(/from '@app\/lib\/inviteLooks'/);
  for (const src of [page, deck]) {
    expect(src).not.toMatch(/monthPalette\(|autoInvitePalette\(|INVITE_PALETTES\b|arrangementsFor\(|paletteByKey\(/);
  }
});
