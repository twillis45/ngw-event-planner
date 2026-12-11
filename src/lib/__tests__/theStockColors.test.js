// ─── STOCK COLORS (owner, 12/11/2026): four approved palettes on linen and leather ─
// STOCK_COLORS (lib/inviteTone) is the one table: each row is a linen and a leather
// stock. Every one must resolve, wear the palette's ground, words and foil, keep its
// flat fallback (the email's picture, print) at 4.5:1 text and 3:1 foil, and leave every
// earlier saved value as it was. Texture legibility (ink p5 4.5, foil p5 3.0 on the
// rendered ground) is measured by the study's tools and recorded in docs/STOCKS.md.
import fs from 'fs';
import path from 'path';
import {
  INVITE_STOCKS, STOCK_COLORS, parseInviteStyle, inviteStyleLabel, invitePaletteFor, inviteTone, paperFlat, contrastRatio, GATE,
} from '../inviteTone';
import { inviteLooks, lookFoils, lookFinishes } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';

const ev = (inviteStyle, over = {}) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle, ...over });
const NEW = INVITE_STOCKS.filter((s) => s.palette);
const SIX = ['linen-brown', 'linen-navy', 'linen-cream', 'pebble-oxblood', 'pebble-navy', 'heavy-ivory'];

describe('every palette in the table resolves on both textures', () => {
  it('four palettes x linen and leather = eight stocks, none left out', () => {
    expect(STOCK_COLORS).toHaveLength(4);
    expect(NEW).toHaveLength(8);
    STOCK_COLORS.forEach(([pk, name, ground, foil]) => ['linen', 'pebble'].forEach((t) => {
      const key = `${t}-${pk}`;
      const s = INVITE_STOCKS.find((x) => x.key === key);
      expect(s).toBeTruthy();
      expect(s).toMatchObject({ stock: t, paper: ground, foil, palette: pk, deboss: false });
      expect(s.name).toBe(`${name} ${t === 'linen' ? 'linen' : 'leather'}`);
      expect(invitePaletteFor(ev(key))).toMatchObject({ key, paper: ground, hue: foil, stock: t, dark: true });
    }));
  });
  it('keys are unique and none collides with a paper, a palette or one of the six', () => {
    const keys = INVITE_STOCKS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.slice(0, 6)).toEqual(['linen-brown', 'linen-navy', 'linen-cream', 'pebble-oxblood', 'pebble-navy', 'heavy-ivory']);
  });
  it('a palette stock is dark, so its tone, its impression and its foil rules follow the dark stocks', () => {
    NEW.forEach((s) => expect(inviteTone(ev(s.key))).toBe('dark'));
  });
});

describe('every shipped entry holds its flat fallback: 4.5:1 words, 3:1 foil', () => {
  [...SIX, ...NEW.map((s) => s.key)].forEach((k) => {
    it(k, () => {
      const c = invitePaletteFor(ev(k));
      expect(contrastRatio(c.ink, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.sub, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.foilInk, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.foilInk, c.paper)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
      c.foilGradient.match(/#[0-9a-f]{6}/gi).forEach((h) => expect(contrastRatio(h, c.paper)).toBeGreaterThanOrEqual(3));
      // The email's picture: ground, ink, ONE flat foil ink.
      const m = inviteCardModel(ev(k)).colors;
      expect(m).toMatchObject({ paperHex: c.paper, flat: true, ink: paperFlat(k).ink });
      expect(m.foilGradient).toBeUndefined();
      expect(contrastRatio(m.name, m.paperHex)).toBeGreaterThanOrEqual(GATE.text);
    });
  });
  it('silver and rose gold, which the foil menu offers, clear their gates on each new ground', () => {
    NEW.forEach((s) => ['silver', 'rose'].forEach((m) => {
      const c = invitePaletteFor(ev(`${s.key}:${m}`));
      expect(contrastRatio(c.hue, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.outline, c.paper)).toBeGreaterThanOrEqual(3);
    }));
  });
});

describe('nothing saved before changes', () => {
  it('the six keep their parse, their colors and their menus', () => {
    expect(parseInviteStyle('linen-brown')).toEqual({ kind: 'paper', key: 'linen-brown', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('pebble-oxblood:rose:debossed')).toMatchObject({ metal: 'rose', press: 'debossed' });
    expect(paperFlat('linen-navy')).toEqual({ paper: '#1E2C52', ink: '#F2DBBB', foil: '#BD8E2C' });
    expect(lookFinishes('linen-brown').map((f) => f.name)).toEqual(['Embossed', 'Debossed']);
  });
  it('a palette stock reads like a stock: foil, flat, metals; Debossed reads as the stock as it is', () => {
    expect(parseInviteStyle('linen-deep-plum-marigold')).toEqual({ kind: 'paper', key: 'linen-deep-plum-marigold', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('pebble-wine-merlot-cashmere:flat')).toMatchObject({ foil: false });
    expect(parseInviteStyle('linen-deep-navy-marigold:debossed').press).toBe('embossed');
    expect(lookFinishes('linen-deep-navy-marigold')).toEqual([]);
    expect(lookFoils('pebble-deep-forest-marigold').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold', 'Off']);
    expect(inviteStyleLabel('pebble-wine-merlot-cashmere')).toBe('Merlot & Cashmere leather');
  });
});

describe('the Looks deck stays as it was; a worn palette stock rides as her own card', () => {
  const base = inviteLooks(ev('')).map((l) => l.value);
  it('no palette stock is dealt in the deck: a new plan keeps its 22 looks', () => {
    NEW.forEach((s) => expect(base).not.toContain(s.key));
    expect(base).toHaveLength(22);
    expect(base.slice(base.indexOf('linen-brown'), base.indexOf('linen-brown') + 6)).toEqual(SIX);
  });
  it('wearing one adds exactly one card, first, and the deck opens on it', () => {
    const looks = inviteLooks(ev('linen-deep-plum-marigold:silver'));
    // base's first card is today's cream (no saved look); a worn palette stock takes that first place, the rest is unchanged.
    expect(looks.slice(1).map((l) => l.value)).toEqual(base.slice(1));
    expect(looks[0]).toEqual({ value: 'linen-deep-plum-marigold:silver', name: 'Plum & Marigold linen' });
  });
});

describe('the tiles are on disk and drawn', () => {
  const dir = path.join(__dirname, '../../../hostv2/src/assets/stocks');
  const css = fs.readFileSync(path.join(__dirname, '../../../hostv2/src/styles.css'), 'utf8');
  it('each palette stock has one tile under 320 KB, and a styles.css rule that draws it', () => {
    const files = fs.readdirSync(dir);
    NEW.forEach((s) => {
      const f = files.filter((x) => x.startsWith(s.key + '__'));
      expect(f).toHaveLength(1);
      expect(fs.statSync(path.join(dir, f[0])).size).toBeLessThan(320 * 1024);
      expect(css).toContain(`[data-paper="${s.key}"]::before{ background-image:url("./assets/stocks/${f[0]}")`);
    });
  });
});
