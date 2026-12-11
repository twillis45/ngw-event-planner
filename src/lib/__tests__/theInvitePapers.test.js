// ─── THE PAPERS AND THEIR FOIL (owner-approved invite renders r2b and the foil
// spec, round 3, 12/4/2026) ───────────────────────────────────────────────────
// Three paper cards join the looks: Plum suede, Taupe suede and Ivory paper,
// foil on by default; "Foil: Off" keeps the paper and sets the foil in one flat
// ink. Stored in the same field as every look (event.inviteStyle):
//   '<paper>'        foil on;   '<paper>:flat'   foil off.
// Wherever the foil cannot be drawn (the email's picture, print) a paper is
// FLAT: its color, its ink, and the foil as one flat metallic ink, no texture.
// Each flat pair is measured here (WCAG 2 contrast), one gate per paper.
import {
  INVITE_PAPERS, paperByKey, paperFlat, parseInviteStyle, inviteStyleLabel, invitePaletteFor, inviteTone,
  contrastRatio, GATE, INVITE_PALETTES,
} from '../inviteTone';
import { inviteLooks, lookIndexFor, lookColors, lookArrangements, lookFoils, sameLook } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';

const ev = (inviteStyle, over = {}) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle, ...over });

describe('the three papers, as the spec gives them', () => {
  it('Plum suede, Taupe suede, Ivory paper, in that order, by name', () => {
    expect(INVITE_PAPERS.map((p) => [p.key, p.name])).toEqual([
      ['plum-suede', 'Plum suede'], ['taupe-suede', 'Taupe suede'], ['ivory-paper', 'Ivory paper'],
    ]);
  });
  it('carry the spec’s flat colors: paper, words and foil ink', () => {
    expect(paperFlat('plum-suede')).toEqual({ paper: '#4A2A40', ink: '#F5EEE8', foil: '#E8D3A0' });
    expect(paperFlat('taupe-suede')).toEqual({ paper: '#4D423A', ink: '#F6F0E9', foil: '#EBD6A6' });
    expect(paperFlat('ivory-paper')).toEqual({ paper: '#F7F1E4', ink: '#241F18', foil: '#6E5212' });
  });
  it('Plum and Ivory have the spec’s foil gradients for the rules and title; Taupe has none yet', () => {
    expect(paperByKey('plum-suede').foilGradient).toMatch(/^linear-gradient\(115deg,#C8A05A 0%,/);
    expect(paperByKey('ivory-paper').foilGradient).toMatch(/^linear-gradient\(115deg,#846310 0%,/);
    expect(paperByKey('taupe-suede').foilGradient).toBe(null);
    // The approved foil plan (round 3; Ivory d3 the owner's pick 12/4, restored
    // 12/6/2026): Ivory's title is d3, Plum's its own gold; Taupe has none.
    expect(paperByKey('ivory-paper').titleGradient).toBe('linear-gradient(115deg,#AF890D 0%,#BC930E 22%,#B7900E 40%,#B68E0E 55%,#A4810C 78%,#BC930E 100%)');
    expect(paperByKey('plum-suede').titleGradient).toBe(paperByKey('plum-suede').foilGradient);
    expect(paperByKey('taupe-suede').titleGradient).toBe(null);
  });
  it('no paper key is also a palette key', () => {
    const pal = new Set(INVITE_PALETTES.map((p) => p.key));
    INVITE_PAPERS.forEach((p) => expect(pal.has(p.key)).toBe(false));
  });
});

describe('every flat output clears 4.5:1, measured, one gate per paper', () => {
  for (const p of ['plum-suede', 'taupe-suede', 'ivory-paper']) {
    it(p, () => {
      const f = paperFlat(p);
      expect(contrastRatio(f.ink, f.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(f.foil, f.paper)).toBeGreaterThanOrEqual(GATE.text);
      const c = invitePaletteFor(ev(p));
      // The quieter words, and the Yes button's words on its foil-ink fill.
      expect(contrastRatio(c.sub, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
    });
  }
});

describe('one parser reads a paper, foil on or off', () => {
  it('a paper is foil on; :flat is foil off; anything else is not a paper', () => {
    // MIGRATED (2c, round 3): a paper also carries its metal and finish; the
    // round-2 values read as gold, embossed (thePaperFoilsAndFinish.test.js).
    expect(parseInviteStyle('plum-suede')).toEqual({ kind: 'paper', key: 'plum-suede', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('ivory-paper:flat')).toEqual({ kind: 'paper', key: 'ivory-paper', foil: false, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('plum-suede:2').kind).toBe('legacy');
    expect(parseInviteStyle('cloud-clay:flat').kind).toBe('legacy');
  });
  it('names it as the deck does', () => {
    expect(inviteStyleLabel('taupe-suede')).toBe('Taupe suede');
    expect(inviteStyleLabel('taupe-suede:flat')).toBe('Taupe suede');
  });
  it('the page wears the paper flat, the foil ink as its accent; dark papers are dark', () => {
    const c = invitePaletteFor(ev('plum-suede:flat'));
    expect(c).toMatchObject({ key: 'plum-suede', paper: '#4A2A40', ink: '#F5EEE8', hue: '#E8D3A0', accent: '#E8D3A0', dark: true, foil: false, finish: 'suede' });
    expect(invitePaletteFor(ev('plum-suede')).foil).toBe(true);
    expect(inviteTone(ev('plum-suede'))).toBe('dark');
    expect(inviteTone(ev('taupe-suede'))).toBe('dark');
    expect(inviteTone(ev('ivory-paper'))).toBe('light');
  });
});

describe('the deck offers the papers', () => {
  it('after Match my event and the occasion’s fits, each once, foil on', () => {
    const looks = inviteLooks(ev(''));
    const values = looks.map((l) => l.value);
    ['plum-suede', 'taupe-suede', 'ivory-paper'].forEach((k) => expect(values.filter((v) => v === k)).toHaveLength(1));
    const auto = values.indexOf('auto');
    expect(values.indexOf('plum-suede')).toBeGreaterThan(auto);
  });
  it('her paper card carries her foil choice, and the deck opens on it', () => {
    const looks = inviteLooks(ev('taupe-suede:flat'));
    const i = lookIndexFor(looks, 'taupe-suede:flat');
    expect(looks[i].value).toBe('taupe-suede:flat');
  });
  it('a paper has Foil On and Off, and no Colors; a palette has no Foil', () => {
    // MIGRATED (2c, round 3): On became the paper's gold by name, with Silver
    // and Rose gold between it and Off.
    expect(lookFoils('plum-suede')).toEqual([{ value: 'plum-suede', name: 'Gold' }, { value: 'plum-suede:silver', name: 'Silver' },
      { value: 'plum-suede:rose', name: 'Rose gold' }, { value: 'plum-suede:flat', name: 'Off' }]);
    expect(lookFoils('cloud-clay')).toEqual([]);
    expect(lookArrangements('plum-suede')).toEqual([]);
  });
  it('foil on and foil off are two looks', () => {
    expect(sameLook('plum-suede', 'plum-suede:flat')).toBe(false);
    expect(sameLook('plum-suede', 'plum-suede')).toBe(true);
  });
  it('a paper’s tile wears its paper and foil ink', () => {
    expect(lookColors(ev(''), 'ivory-paper')).toMatchObject({ paper: '#F7F1E4', ink: '#241F18', accent: '#6E5212' });
  });
});

describe('the email’s picture of a paper card is flat', () => {
  it('paper color, ink, foil ink; marked flat', () => {
    for (const style of ['plum-suede', 'plum-suede:flat']) {
      const m = inviteCardModel(ev(style));
      expect(m.colors).toMatchObject({ paperHex: '#4A2A40', ink: '#F5EEE8', hue: '#E8D3A0', hueDeep: '#E8D3A0', flat: true, paper: 'dark' });
      // The name is the foil's: one flat ink.
      expect(m.colors.name).toBe('#E8D3A0');
    }
  });
  it('a palette’s picture is unchanged (not flat)', () => {
    expect(inviteCardModel(ev('cloud-clay')).colors.flat).toBeFalsy();
  });
});

// The link-preview tripwire lives in hostv2/test/noInviteLinkPreviewYet.test.mjs.
