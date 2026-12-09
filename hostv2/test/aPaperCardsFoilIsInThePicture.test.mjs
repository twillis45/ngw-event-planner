// @vitest-environment jsdom
// ─── THE EMAIL PICTURE WEARS THE PAGE'S FOIL (owner report, 12/8/2026: "the gold
// foil on the page is not showing as in the earlier renders") ───────────────────
// On the page the foil is the paper's gradient, painted on the rules (the accent
// rule, the masthead's rule and diamond: styles.css THE PAPERS, --foil). The name
// and labels are the foil's one flat ink (owner 12/2). The picture drew every
// foil part, the rules too, in that one flat ink. A canvas can draw the gradient,
// so the picture now draws it, with the page's stops, on the same three parts.
// Foil off, and a paper with no gradient (Taupe), stay flat, as on the page.
import { describe, it, expect } from 'vitest';
import { inviteCardModel } from '../../src/lib/inviteCard.js';
import { INVITE_PAPERS, paperPalette } from '../../src/lib/inviteTone.js';
import { drawInviteCard, parseFoilGradient } from '../src/inviteCardImage.js';

const ev = (inviteStyle) => ({ id: 'e1', name: 'Ryan’s 50th', type: 'Birthday', date: '2027-03-06', venueAddress: '12 Example Ln', venueCity: 'Springfield', hostName: 'Todd Willis', inviteStyle });

// Draw the real card on a recording canvas; returns every fillRect with its fill.
async function drawn(style) {
  const calls = [];
  const grad = (kind, a) => { const g = { kind, args: a, stops: [], addColorStop(at, c) { g.stops.push([at, c]); } }; return g; };
  const ctx = new Proxy({ calls, fillStyle: '' }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient') return (...a) => grad('linear', a);
      if (k === 'createRadialGradient') return (...a) => grad('radial', a);
      if (k === 'measureText') return (txt) => ({ width: String(txt).length * 7 });
      if (k === 'fillRect') return (x, y, w, h) => calls.push({ x, y, w, h, fill: t.fillStyle });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  const real = document.createElement.bind(document);
  document.createElement = (tag) => (tag === 'canvas'
    ? { width: 0, height: 0, getContext: () => ctx, toBlob: (cb) => cb(new Blob(['x'], { type: 'image/jpeg' })) }
    : real(tag));
  try { await drawInviteCard(inviteCardModel(ev(style))); } finally { document.createElement = real; }
  return calls;
}
const gold = (key) => INVITE_PAPERS.find((p) => p.key === key).foilGradient;

describe('the model carries the foil the page paints', () => {
  it('foil on: the paper’s gradient; foil off and a paper without one: none', () => {
    expect(inviteCardModel(ev('plum-suede')).colors.foilGradient).toBe(gold('plum-suede'));
    expect(inviteCardModel(ev('ivory-paper')).colors.foilGradient).toBe(gold('ivory-paper'));
    expect(inviteCardModel(ev('plum-suede:flat')).colors.foilGradient).toBeUndefined();
    expect(inviteCardModel(ev('taupe-suede')).colors.foilGradient).toBeUndefined();
    expect(inviteCardModel(ev('cloud-clay')).colors.foilGradient).toBeUndefined();
  });
  it('silver and rose gold carry their own metal, as the page does', () => {
    expect(inviteCardModel(ev('plum-suede:silver')).colors.foilGradient).toBe(paperPalette('plum-suede', true, 'silver').foilGradient);
  });
  it('the gradient string parses to the same stops the page has', () => {
    const f = parseFoilGradient(gold('plum-suede'));
    expect(f.deg).toBe(115);
    expect(f.stops.map((s) => s[1])).toEqual(['#C8A05A', '#E6CC8E', '#F4E3AE', '#D8B56C', '#CBA45E', '#EAD39A']);
    expect(f.stops.map((s) => s[0])).toEqual([0, 0.22, 0.4, 0.55, 0.78, 1]);
  });
});

describe('the picture draws the foil on the rules and nowhere else', () => {
  it('Plum suede, foil on: the accent rule, the masthead rule and the diamond are the gradient', async () => {
    const calls = await drawn('plum-suede');
    const accent = calls.find((c) => c.w === 44 && c.h === 2);
    const mast = calls.find((c) => c.h === 1 && c.w > 60);
    const diamond = calls.find((c) => c.w === 6 && c.h === 6);
    for (const r of [accent, mast, diamond]) {
      expect(typeof r.fill).toBe('object');
      expect(r.fill.stops.map((s) => s[1])).toEqual(['#C8A05A', '#E6CC8E', '#F4E3AE', '#D8B56C', '#CBA45E', '#EAD39A']);
    }
  });
  it('foil off: the same three parts are the one flat ink', async () => {
    const calls = await drawn('plum-suede:flat');
    for (const r of [calls.find((c) => c.w === 44 && c.h === 2), calls.find((c) => c.h === 1 && c.w > 60), calls.find((c) => c.w === 6 && c.h === 6)]) {
      expect(r.fill).toBe('#E8D3A0');
    }
  });
  it('Taupe has no gradient on the page, so none in the picture', async () => {
    const calls = await drawn('taupe-suede');
    expect(calls.find((c) => c.w === 44 && c.h === 2).fill).toBe('#EBD6A6');
  });
});
