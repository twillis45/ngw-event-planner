// ─── THE 37 NEW PAPERS: "DEEP AND BRIGHT", "WINES AND NEUTRALS", "GOLD FOIL" (owner, 12/8/2026) ───
// Sixteen dark grounds with cream words and one hot accent, then ten wines and
// neutrals (two on a light ground, dark words). They are papers (lib/inviteTone
// INVITE_DEEP, INVITE_WINES, one list), flat: no foil gradient, no texture.
// Every pair is measured here: the words, the quiet words, the accent on the
// ground and the Yes button's words on the accent clear 4.5:1; the words also
// clear the 7:1 ink target except Espresso Suede (6.39) and Tobacco & Gold (6.40), named below.
// Each is selectable, wears its accent on the page's variables, is drawn by
// drawInviteCard with its accent, and every old value still resolves.
import { describe, it, expect, vi } from 'vitest';
import {
  INVITE_DEEP, INVITE_WINES, INVITE_GOLD, INVITE_PAPERS, INVITE_PALETTES, parseInviteStyle, invitePaletteFor, inviteTone, inviteStyleLabel,
  inviteSheetVars, paperFoils, contrastRatio, paperByKey,
} from '../../src/lib/inviteTone.js';
import { inviteCardModel } from '../../src/lib/inviteCard.js';
import { drawPaper, planInviteCard } from '../src/inviteCardImage.js';

const FLAT = [...INVITE_DEEP, ...INVITE_WINES];
const ALL = [...FLAT, ...INVITE_GOLD];
const ev = (inviteStyle) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', venueAddress: '12 Example Ln', venueCity: 'Springfield', hostName: 'Sam', inviteStyle });
const LIGHT = new Set(['wine-champagne-mocha', 'wine-ivory-mocha', 'gold-ivory', 'gold-alabaster', 'gold-oyster']);
const DARK_INK = new Set(['#2A1D14']);
const stops = (g) => (g.match(/#[0-9A-Fa-f]{6}/g) || []);
const BELOW_SEVEN = new Set(['wine-espresso-lace', 'gold-tobacco']);   // cream 6.39:1 on #635549 (dark ink 2.28); #F2DBBB 6.40:1 on #753D1E

describe('the lists', () => {
  it('hold 16, 10 and 11 papers (37) with unique keys, none colliding with an old key', () => {
    expect(INVITE_DEEP).toHaveLength(16); expect(INVITE_WINES).toHaveLength(10); expect(INVITE_GOLD).toHaveLength(11);
    const keys = ALL.map((p) => p.key);
    expect(new Set(keys).size).toBe(37);
    const old = new Set([...INVITE_PALETTES, ...INVITE_PAPERS].map((p) => p.key));
    keys.forEach((k) => expect(old.has(k)).toBe(false));
  });
  it('Deep and bright and Wines and neutrals are flat: no foil gradient; Gold foil has one; none has a metal menu', () => {
    FLAT.forEach((p) => expect(p.foilGradient).toBe(null));
    INVITE_GOLD.forEach((p) => expect(p.foilGradient).toMatch(/^linear-gradient\(115deg,/));
    ALL.forEach((p) => expect(paperFoils(p.key)).toEqual([]));
  });
});

describe('every paper clears the gates', () => {
  for (const p of ALL) {
    it(`${p.name}: words, quiet words, accent, Yes button`, () => {
      const c = invitePaletteFor(ev(p.key));
      expect(c.key).toBe(p.key);
      expect(contrastRatio(c.ink, c.paper)).toBeGreaterThanOrEqual(4.5);
      if (!BELOW_SEVEN.has(p.key)) expect(contrastRatio(c.ink, c.paper)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(c.sub, c.paper)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.accent, c.paper)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
      // large and display type (the name is the accent) needs 3:1, which 4.5 covers
      expect(contrastRatio(c.hue, c.paper)).toBeGreaterThanOrEqual(3);
    });
  }
  it('Gold foil: the gold is the page’s own, Oyster’s is the deeper special case, and the foil gradient is measured', () => {
    const gold = (k) => paperByKey(k).foil;
    expect(INVITE_GOLD.filter((p) => !LIGHT.has(p.key)).every((p) => gold(p.key) === '#E3CB8F')).toBe(true);
    expect(['gold-ivory', 'gold-alabaster'].every((k) => gold(k) === '#7A5714')).toBe(true);
    expect(gold('gold-oyster')).toBe('#6B4A0E');
    // the shared cream gold would miss on Oyster (3.88), which is why Oyster is special
    expect(contrastRatio('#7A5714', '#D9C4A8')).toBeLessThan(4.5);
    for (const p of INVITE_GOLD) {
      const s = stops(p.foilGradient).map((h) => contrastRatio(h, p.paper));
      // the gradient's DARKEST stop on a light ground is the flat gold, which clears the 4.5 floor
      if (LIGHT.has(p.key)) expect(contrastRatio(p.foil, p.paper)).toBeGreaterThanOrEqual(4.5);
      // deep grounds: every stop clears the foil gate (3.3); creams: the lightest stop is decorative, floor pinned at 2.2
      expect(Math.min(...s)).toBeGreaterThanOrEqual(LIGHT.has(p.key) ? 2.2 : 3.3);
    }
  });
  it('uses cream on dark grounds and dark brown ink on the two light ones', () => {
    ALL.forEach((p) => expect(DARK_INK.has(p.ink)).toBe(LIGHT.has(p.key)));
  });
});

describe('each is selectable and one source feeds the page, the picture and the tone', () => {
  for (const p of ALL) {
    it(`${p.key}`, () => {
      expect(parseInviteStyle(p.key)).toMatchObject({ kind: 'paper', key: p.key });
      expect(inviteStyleLabel(p.key)).toBe(p.name);
      expect(inviteTone(ev(p.key))).toBe(LIGHT.has(p.key) ? 'light' : 'dark');
      if (p.group === 'gold') expect(invitePaletteFor(ev(p.key)).foilGradient).toBe(p.foilGradient);
      const c = invitePaletteFor(ev(p.key));
      expect(c).toMatchObject({ paper: p.paper, ink: p.ink, accent: p.foil, hue: p.foil, finish: 'matte', foilGradient: p.foilGradient });
      const v = inviteSheetVars(c);
      expect(v['--hue']).toBe(p.foil); expect(v['--hue-deep']).toBe(p.foil); expect(v['--stock-paper']).toBe(p.paper);
      const m = inviteCardModel(ev(p.key)).colors;
      expect(m).toMatchObject({ hue: p.foil, hueDeep: p.foil, name: p.foil, paperHex: p.paper, flat: true });
    });
  }
  it('a foil or finish suffix on a flat paper is an unknown value (today’s engine), never a crash', () => {
    for (const s of ['deep-plum-carrot:silver', 'deep-plum-carrot:flat', 'wine-noir-caramel:debossed']) {
      expect(parseInviteStyle(s)).toEqual({ kind: 'legacy', value: '' });
      expect(() => inviteTone(ev(s))).not.toThrow();
    }
  });
});

// A canvas that records what drawInviteCard draws, in a node test.
const stubDom = () => {
  const fills = [], texts = [];
  const ctx = new Proxy({ font: '', textAlign: '', fillStyle: '', measureText: (t) => ({ width: String(t).length * 7 }),
    fillRect: (...a) => fills.push([ctx.fillStyle, ...a]), fillText: (t) => texts.push([ctx.fillStyle, String(t)]) }, {
    get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
  const canvas = { width: 0, height: 0, getContext: () => ctx, toBlob: (cb) => cb({ type: 'image/jpeg' }) };
  vi.stubGlobal('document', { createElement: () => canvas, fonts: null });
  return { fills, texts };
};
describe('drawInviteCard draws each with its accent', () => {
  for (const p of ALL) {
    it(`${p.key}: the paper in its ground, the name in its accent`, async () => {
      const { fills, texts } = stubDom();
      const { drawInviteCard } = await import('../src/inviteCardImage.js');
      const model = inviteCardModel(ev(p.key));
      await drawInviteCard(model);
      expect(fills[0][0]).toBe(p.paper);
      expect(texts.find(([, t]) => t === 'Sample Dinner')[0]).toBe(p.foil);
      expect(texts.filter(([, t]) => t === 'When' || t === 'Where').every(([c]) => c === p.foil)).toBe(true);
      vi.unstubAllGlobals();
    });
  }
});

describe('old values still resolve unchanged', () => {
  it('every old palette and paper keeps its parse, its name and its colors', () => {
    expect(parseInviteStyle('plum-suede')).toEqual({ kind: 'paper', key: 'plum-suede', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('ivory-paper:rose:debossed')).toMatchObject({ key: 'ivory-paper', metal: 'rose', press: 'debossed' });
    expect(parseInviteStyle('cloud-clay:2')).toEqual({ kind: 'palette', key: 'cloud-clay', arrangement: 2 });
    expect(invitePaletteFor(ev('plum-suede')).onAccent).toBe(paperByKey('plum-suede').paper);
    expect(invitePaletteFor(ev('taupe-suede:silver'))).toMatchObject({ metal: 'silver' });
    expect(inviteStyleLabel('plum-suede:silver')).toBe('Plum suede · Silver');
    for (const v of ['', 'bright', 'elegant', 'auto', 'no-such-key']) expect(() => inviteTone(ev(v))).not.toThrow();
    expect(parseInviteStyle('no-such-key')).toEqual({ kind: 'legacy', value: '' });
  });
});
