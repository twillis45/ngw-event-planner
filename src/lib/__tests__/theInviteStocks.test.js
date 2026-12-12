// ─── THE INVITE STOCKS (owner-approved texture study, 12/8–12/10/2026) ────────
// Six textured grounds (Rough linen: brown, navy, cream; Pebble leather:
// oxblood, navy; Heavy ivory paper) ride the papers' mechanism: one stored
// value in event.inviteStyle ('<key>', ':flat', ':silver', ':rose', ':debossed'),
// one parser, the deck, the foil and finish menus. The flat version (the
// email's picture, print, anywhere a texture cannot be drawn) is the ground
// color, the ink and ONE flat foil ink. One gate per stock, measured (WCAG 2).
import {
  INVITE_PAPERS, INVITE_STOCKS, INVITE_STOCK_FAMILIES, INVITE_PALETTES, parseInviteStyle, inviteStyleLabel, invitePaletteFor, inviteTone,
  formatPaper, paperFoils, paperFlat, contrastRatio, GATE,
} from '../inviteTone';
import { inviteLooks, lookFoils, lookFinishes, lookIndexFor, lookColors, sameLook } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';
import { NEW_INVITE_TEXTURES } from '../inviteNewLooks';
// Off since 12/12/2026: no stock is dealt in the deck (theInviteOffersTheOldOptionsForNow in hostv2/test pins that).
const itWhenStocksAreDealt = NEW_INVITE_TEXTURES ? it : it.skip;

const ev = (inviteStyle, over = {}) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle, ...over });
const KEYS = ['linen-brown', 'linen-navy', 'linen-cream', 'pebble-oxblood', 'pebble-navy', 'heavy-ivory'];
const GROUND = { 'linen-brown': '#402B22', 'linen-navy': '#1E2C52', 'linen-cream': '#D1CABA', 'pebble-oxblood': '#401C1D', 'pebble-navy': '#1E2C52', 'heavy-ivory': '#F0E5CF' };
const FOIL = { 'linen-brown': '#C0912E', 'linen-navy': '#BD8E2C', 'linen-cream': '#6F4E19', 'pebble-oxblood': '#B98A2A', 'pebble-navy': '#BD8E2C', 'heavy-ivory': '#855F1F' };

describe('the six stocks, as the study measured them', () => {
  it('Rough linen, Pebble leather, Heavy ivory paper, each ground by name and in order', () => {
    expect(INVITE_STOCKS.filter((s) => !s.palette).map((s) => [s.key, s.name])).toEqual([
      ['linen-brown', 'Brown linen'], ['linen-navy', 'Navy linen'], ['linen-cream', 'Cream linen'],
      ['pebble-oxblood', 'Oxblood leather'], ['pebble-navy', 'Navy leather'], ['heavy-ivory', 'Heavy ivory paper'],
    ]);
    // The six approved stocks head each family, in their order; the palette stocks (theStockColors.test.js) follow them.
    expect(INVITE_STOCK_FAMILIES.map((f) => [f.name, f.stocks.filter((s) => !s.palette).map((s) => s.key)])).toEqual([
      ['Rough linen', ['linen-brown', 'linen-navy', 'linen-cream']], ['Pebble leather', ['pebble-oxblood', 'pebble-navy']], ['Heavy ivory paper', ['heavy-ivory']],
    ]);
  });
  it('carry the study’s flat colors: ground, body ink, quiet ink, one foil ink', () => {
    KEYS.forEach((k) => {
      const f = paperFlat(k);
      expect(f.paper).toBe(GROUND[k]);
      expect(f.foil).toBe(FOIL[k]);
    });
    expect(paperFlat('pebble-oxblood')).toEqual({ paper: '#401C1D', ink: '#F2DBBB', foil: '#B98A2A' });
    expect(INVITE_STOCKS.find((s) => s.key === 'pebble-navy').sub).toBe('#D9C4A8');
    expect(INVITE_STOCKS.find((s) => s.key === 'heavy-ivory')).toMatchObject({ ink: '#2A1D14', sub: '#5E4B3C' });
  });
  it('no stock key is a paper or a palette key', () => {
    const taken = new Set([...INVITE_PAPERS.map((p) => p.key), ...INVITE_PALETTES.map((p) => p.key)]);
    KEYS.forEach((k) => expect(taken.has(k)).toBe(false));
  });
});

describe('every flat pair clears 4.5:1, one gate per stock', () => {
  KEYS.forEach((k) => {
    it(k, () => {
      const c = invitePaletteFor(ev(k));
      expect(contrastRatio(c.ink, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.sub, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.foilInk, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
      // The foil's display floor is 3:1: every stop of the gradient, and the field edge.
      c.foilGradient.match(/#[0-9a-f]{6}/gi).forEach((h) => expect(contrastRatio(h, c.paper)).toBeGreaterThanOrEqual(3));
      expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
    });
    ['silver', 'rose'].forEach((m) => {
      it(`${k} in ${m}: the label, the Yes button, the edges and the rules clear their gates on this ground`, () => {
        const c = invitePaletteFor(ev(`${k}:${m}`));
        expect(contrastRatio(c.hue, c.paper)).toBeGreaterThanOrEqual(GATE.text);
        expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
        expect(contrastRatio(c.outline, c.paper)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
        c.foilGradient.match(/#[0-9a-f]{6}/gi).forEach((h) => expect(contrastRatio(h, c.paper)).toBeGreaterThanOrEqual(3));
      });
    });
  });
});

describe('one parser reads a stock like a paper', () => {
  it('foil on, foil off, silver, rose gold, debossed where offered', () => {
    expect(parseInviteStyle('linen-brown')).toEqual({ kind: 'paper', key: 'linen-brown', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('pebble-navy:flat')).toMatchObject({ foil: false });
    expect(parseInviteStyle('pebble-oxblood:rose:debossed')).toMatchObject({ metal: 'rose', press: 'debossed' });
    expect(parseInviteStyle('linen-navy:silver')).toMatchObject({ metal: 'silver' });
  });
  it('embossed has no relief: unpressed reads as the stock as it is; Debossed only where offered', () => {
    expect(parseInviteStyle('linen-brown:unpressed').press).toBe('embossed');
    expect(parseInviteStyle('heavy-ivory:debossed').press).toBe('embossed');
    expect(parseInviteStyle('linen-cream:debossed').press).toBe('embossed');
  });
  it('names it the way the deck does; tone follows the ground', () => {
    expect(inviteStyleLabel('linen-brown')).toBe('Brown linen');
    expect(inviteStyleLabel('pebble-oxblood:silver')).toBe('Oxblood leather · Silver');
    expect(inviteStyleLabel('heavy-ivory:rose')).toBe('Heavy ivory paper · Rose gold');
    ['linen-brown', 'linen-navy', 'pebble-oxblood', 'pebble-navy'].forEach((k) => expect(inviteTone(ev(k))).toBe('dark'));
    ['linen-cream', 'heavy-ivory'].forEach((k) => expect(inviteTone(ev(k))).toBe('light'));
  });
  it('the page wears the stock: its ground, its words, its foil ink, and says it is a stock', () => {
    expect(invitePaletteFor(ev('linen-navy'))).toMatchObject({ key: 'linen-navy', paper: '#1E2C52', ink: '#F2DBBB', hue: '#BD8E2C', dark: true, stock: 'linen', finish: 'linen' });
    expect(invitePaletteFor(ev('heavy-ivory:flat'))).toMatchObject({ foil: false, stock: 'heavy', dark: false });
    expect(invitePaletteFor(ev('plum-suede')).stock).toBeUndefined();
  });
});

describe('nothing saved before changes', () => {
  // Golden values: what every value that existed before the stocks parses to.
  const OLD = {
    '': { kind: 'legacy', value: '' }, bright: { kind: 'legacy', value: 'bright' }, elegant: { kind: 'legacy', value: 'elegant' },
    auto: { kind: 'auto' }, 'cloud-clay': { kind: 'palette', key: 'cloud-clay', arrangement: 0 }, 'teal-orange:4': { kind: 'palette', key: 'teal-orange', arrangement: 4 },
    'plum-suede': { kind: 'paper', key: 'plum-suede', foil: true, metal: 'gold', press: 'embossed' },
    'taupe-suede:flat': { kind: 'paper', key: 'taupe-suede', foil: false, metal: 'gold', press: 'embossed' },
    'ivory-paper:rose:debossed': { kind: 'paper', key: 'ivory-paper', foil: true, metal: 'rose', press: 'debossed' },
    'ivory-paper:flat:unpressed': { kind: 'paper', key: 'ivory-paper', foil: false, metal: 'gold', press: 'flat' },
    'plum-suede:silver:unpressed': { kind: 'paper', key: 'plum-suede', foil: true, metal: 'silver', press: 'flat' },
    'plum-suede:2': { kind: 'legacy', value: '' }, 'no-such-paper': { kind: 'legacy', value: '' }, 'linen-brown:2': { kind: 'legacy', value: '' },
  };
  Object.entries(OLD).forEach(([v, want]) => it(`'${v}' reads as it did`, () => expect(parseInviteStyle(v)).toEqual(want)));
  it('the three papers keep their order, colors and finishes menu', () => {
    expect(INVITE_PAPERS.map((p) => p.key)).toEqual(['plum-suede', 'taupe-suede', 'ivory-paper']);
    expect(lookFinishes('ivory-paper:rose').map((f) => f.name)).toEqual(['Flat', 'Embossed', 'Debossed']);
    expect(paperFoils('plum-suede').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold']);
    expect(formatPaper('plum-suede', true, 'gold', 'embossed')).toBe('plum-suede');
  });
  itWhenStocksAreDealt('the deck keeps every earlier look in its earlier order; the stocks come after the papers', () => {
    const before = inviteLooks(ev('')).map((l) => l.value).filter((v) => !KEYS.includes(v));
    const all = inviteLooks(ev('')).map((l) => l.value);
    expect(all.indexOf('ivory-paper')).toBeLessThan(all.indexOf('linen-brown'));
    expect(all.slice(all.indexOf('linen-brown'), all.indexOf('linen-brown') + 6)).toEqual(KEYS);
    expect(before.indexOf('auto')).toBeLessThan(before.indexOf('plum-suede'));
    expect(before.indexOf('plum-suede')).toBeLessThan(before.indexOf('ivory-paper'));
    KEYS.forEach((k) => expect(all.filter((v) => v === k)).toHaveLength(1));
  });
});

describe('the picker', () => {
  it('lists each stock once and opens on her stock with her foil and finish', () => {
    const looks = inviteLooks(ev('pebble-navy:rose:debossed'));
    expect(looks[lookIndexFor(looks, 'pebble-navy:rose:debossed')].value).toBe('pebble-navy:rose:debossed');
    expect(looks.filter((l) => l.name === 'Navy leather')).toHaveLength(1);
  });
  it('a stock has Gold, Silver, Rose gold, Copper, Off (the light stocks: Antique gold, Pewter, Rose gold, Copper, Off; Cream linen keeps Antique gold and Off)', () => {
    expect(lookFoils('linen-brown').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold', 'Copper', 'Off']);
    expect(lookFoils('heavy-ivory').map((f) => f.name)).toEqual(['Antique gold', 'Pewter', 'Rose gold', 'Copper', 'Off']);
  });
  it('the finish: Embossed (foil letters, no relief) and Debossed with foil; Flat and Debossed without; none where it is not offered', () => {
    expect(lookFinishes('linen-brown')).toEqual([{ value: 'linen-brown', name: 'Embossed' }, { value: 'linen-brown:debossed', name: 'Debossed' }]);
    expect(lookFinishes('pebble-oxblood:flat').map((f) => f.name)).toEqual(['Flat', 'Debossed']);
    expect(lookFinishes('linen-cream')).toEqual([]);
    expect(lookFinishes('heavy-ivory')).toEqual([]);
  });
  it('a stock’s tile wears its ground and foil ink; foil on and off are two looks', () => {
    expect(lookColors(ev(''), 'linen-navy')).toMatchObject({ paper: '#1E2C52', ink: '#F2DBBB', accent: '#BD8E2C' });
    expect(sameLook('linen-navy', 'linen-navy:flat')).toBe(false);
  });
});

describe('the email’s picture of a stock is flat: ground, ink, one flat foil ink', () => {
  KEYS.forEach((k) => it(k, () => {
    ['', ':flat', ':silver'].forEach((suffix) => {
      const c = inviteCardModel(ev(k + suffix)).colors;
      expect(c).toMatchObject({ paperHex: GROUND[k], flat: true, ink: paperFlat(k).ink });
      expect(c.foilGradient).toBeUndefined();   // one flat ink: not even the rules' gradient
      expect(c.name).toBe(c.hue);
    });
    expect(inviteCardModel(ev(k)).colors).toMatchObject({ name: FOIL[k], hue: FOIL[k] });
  }));
  it('a paper’s picture still carries its rules’ gradient (unchanged)', () => {
    expect(inviteCardModel(ev('plum-suede')).colors.foilGradient).toMatch(/^linear-gradient/);
  });
});

// The tiles (one JPEG per stock, web-sized, named for source and params) and the stylesheet's use of them
// are guarded in hostv2/test/theStockTilesAreWebSized.test.mjs; the drawing itself by e2e/aStockIsDrawnFromItsTile.spec.mjs.
