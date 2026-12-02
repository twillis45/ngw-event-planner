// ─── THE DARK PAPERS ARE DEEP, AND EVERY ONE IS OFFERED (owner, 12/1–12/2/2026) ──
//
// Owner, on the renders: "Darker color papers don't have enough saturation, too
// washed", then "offer all of them and build it" for the sixteen dark papers the
// palettes can make; then "make sure we have rich burgundy, deep purple, deep
// orange paper too" (three palettes added). What this pins:
//   - a dark paper keeps its hue and lightness and gains saturation; a light
//     paper, and every ink, is exactly today's;
//   - the approved dark arrangements are offered, and Cloud & Clay's terracotta
//     (no accent reaches 4.5:1 on it) is not;
//   - every offered arrangement clears AA against the paper AS DRAWN: its own
//     lit top and shaded foot from inviteSheetVars, not an older estimate.
import {
  INVITE_PALETTES, arrangementsFor, inviteSheetVars, contrastRatio, tintHex,
} from '../inviteTone';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const hsl = (h) => {
  const [r, g, b] = rgb(h); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
  return [hh * 60, s, l];
};
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

const DARK = ['cloud-clay:2', 'ecru-sky:2', 'ecru-sky:4', 'butter-berry:2', 'butter-berry:4', 'sage-mauve:2', 'sage-mauve:4',
  'clay-blush:2', 'clay-blush:3', 'clay-blush:4', 'midnight-gold:2', 'midnight-gold:4', 'forest-oxblood:2', 'forest-oxblood:4',
  'dusty-silver:2', 'dusty-silver:4',
  // The deep ones (owner, 12/2/2026): rich burgundy, deep purple, deep (burnt) orange.
  'burgundy-champagne:2', 'burgundy-champagne:4', 'aubergine-lilac:2', 'aubergine-lilac:3', 'aubergine-lilac:4',
  'teal-orange:2', 'teal-orange:4'];
const all = () => INVITE_PALETTES.flatMap((p) => arrangementsFor(p).map((a) => ({ p, a, key: p.key + ':' + a.index })));

describe('the dark papers', () => {
  test('there is a rich burgundy, a deep purple and a deep orange paper', () => {
    const papers = all().filter(({ a }) => a.dark).map(({ a }) => hsl(a.paper));
    const has = (lo, hi, minS) => papers.some(([h, s]) => (lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi) && s >= minS);
    expect({ burgundy: has(330, 355, 0.55), purple: has(255, 285, 0.5), orange: has(18, 30, 0.6) }).toEqual({ burgundy: true, purple: true, orange: true });
  });
  test('every approved dark paper is offered, and nothing else dark is', () => {
    expect(all().filter(({ a }) => a.dark).map(({ key }) => key).sort()).toEqual([...DARK].sort());
  });
  test('Cloud & Clay’s terracotta is not a paper (no accent reaches 4.5:1 on it)', () => {
    expect(arrangementsFor('cloud-clay').some((a) => a.index === 4 || a.index === 5)).toBe(false);
  });
  test('a dark paper keeps its hue and lightness and gains saturation', () => {
    for (const { p, a, key } of all().filter(({ a }) => a.dark)) {
      const raw = p[a.order[0]];
      const [h0, s0, l0] = hsl(raw), [h1, s1, l1] = hsl(a.paper);
      expect({ key, hue: hueGap(h0, h1) <= 3, light: Math.abs(l0 - l1) <= 0.02, deeper: s1 >= s0 + 0.04 || s1 >= 0.6 })
        .toEqual({ key, hue: true, light: true, deeper: true });
    }
  });
  test('a light paper, and the ink on it, is exactly today’s', () => {
    for (const { p, a } of all().filter(({ a }) => !a.dark)) {
      expect([a.paper, a.ink, a.accent].every((c) => [p.paper, p.ink, p.accent].includes(c))).toBe(true);
    }
  });
});

describe('the paper as drawn', () => {
  test('a light paper lifts 12% at the top; a dark one 3%, and settles 5% at the foot', () => {
    const light = inviteSheetVars({ ...arrangementsFor('cloud-clay')[0], dark: false });
    expect(light['--paper-top']).toBe(tintHex('#fbfaf7', 0.12));
    const d = arrangementsFor('midnight-gold').find((a) => a.index === 2);
    const dark = inviteSheetVars({ ...d, dark: true });
    expect(dark['--paper-top']).toBe(tintHex(d.paper, 0.03));
    expect(dark['--paper-foot']).toBe(tintHex(d.paper, -0.05));
  });
  test('every offered arrangement clears AA against its paper, its top and its foot', () => {
    const fails = [];
    for (const { a, key } of all()) {
      const v = inviteSheetVars(a);
      const papers = [v['--stock-paper'], v['--paper-top'], v['--paper-foot']];
      const worst = (fg) => Math.min(...papers.map((bg) => contrastRatio(fg, bg)));
      const m = { title: worst(a.ink), body: worst(a.ink), sub: worst(a.sub), accent: worst(a.accent), yes: contrastRatio(a.onAccent, a.accent) };
      const floor = { title: 3, body: 4.5, sub: 4.5, accent: 4.5, yes: 4.5 };
      for (const k of Object.keys(m)) if (m[k] < floor[k]) fails.push(`${key} ${k} ${m[k].toFixed(2)}`);
    }
    expect(fails).toEqual([]);
  });
});
