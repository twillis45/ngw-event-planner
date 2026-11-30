// ─── NO EYEBROWS IN THE STYLESHEET (UX_12, owner decisions 11/25/2026) ────────
// "Eyebrows — Banned. No small capitals label above a heading, anywhere."
// #369 (type parity) walked a set of screens; the owner then saw eyebrows on a
// plan that walk never seeded (11/29/2026, live 916415ce): "VENUE · FOOD ·
// ENTERTAINMENT" on the vendor tiles, "A NOTE ABOUT PRIVACY", "TOMORROW · THE
// RECONFIRM WINDOW", "THEN", and a tracked "Sample" chip. A screen walk only
// sees the data it seeds, so this reads the rules themselves: no rule in the
// app's stylesheet sets capitals or eyebrow tracking (≥ .05em), except the
// invite's paper, the print sheet and the splash, which are stationery and
// ceremony, not the app's labels.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../src/styles.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// Stationery and ceremony keep their caps: the invite's paper, the print sheet,
// the splash. Keyframe stops (from/to/%) are motion, not labels.
const STATIONERY = /\.inv2-|\.printsheet|\.sp-caps|\.splash/;
const KEYFRAME = /^(from|to|[\d.]+%)$/;
const tokens = Object.fromEntries([...css.matchAll(/--(tracking-\d+)\s*:\s*([-\d.]+)em/g)].map((m) => [m[1], parseFloat(m[2])]));
const em = (v) => { const t = v.match(/var\(--(tracking-\d+)/); if (t) return tokens[t[1]] ?? 0; const e = v.match(/^\s*([-\d.]+)em/); if (e) return parseFloat(e[1]); const p = v.match(/^\s*([-\d.]+)px/); return p ? parseFloat(p[1]) / 12 : 0; };

const rules = [];
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim(); const body = m[2];
  if (sel.startsWith('@') || KEYFRAME.test(sel) || STATIONERY.test(sel) || sel.startsWith(':root')) continue;
  if (/text-transform\s*:\s*uppercase/.test(body)) rules.push(`${sel} — uppercase`);
  if (/font-variant(-caps)?\s*:\s*[^;]*small-caps/.test(body)) rules.push(`${sel} — small-caps`);
  const ls = body.match(/letter-spacing\s*:\s*([^;]+)/);
  if (ls && em(ls[1]) >= 0.05) rules.push(`${sel} — letter-spacing ${ls[1].trim()}`);
}

describe('the app stylesheet has no eyebrow type', () => {
  it('no rule sets capitals, small capitals or eyebrow tracking', () => {
    expect(rules).toEqual([]);
  });
});
