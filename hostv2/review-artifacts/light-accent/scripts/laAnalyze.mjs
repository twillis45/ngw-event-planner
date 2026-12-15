// Reads review-artifacts/light-accent/data/*.json (written by e2e/zzLightAccent.spec.mjs) and prints the tables for
// docs/audits/2026-12-14_LIGHT_ACCENT.md. Run: node hostv2/review-artifacts/light-accent/scripts/laAnalyze.mjs [consumers|lips|lights|screens]
import fs from 'node:fs';
import { colorsIn, oklch, wcag, over, dE, hex, family } from './laColor.mjs';

const DIR = process.env.LA_DATA || new URL('../data/', import.meta.url).pathname;
const files = fs.readdirSync(DIR).filter((f) => !/reached/.test(f) && f.endsWith('.json'));
const recs = files.map((f) => JSON.parse(fs.readFileSync(DIR + f, 'utf8')));
const mode = process.argv[2] || 'all';
const f3 = (x) => x.toFixed(3);
const f2 = (x) => x.toFixed(2);
const ok = (c) => { const k = oklch(c); return `L${f3(k.L)} C${f3(k.C)}`; };

// ── component classifier for a diff row ──
const comp = (r) => { const s = r.d + ' ' + r.w + ' ' + r.dat;
  if (/srail/.test(s)) return 'rail row / tile';
  if (/led|dot|pulse|light|optdot/i.test(r.d)) return 'LED / dot';
  if (/sheet/.test(s) && /button|cta|key/.test(r.d)) return 'sheet / panel button';
  if (/cta/.test(r.d + r.w) || /data-shell-cta/.test(r.dat)) return 'primary CTA';
  if (/yp-row/.test(s)) return 'Your plan key';
  if (/^button|neu-key|\bkey\b|neu-fl-key|neu-hr-lit/.test(r.d)) return 'key / button (other)';
  if (/chip|pill|tag/.test(r.d)) return 'chip / pill';
  if (/^a\b|link/.test(r.d)) return 'link';
  return 'other';
};
const propKind = (ch) => { const k = Object.keys(ch).map((x) => x.replace(/^::(before|after)/, '$1:')); return [...new Set(k.map((x) => x.replace(/^(before:|after:)/, (m) => m)))]; };

const consumers = (which) => {
  const groups = {};
  for (const r of recs) { if (r.theme !== 'light') continue; const rows = r[which]; if (!rows) continue;
    for (const d of rows) { const c = comp(d); const g = (groups[c] ||= { n: 0, props: new Set(), ex: [], screens: new Set() });
      g.n++; Object.keys(d.ch).forEach((p) => g.props.add(p)); g.screens.add(r.screen + '@' + r.vp); if (g.ex.length < 3) g.ex.push(d.d.slice(0, 40) + (d.t ? ' "' + d.t + '"' : '')); } }
  console.log(`\n### consumers (${which})\n| component | changed elements (sum over screens) | properties that changed | screens | examples |\n|---|---|---|---|---|`);
  for (const [c, g] of Object.entries(groups).sort((a, b) => b[1].n - a[1].n)) console.log(`| ${c} | ${g.n} | ${[...g.props].join(', ')} | ${[...g.screens].join(' ')} | ${g.ex.join('; ')} |`);
};

// ── painted lip samples ──
const lips = () => {
  console.log('\n### painted samples (4x screenshot pixels; css px above the element\'s bottom edge; negative = below it)\n| theme | vp | screen | target | variant | below(-1) | edge(0.5) | 1.5 | 2.5 | 3.5 | face(8) | lip vs face | lip vs below |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of recs) for (const [t, vs] of Object.entries(r.sample || {})) for (const [v, s] of Object.entries(vs)) { const b = s.bottom; if (!b) continue;
    const best = [1.5, 2.5, 3.5].map((o) => ({ o, d: dE(b[o], b[8]) })).sort((x, y) => y.d - x.d)[0];
    console.log(`| ${r.theme} | ${r.vp} | ${r.screen} | ${t} | ${v} | ${hex(b['-1'])} | ${hex(b['0.5'])} | ${hex(b['1.5'])} ${ok(b['1.5'])} | ${hex(b['2.5'])} ${ok(b['2.5'])} | ${hex(b['3.5'])} | ${hex(b['8'])} ${ok(b['8'])} | ${f2(wcag(b[best.o], b[8]))} (dE ${f3(best.d)} @${best.o}) | ${f2(wcag(b[best.o], b['-1']))} |`); }
};

// ── lights inventory: every amber / blue light, with composited color, size, glow, contrast and dE vs its ground ──
const area = (l) => { const [w, h] = l.size; if (l.src === 'shadow') { if (l.inset) return w * Math.abs(l.oy || l.spread || 0); const r = (l.blur || 0) / 2 + (l.spread || 0); return Math.max(0, (w + 2 * r) * (h + 2 * r) - w * h); } return w * h; };
const scoreOf = (l) => { const gnd = l.src === 'shadow' && l.inset ? l.gS : l.gP; const comp = over(l.rgb, l.a, gnd); const k = oklch(comp); const cr = wcag(comp, gnd); const de = dE(comp, gnd); return { comp, k, cr, de, area: area(l), score: k.C * cr * area(l), gnd }; };
const lights = () => {
  console.log('\n### lights per screen: amber vs blue (score = OKLCH chroma x WCAG contrast vs ground x painted area in px^2; shadow area = glow ring, or lip width x element width)\n| theme | vp | screen | family | elements | layers | top light (composited) | size | glow blur/spread | contrast | dE | sum score | max score |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of recs.sort((a, b) => (a.theme + a.vp + a.screen).localeCompare(b.theme + b.vp + b.screen))) for (const fam of ['amber', 'blue']) {
    const ls = (r.lights || []).filter((l) => l.kind === fam && l.src !== 'text' && l.size[0] >= 1 && l.size[1] >= 1); if (!ls.length) { console.log(`| ${r.theme} | ${r.vp} | ${r.screen} | ${fam} | 0 | 0 | - | - | - | - | - | 0 | 0 |`); continue; }
    const sc = ls.map((l) => ({ l, s: scoreOf(l) })); const els = new Set(ls.map((l) => l.i)).size; const top = sc.sort((a, b) => b.s.score - a.s.score)[0];
    const sum = sc.reduce((a, x) => a + x.s.score, 0);
    console.log(`| ${r.theme} | ${r.vp} | ${r.screen} | ${fam} | ${els} | ${ls.length} | ${top.l.d.slice(0, 30)}${top.l.ps} ${top.l.src} ${hex(top.s.comp)} ${ok(top.s.comp)} | ${top.l.size.map(Math.round).join('x')} | ${top.l.src === 'shadow' ? `${top.l.blur}/${top.l.spread}${top.l.inset ? ' inset' : ''}` : '-'} | ${f2(top.s.cr)} | ${f3(top.s.de)} | ${Math.round(sum)} | ${Math.round(top.s.score)} |`); }
  console.log('\n### amber / blue text (doctrine: amber is never words)\n| theme | vp | screen | family | text | color |\n|---|---|---|---|---|---|');
  for (const r of recs) for (const l of (r.lights || []).filter((x) => x.src === 'text')) console.log(`| ${r.theme} | ${r.vp} | ${r.screen} | ${l.kind} | ${l.t} | ${hex(l.rgb)} ${ok(l.rgb)} |`);
};

// ── distinct amber and blue light types (what they are) ──
const types = (fam, theme = 'light') => {
  const m = new Map();
  for (const r of recs) { if (r.theme !== theme) continue; for (const l of (r.lights || []).filter((x) => x.kind === fam && x.src !== 'text')) { const k = `${l.d.slice(0, 34)}${l.ps} ${l.src}${l.inset ? ' inset' : ''}`; const e = m.get(k) || { n: 0, screens: new Set(), l }; e.n++; e.screens.add(r.screen + '@' + r.vp); m.set(k, e); } }
  console.log(`\n### ${fam} light types, ${theme}\n| element (class) | layer | seen on | size px | blur/spread | color a | composited over ground | contrast | dE | L | C |\n|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const [k, e] of m) { const s = scoreOf(e.l); console.log(`| ${k} | ${e.l.src}${e.l.inset ? ' inset' : ''} | ${[...e.screens].join(' ')} | ${e.l.size.map(Math.round).join('x')} | ${e.l.src === 'shadow' ? e.l.blur + '/' + e.l.spread + ' (y' + e.l.oy + ')' : '-'} | ${hex(e.l.rgb)} a${f2(e.l.a)} | ${hex(s.comp)} | ${f2(s.cr)} | ${f3(s.de)} | ${f3(s.k.L)} | ${f3(s.k.C)} |`); }
};

if (mode === 'all' || mode === 'consumers') { consumers('orig'); consumers('origF'); }
if (mode === 'all' || mode === 'lips') lips();
if (mode === 'all' || mode === 'lights') { lights(); for (const t of ['light', 'dark']) { types('amber', t); types('blue', t); } }

// ── A/B arithmetic: every light-theme blue light that paints the accent, recomputed with #2F86E8 over the same ground ──
const ab = () => {
  const m = new Map();
  for (const r of recs) { if (r.theme !== 'light') continue; for (const l of (r.lights || []).filter((x) => x.kind === 'blue' && x.src !== 'text' && hex(x.rgb) === '#4DA3FF')) { const k = `${l.d.slice(0, 34)}${l.ps} ${l.src}${l.inset ? ' inset' : ''}`; if (!m.has(k)) m.set(k, l); } }
  console.log('\n### A/B arithmetic (light): same alpha, same ground, accent #4DA3FF (now) vs #2F86E8 (original)\n| light | alpha | ground | now composited | now L / C | now contrast | original composited | orig L / C | orig contrast | dL | dC | contrast ratio orig/now |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [k, l] of m) { const g = l.src === 'shadow' && l.inset ? l.gS : l.gP; const n = over([77, 163, 255], l.a, g), o = over([47, 134, 232], l.a, g); const kn = oklch(n), ko = oklch(o);
    console.log(`| ${k} | ${f2(l.a)} | ${hex(g)} | ${hex(n)} | ${f3(kn.L)} / ${f3(kn.C)} | ${f2(wcag(n, g))} | ${hex(o)} | ${f3(ko.L)} / ${f3(ko.C)} | ${f2(wcag(o, g))} | ${f3(ko.L - kn.L)} | ${f3(ko.C - kn.C)} | ${f2(wcag(o, g) / wcag(n, g))} |`); }
};
if (mode === 'all' || mode === 'ab') ab();
