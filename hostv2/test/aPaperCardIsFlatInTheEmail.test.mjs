// ─── A PAPER CARD IS FLAT IN THE EMAIL'S PICTURE (round 2b, coordinator
// 12/4/2026: "email, OG image and print each get an honest flat version") ────
// The invite email leads with a picture the host's app draws (drawInviteCard).
// A picture cannot carry foil or suede, so a paper card is drawn FLAT: the
// paper's own color edge to edge, its words in its ink, the foil (the name,
// the labels, the rules) in the foil's one ink. No gradient, no grain, no
// letterpress shadow. Its labels are in sentence case, as on the guest card
// (coordinator: "When", "Where", no capitals). A palette's picture is
// unchanged. The colors each pass 4.5:1 (lib theInvitePapers.test.js).
import { describe, it, expect } from 'vitest';
import { drawPaper, planInviteCard } from '../src/inviteCardImage.js';
import { inviteCardModel } from '../../src/lib/inviteCard.js';

// A canvas context that records what is drawn.
const recorder = () => {
  const calls = [];
  const grad = () => ({ addColorStop: () => {} });
  const ctx = {
    calls, fillStyle: '', strokeStyle: '', lineWidth: 1, filter: 'none', globalCompositeOperation: 'source-over', font: '',
    save: () => {}, restore: () => {}, beginPath: () => {}, rect: () => {}, clip: () => {}, translate: () => {}, scale: () => {},
    createLinearGradient: (...a) => { calls.push(['linear', ...a]); return grad(); },
    createRadialGradient: (...a) => { calls.push(['radial', ...a]); return grad(); },
    fillRect: (...a) => calls.push(['fillRect', typeof ctx.fillStyle === 'string' ? ctx.fillStyle : 'gradient', ...a]),
    strokeRect: (...a) => calls.push(['strokeRect', ...a]),
    drawImage: (...a) => calls.push(['drawImage', ...a]),
    measureText: (t) => ({ width: String(t).length * 7 }),
  };
  return ctx;
};
const GRAIN = { width: 1140, height: 2400 };
const ev = (inviteStyle) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', venueAddress: '12 Example Ln', venueCity: 'Springfield', hostName: 'Sam', inviteStyle });

describe('the paper under a paper card’s picture', () => {
  for (const style of ['plum-suede', 'taupe-suede', 'ivory-paper', 'plum-suede:flat', 'linen-brown', 'pebble-navy:silver', 'heavy-ivory:flat']) {   // + the stocks (12/10/2026): flat, no grain
    it(`${style}: one flat fill of the paper’s color, no gradient, no grain`, () => {
      const c = inviteCardModel(ev(style)).colors;
      const ctx = recorder();
      drawPaper(ctx, 380, 600, c.paper === 'dark', GRAIN, c.paperHex, c.flat);
      expect(ctx.calls.filter((k) => k[0] === 'linear' || k[0] === 'radial')).toEqual([]);
      expect(ctx.calls.filter((k) => k[0] === 'drawImage')).toEqual([]);
      const fills = ctx.calls.filter((k) => k[0] === 'fillRect');
      expect(fills.length).toBeGreaterThan(0);
      fills.forEach((f) => expect(f[1]).toBe(c.paperHex));
    });
  }
  it('a palette’s paper keeps its gradients and grain (unchanged)', () => {
    const c = inviteCardModel(ev('cloud-clay')).colors;
    const ctx = recorder();
    drawPaper(ctx, 380, 600, false, GRAIN, c.paperHex, c.flat);
    expect(ctx.calls.some((k) => k[0] === 'linear')).toBe(true);
    expect(ctx.calls.some((k) => k[0] === 'drawImage')).toBe(true);
  });
});

describe('a paper card’s labels are in sentence case', () => {
  it('When and Where, not WHEN and WHERE; a palette’s stay as they were', () => {
    const paper = planInviteCard(recorder(), inviteCardModel(ev('plum-suede')), null, null).ops.filter((o) => o.k === 'label').map((o) => o.text);
    expect(paper).toEqual(expect.arrayContaining(['When', 'Where']));
    const pal = planInviteCard(recorder(), inviteCardModel(ev('cloud-clay')), null, null).ops.filter((o) => o.k === 'label').map((o) => o.text);
    expect(pal).toEqual(expect.arrayContaining(['WHEN', 'WHERE']));
  });
});
