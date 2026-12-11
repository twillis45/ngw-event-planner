// ─── THE TITLE'S FOIL (prototype, owner approved scoping 12/11/2026: "Yes title") ──
// A stock with foil on draws its TITLE (and nothing else) as the chosen metal's gradient: a mirror on a dark stock,
// a restrained leaf on a light one. This relaxes the owner's 12/1-12/2/2026 ruling ("Don't want copy to have gradient
// on top") for the title only. The gate is measured: every stop of the drawn gradient holds 3:1 against the stock's
// textured ground under the title at its worst 5% (TITLE_GROUND, measured on the rendered tile by
// hostv2/scripts/measureTitleGround.py), and the gradient's mean holds the flat foil ink's own ratio. The email's picture,
// print and the flat card stay ONE flat foil ink. Everything is re-measured here from the drawn gradient string, not
// from titleFoil's own numbers.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { INVITE_STOCKS, paperPalette, invitePaletteFor, parseInviteStyle, titleFoil, TITLE_BAR, contrastRatio } from '../inviteTone';
import { TITLE_GROUND } from '../inviteTitleGround';
import { inviteCardModel } from '../inviteCard';

const METALS = ['gold', 'silver', 'rose', 'copper'];
const ev = (inviteStyle) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle, venue: 'Example Hall', hostName: 'Dana Example' });
const style = (key, metal) => (metal === 'gold' ? key : `${key}:${metal}`);
const ALL = INVITE_STOCKS.flatMap((s) => METALS.map((m) => [s.key, m]));
const chan = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16));
const Y = (h) => { const [r, g, b] = chan(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const parse = (g) => [...g.matchAll(/(#[0-9a-f]{6}) (\d+(?:\.\d+)?)%/g)].map((m) => [m[1], Number(m[2])]);
// Worst ratio of one color on the stock's ground under the title (the study's p5).
const worst = (hex, key, dark) => { const g = TITLE_GROUND[key], y = Y(hex); return dark ? (y + 0.05) / (g.p95 + 0.05) : (g.p5 + 0.05) / (y + 0.05); };
// Mean of a piecewise-linear sRGB gradient over its length, from its stops (an exact area mean).
const meanOf = (stops) => { const m = [0, 0, 0]; for (let i = 1; i < stops.length; i++) { const w = (stops[i][1] - stops[i - 1][1]) / 100, a = chan(stops[i - 1][0]), b = chan(stops[i][0]); for (let k = 0; k < 3; k++) m[k] += w * (a[k] + b[k]) / 2; } return '#' + m.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };

describe('the title foil: every stock and metal is measured, and the gate holds on what is drawn', () => {
  it('eighty-eight combinations (22 stocks x gold, silver, rose gold, copper; Cream linen's three omitted metals read as its gold); each passes, is adjusted, or falls back to solid ink', () => {
    expect(ALL).toHaveLength(88);
    const c = { pass: 0, adjusted: 0, solid: 0 };
    ALL.forEach(([k, m]) => { c[titleFoil(k, m).status] += 1; });
    expect(c.pass + c.adjusted + c.solid).toBe(88);
    // Pinned (docs/STOCKS.md, "The title's foil"): a change to a stop, a gate or a tile moves these and must be read.
    expect(c).toEqual({ pass: 10, adjusted: 74, solid: 4 });
    // Cream linen: its flat foil ink is itself under 3:1 at the worst 5% of that ground (about 2.3), so no gradient of it can clear the bar.
    METALS.forEach((m) => expect(titleFoil('linen-cream', m)).toMatchObject({ status: 'solid', gradient: null }));
    expect(c.solid).toBe(4);
  });
  it.each(ALL)('%s, %s: every drawn stop holds 3:1 at the ground’s worst 5%, and the mean holds the flat foil ratio', (key, metal) => {
    const pal = paperPalette(key, true, metal);
    const tf = titleFoil(key, metal);
    if (tf.status === 'solid') { expect(pal.titleFoil).toBeUndefined(); return; }
    expect(pal.titleFoil).toBe(tf.gradient);
    const stops = parse(tf.gradient);
    expect(stops.length).toBeGreaterThanOrEqual(5);
    stops.forEach(([hex]) => expect(worst(hex, key, pal.dark)).toBeGreaterThanOrEqual(TITLE_BAR));
    expect(contrastRatio(meanOf(stops), pal.paper)).toBeGreaterThanOrEqual(contrastRatio(pal.foilInk, pal.paper) - 0.005);
    // It is a metal, not a flat ink: the highlight clears the shadow by a visible step.
    const ys = stops.map(([h]) => Y(h));
    expect((Math.max(...ys) + 0.05) / (Math.min(...ys) + 0.05)).toBeGreaterThanOrEqual(1.25);
  });
  it('the ground table is the tile: each measured tile still hashes to what was measured', () => {
    const dir = path.join(__dirname, '../../../hostv2/src/assets/stocks');
    const files = fs.readdirSync(dir);
    expect(Object.keys(TITLE_GROUND).sort()).toEqual(INVITE_STOCKS.map((s) => s.key).sort());
    Object.entries(TITLE_GROUND).forEach(([key, g]) => {
      const f = files.find((n) => n.startsWith(key + '__'));
      if (!f) throw new Error(`no tile for ${key}`);
      expect([key, crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex')]).toEqual([key, g.sha256]);   // changed tile: run hostv2/scripts/measureTitleGround.py
    });
  });
});

describe('only a foil-on stock title wears it; every other value is as it was', () => {
  it('foil off, Debossed and a paper that is not a stock carry no title gradient', () => {
    INVITE_STOCKS.forEach((s) => {
      expect(paperPalette(s.key, false, 'gold').titleFoil).toBeUndefined();
      expect(paperPalette(s.key, true, 'gold', 'debossed').titleFoil).toBeUndefined();
    });
    ['ivory-paper', 'plum-suede', 'taupe-suede'].forEach((k) => ['gold', 'silver', 'rose'].forEach((m) => expect(paperPalette(k, true, m).titleFoil).toBeUndefined()));
    expect(invitePaletteFor(ev('linen-navy:flat')).titleFoil).toBeUndefined();
    expect(invitePaletteFor(ev('linen-navy')).titleFoil).toMatch(/^linear-gradient\(115deg,/);
  });
  it('a saved value reads as it did: the same keys, the same flat inks, only the title gains the gradient', () => {
    expect(parseInviteStyle('linen-navy')).toEqual({ kind: 'paper', key: 'linen-navy', foil: true, metal: 'gold', press: 'embossed' });
    expect(parseInviteStyle('pebble-oxblood:silver')).toMatchObject({ metal: 'silver', foil: true });
    expect(parseInviteStyle('linen-brown:flat')).toMatchObject({ foil: false });
    expect(paperPalette('linen-navy', true, 'gold')).toMatchObject({ hue: '#BD8E2C', foilInk: '#BD8E2C', line: '#BD8E2C' });
  });
});

describe('the email’s picture, print and the flat card stay ONE flat foil ink', () => {
  it.each(ALL)('%s, %s: the card model names the flat foil ink for its title and carries no gradient of any kind', (key, metal) => {
    const pal = paperPalette(key, true, metal);
    const model = inviteCardModel(ev(style(key, metal)));
    expect(model.colors.name).toBe(pal.foilInk);
    expect(model.colors.hue).toBe(pal.foilInk);
    expect(model.colors.flat).toBe(true);
    expect(model.colors.foilGradient).toBeUndefined();
    expect(JSON.stringify(model)).not.toMatch(/gradient|titleFoil/i);
  });
  it('the picture’s title is painted from the model’s flat name ink, never from the page’s title gradient', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../../hostv2/src/inviteCardImage.js'), 'utf8');
    expect(src).not.toMatch(/titleFoil/);
  });
});
