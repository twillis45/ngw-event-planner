// ─── STOCK COLORS (owner, 12/11/2026): approved palettes on linen, leather and paper ─
// STOCK_COLORS (lib/inviteTone) is the one table: each row is a linen and a leather
// stock, unless it names its textures (Champagne & Mocha: Heavy paper only). Every one must resolve, wear the palette's ground, words and foil, keep its
// flat fallback (the email's picture, print) at 4.5:1 text and 3:1 foil, and leave every
// earlier saved value as it was. Texture legibility (ink p5 4.5, foil p5 3.0 on the
// rendered ground) is measured by the study's tools and recorded in docs/STOCKS.md.
import fs from 'fs';
import path from 'path';
import {
  INVITE_STOCKS, INVITE_STOCK_FAMILIES, STOCK_COLORS, stockTextures, parseInviteStyle, inviteStyleLabel, invitePaletteFor, inviteTone, paperFlat, contrastRatio, GATE,
} from '../inviteTone';
import { inviteLooks, lookFoils, lookFinishes } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';
import { NEW_INVITE_TEXTURES } from '../inviteNewLooks';

const ev = (inviteStyle, over = {}) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle, ...over });
const NEW = INVITE_STOCKS.filter((s) => s.palette);
const SIX = ['linen-brown', 'linen-navy', 'linen-cream', 'pebble-oxblood', 'pebble-navy', 'heavy-ivory'];

const TEX = { linen: ['linen', 'linen'], leather: ['pebble', 'leather'], paper: ['heavy', 'paper'] };
const KEYS = STOCK_COLORS.flatMap((row) => stockTextures(row).map((t) => `${TEX[t][0]}-${row[0]}`));
const LIGHT = ['heavy-wine-champagne-mocha', 'heavy-clay-blush'];

describe('every palette in the table resolves on every texture it names', () => {
  it('nine palettes: seven on linen and leather, two on paper = sixteen stocks, none left out', () => {
    expect(STOCK_COLORS).toHaveLength(9);
    expect(KEYS).toHaveLength(16);
    expect(NEW.map((s) => s.key).sort()).toEqual([...KEYS].sort());
    STOCK_COLORS.forEach((row) => stockTextures(row).forEach((t) => {
      const [pk, name, ground, foil] = row, [prefix, noun] = TEX[t];
      const key = `${prefix}-${pk}`;
      const s = INVITE_STOCKS.find((x) => x.key === key);
      expect(s).toBeTruthy();
      expect(s).toMatchObject({ stock: prefix, paper: ground, foil, palette: pk, deboss: false });
      expect(s.name).toBe(`${name} ${noun}`);
      expect(invitePaletteFor(ev(key))).toMatchObject({ key, paper: ground, hue: foil, stock: prefix, dark: !LIGHT.includes(key) });
    }));
  });
  it('the textures filter: a row offers only the textures it names; the default is linen and leather', () => {
    expect(stockTextures(STOCK_COLORS[0])).toEqual(['linen', 'leather']);
    expect(stockTextures(STOCK_COLORS.find((r) => r[0] === 'wine-champagne-mocha'))).toEqual(['paper']);
    ['linen', 'pebble'].forEach((p) => expect(INVITE_STOCKS.some((s) => s.key === `${p}-wine-champagne-mocha`)).toBe(false));
    ['linen', 'pebble', 'heavy'].forEach((p) => ['deep-graphite-pink', 'wine-cherry-blush'].forEach((pk) => expect(INVITE_STOCKS.some((s) => s.key === `${p}-${pk}`)).toBe(p !== 'heavy')));
    expect(INVITE_STOCKS.filter((s) => s.palette && s.stock === 'heavy').map((s) => s.key)).toEqual(['heavy-wine-champagne-mocha', 'heavy-clay-blush']);
    ['linen', 'pebble'].forEach((p) => expect(INVITE_STOCKS.some((s) => s.key === `${p}-clay-blush`)).toBe(false));
    ['linen', 'pebble'].forEach((p) => expect(INVITE_STOCKS.some((s) => s.key === `${p}-wine-noir-caramel`)).toBe(true));
    expect(INVITE_STOCKS.some((s) => s.key === 'heavy-wine-noir-caramel')).toBe(false);
  });
  it('the picker puts each under its own heading: Champagne & Mocha under Paper, beside Heavy ivory', () => {
    const f = Object.fromEntries(INVITE_STOCK_FAMILIES.map((x) => [x.short, x.stocks.map((s) => s.name)]));
    expect(f.Paper).toEqual(['Heavy ivory paper', 'Champagne & Mocha paper', 'Clay & Blush paper']);
    expect(f.Linen).toContain('Noir & Caramel linen');
    expect(f.Leather).toContain('Noir & Caramel leather');
    expect(f.Linen).toContain('Graphite & Neon Pink linen');
    expect(f.Linen).toContain('Cherry & Blush linen');
    expect(f.Leather).toContain('Cherry & Blush leather');
    expect(f.Linen).toHaveLength(10);
    expect(f.Leather).toHaveLength(9);
  });
  it('keys are unique and none collides with a paper, a palette or one of the six', () => {
    const keys = INVITE_STOCKS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.slice(0, 6)).toEqual(['linen-brown', 'linen-navy', 'linen-cream', 'pebble-oxblood', 'pebble-navy', 'heavy-ivory']);
  });
  it('the eight earlier palette stocks keep their keys, grounds and foils exactly', () => {
    const was = { 'linen-deep-forest-marigold': ['#172619', '#E09E25'], 'linen-deep-plum-marigold': ['#490839', '#E09E25'], 'linen-deep-navy-marigold': ['#1B2C3B', '#E09E25'],
      'linen-wine-merlot-cashmere': ['#51121A', '#A4B9CE'], 'pebble-deep-forest-marigold': ['#172619', '#E09E25'], 'pebble-deep-plum-marigold': ['#490839', '#E09E25'],
      'pebble-deep-navy-marigold': ['#1B2C3B', '#E09E25'], 'pebble-wine-merlot-cashmere': ['#51121A', '#A4B9CE'] };
    Object.entries(was).forEach(([k, [ground, foil]]) => expect(INVITE_STOCKS.find((s) => s.key === k)).toMatchObject({ paper: ground, foil, ink: '#F8F1E4' }));
  });
  it('a dark palette stock is dark, so its tone, its impression and its foil rules follow the dark stocks; Champagne is light and takes dark ink', () => {
    NEW.forEach((s) => expect(inviteTone(ev(s.key))).toBe(LIGHT.includes(s.key) ? 'light' : 'dark'));
    expect(INVITE_STOCKS.find((s) => s.key === 'heavy-wine-champagne-mocha')).toMatchObject({ ink: '#2A1D14', sub: '#4d3e32', paper: '#D8C2A8', foil: '#5A4A3E' });
    // Clay & Blush: the palette's literal quiet words, and its foil ADJUSTED from hue #B8674A (3.44:1) to #9B573E (4.57:1).
    expect(INVITE_STOCKS.find((s) => s.key === 'heavy-clay-blush')).toMatchObject({ ink: '#1F1C1B', sub: '#5E5352', paper: '#F7E7E1', foil: '#9B573E', name: 'Clay & Blush paper' });
    expect(contrastRatio('#B8674A', '#F7E7E1')).toBeLessThan(4.5);
    expect(contrastRatio('#9B573E', '#F7E7E1')).toBeGreaterThanOrEqual(4.5);
    // Noir & Caramel: the LIFTED ground (L* 12, hue held), the palette's own cream, quiet and caramel foil.
    ['linen', 'pebble'].forEach((p) => expect(INVITE_STOCKS.find((s) => s.key === `${p}-wine-noir-caramel`)).toMatchObject({ paper: '#231F1B', ink: '#F8F1E4', sub: '#CBC5BA', foil: '#A9855F' }));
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
    expect(lookFoils('pebble-deep-forest-marigold').map((f) => f.name)).toEqual(['Marigold', 'Silver', 'Rose gold', 'Copper', 'Off']);
    expect(inviteStyleLabel('pebble-wine-merlot-cashmere')).toBe('Merlot & Cashmere leather');
  });
});

describe('the Looks deck stays as it was; a worn palette stock rides as her own card', () => {
  const base = inviteLooks(ev('')).map((l) => l.value);
  it('no palette stock is dealt in the deck: a new plan keeps its 22 looks (the six stocks, no more)', () => {
    NEW.forEach((s) => expect(base).not.toContain(s.key));
    // Off since 12/12/2026 (lib/inviteNewLooks): the six stocks are not dealt either, so 16 looks.
    expect(base).toHaveLength(NEW_INVITE_TEXTURES ? 22 : 16 + 16);   // 16 older looks + 16 Deep and bright (lib/inviteNewLooks)
    if (NEW_INVITE_TEXTURES) expect(base.slice(base.indexOf('linen-brown'), base.indexOf('linen-brown') + 6)).toEqual(SIX);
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
  it('each palette stock has one tile under 320 KB (a paper one under 80 KB), and a styles.css rule that draws it', () => {
    const files = fs.readdirSync(dir);
    NEW.forEach((s) => {
      const f = files.filter((x) => x.startsWith(s.key + '__'));
      expect(f).toHaveLength(1);
      expect(fs.statSync(path.join(dir, f[0])).size).toBeLessThan(s.stock === 'heavy' ? 80 * 1024 : 320 * 1024);
      expect(css).toContain(`[data-paper="${s.key}"]::before{ background-image:url("./assets/stocks/${f[0]}")`);
    });
  });
});
