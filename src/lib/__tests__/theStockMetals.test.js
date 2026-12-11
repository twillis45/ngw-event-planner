// ─── EVERY STOCK'S FOIL MENU IS CORRECT (owner, 12/11/2026: "make sure metallic and foil options are correct and added") ─
// For every stock and every foil its menu offers (its own foil first, then Silver, Rose gold, Copper where it clears the gates, then Off):
//   · the flat gates: label ink (title, labels, links) 4.5:1 on the ground; the Yes button's words 4.5:1 on its fill; outline, field edge
//     and every stop of the rules' gradient 3:1;
//   · the email's / print picture draws ONE flat foil ink (no gradient), the ink the page's title wears;
//   · the first foil is named for what it is (the palette's foil color, or Gold / Antique gold where the ink is a gold), never "Gold" on a pink;
//   · a saved ':silver' / ':rose' / ':copper' on a stock that does not offer it parses to that stock's own foil, and renders it.
// Textured legibility (foil p5 >= 3.0 on the rendered ground) is measured by the study tools: docs/STOCKS.md, "Foils and metals".
import {
  INVITE_STOCKS, parseInviteStyle, inviteStyleLabel, invitePaletteFor, paperFoils, formatPaper, paperFlat, contrastRatio, GATE,
} from '../inviteTone';
import { lookFoils } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';

const ev = (inviteStyle) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle });
const suffix = (m) => (m === 'gold' ? '' : `:${m}`);
const NAMES = {
  'linen-brown': 'Gold', 'linen-navy': 'Gold', 'linen-cream': 'Antique gold', 'pebble-oxblood': 'Gold', 'pebble-navy': 'Gold', 'heavy-ivory': 'Antique gold',
  'deep-forest-marigold': 'Marigold', 'deep-plum-marigold': 'Marigold', 'deep-navy-marigold': 'Marigold', 'wine-merlot-cashmere': 'Cashmere',
  'deep-graphite-pink': 'Neon pink', 'wine-cherry-blush': 'Blush', 'wine-champagne-mocha': 'Mocha', 'wine-noir-caramel': 'Caramel', 'clay-blush': 'Clay',
};
const firstName = (s) => NAMES[s.palette] || NAMES[s.key];

describe('the first foil is named for what it is', () => {
  INVITE_STOCKS.forEach((s) => it(`${s.key}: ${firstName(s)}`, () => {
    expect(paperFoils(s.key)[0]).toEqual({ metal: 'gold', name: firstName(s) });
    expect(lookFoils(s.key).map((f) => f.name)[0]).toBe(firstName(s));
    expect(lookFoils(s.key).slice(-1)[0].name).toBe('Off');
  }));
  it('no pink, blush or clay foil is labeled Gold', () => {
    INVITE_STOCKS.filter((s) => /pink|blush|clay|cashmere|mocha|caramel/.test(s.key)).forEach((s) => expect(paperFoils(s.key)[0].name).not.toMatch(/gold/i));
  });
  it('a name fits one line in the 390 px picker (short)', () => {
    INVITE_STOCKS.forEach((s) => paperFoils(s.key).forEach((f) => expect(f.name.length).toBeLessThanOrEqual(12)));
  });
});

describe('every foil a stock offers holds its flat gates, and its picture is one flat ink', () => {
  INVITE_STOCKS.forEach((s) => paperFoils(s.key).forEach(({ metal }) => it(`${s.key} in ${metal}`, () => {
    const k = s.key + suffix(metal);
    expect(parseInviteStyle(k)).toMatchObject({ kind: 'paper', key: s.key, foil: true, metal });
    const c = invitePaletteFor(ev(k));
    expect(c.metal).toBe(metal);
    expect(contrastRatio(c.foilInk, c.paper)).toBeGreaterThanOrEqual(GATE.text);
    expect(contrastRatio(c.hue, c.paper)).toBeGreaterThanOrEqual(GATE.text);
    expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
    expect(contrastRatio(c.outline, c.paper)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
    c.foilGradient.match(/#[0-9a-f]{6}/gi).forEach((h) => expect(contrastRatio(h, c.paper)).toBeGreaterThanOrEqual(3));
    const m = inviteCardModel(ev(k)).colors;
    expect(m).toMatchObject({ paperHex: s.paper, flat: true, ink: paperFlat(s.key).ink, hue: c.foilInk, name: c.foilInk });
    expect(m.foilGradient).toBeUndefined();
    expect(contrastRatio(m.name, m.paperHex)).toBeGreaterThanOrEqual(GATE.text);
    expect(inviteStyleLabel(k)).toBe(metal === 'gold' ? s.name : `${s.name} · ${paperFoils(s.key).find((f) => f.metal === metal).name}`);
  })));
});

describe('Copper: a saved key shape like Silver and Rose gold', () => {
  it('parses as a metal; old values read as they did', () => {
    expect(parseInviteStyle('linen-brown:copper')).toEqual({ kind: 'paper', key: 'linen-brown', foil: true, metal: 'copper', press: 'embossed' });
    expect(parseInviteStyle('pebble-oxblood:copper:debossed')).toMatchObject({ metal: 'copper', press: 'debossed' });
    expect(formatPaper('linen-brown', true, 'copper')).toBe('linen-brown:copper');
    expect(parseInviteStyle('linen-brown:silver').metal).toBe('silver');
  });
  it('is offered on dark stocks in the menu order: own foil, Silver, Rose gold, Copper, Off', () => {
    expect(lookFoils('linen-brown').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold', 'Copper', 'Off']);
  });
});

// The audit of 12/11/2026 (docs/STOCKS.md, "Foils and metals"): label ink p5 on the textured ground, bar 3.0, easing capped at 45% from the metal's own ink.
// Every metal passes on every stock except Cream linen, whose weave puts dark threads under the copy (its own gold measures 1.54, the approved stock's
// study calibration); there Silver, Rose gold and Copper would need 54 to 55% easing (near black) and are left out of its menu.
const OMITTED = { 'linen-cream': ['silver', 'rose', 'copper'] };
describe('the audit: which metals each stock offers', () => {
  INVITE_STOCKS.forEach((s) => it(s.key, () => {
    const want = ['gold', 'silver', 'rose', 'copper'].filter((m) => !(OMITTED[s.key] || []).includes(m));
    expect(paperFoils(s.key).map((f) => f.metal)).toEqual(want);
  }));
  it('Cream linen keeps its own foil and Off', () => {
    expect(lookFoils('linen-cream').map((f) => f.name)).toEqual(['Antique gold', 'Off']);
  });
});

describe('a saved value for a metal the stock does not offer reads as that stock\'s own foil, and renders it', () => {
  ['silver', 'rose', 'copper'].forEach((m) => it(`linen-cream:${m}`, () => {
    expect(parseInviteStyle(`linen-cream:${m}`)).toEqual({ kind: 'paper', key: 'linen-cream', foil: true, metal: 'gold', press: 'embossed' });
    expect(invitePaletteFor(ev(`linen-cream:${m}`))).toEqual(invitePaletteFor(ev('linen-cream')));
    expect(inviteStyleLabel(`linen-cream:${m}`)).toBe('Cream linen');
    expect(formatPaper('linen-cream', true, m)).toBe('linen-cream');
    expect(inviteCardModel(ev(`linen-cream:${m}`)).colors).toEqual(inviteCardModel(ev('linen-cream')).colors);
  }));
  it('foil off stays off, and a stock that offers the metal keeps it', () => {
    expect(parseInviteStyle('linen-cream:flat')).toMatchObject({ foil: false, metal: 'gold' });
    expect(parseInviteStyle('linen-brown:rose')).toMatchObject({ foil: true, metal: 'rose' });
  });
  it('a paper (not a stock) still reads ":copper" as the unknown value it always was', () => {
    expect(parseInviteStyle('plum-suede:copper')).toEqual({ kind: 'legacy', value: '' });
    expect(paperFoils('plum-suede').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold']);
  });
});
