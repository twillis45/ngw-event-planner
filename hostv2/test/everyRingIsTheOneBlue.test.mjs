// ─── EVERY FOCUS RING AND HIGHLIGHT RING IS THE ONE BLUE (owner 12/28/2026: "Make sure that blue is the one consistent through app") ───
// The blue is the accent (#4DA3FF), light and dark, and a ring names it through ONE token: --neu-c-focus-ring (--neu-c-focus is the same value).
// Link and body text are not rings and are not read here. A ring is: any outline; a box-shadow spread ring (0 0 0 Npx); and in a :focus rule, a border colour.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
const TOKENS = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

// A ring colour that is not the blue on purpose. Each is matched by selector AND colour.
const NOT_BLUE_ON_PURPOSE = [
  [/aria-invalid/, /--danger/],          // an invalid field's ring is the error red
  [/\.pv-btn/, /#fff\b/],                // the photo viewer's black backdrop
  [/data-metal="copper"/, /--hue\b/],    // the paper invitation's own copper stock
];
// --steel-tint is left out: a pale wash behind a row, not a ring colour.
const RAW_BLUE = /var\(\s*--(?:steel|steel-soft|neu-now|neu-status-now|neu-c-accent(?:-\d+)?|sel-line)(?![\w-])/;
const OTHER_COLOUR = /var\(\s*--(?:neu-c-ink2?|hue|danger)\b|#[0-9a-f]{3,8}\b|rgba?\(|currentColor/i;
// Drop every var(--neu-c-focus…) with its fallback: what is left is what the ring draws past the token.
const pastTheToken = (v) => {
  let out = v; let i;
  while ((i = out.search(/var\(\s*--neu-c-focus(?:-ring)?\b/)) >= 0) {
    let d = 0; let j = out.indexOf('(', i);
    for (; j < out.length; j++) { if (out[j] === '(') d++; else if (out[j] === ')' && --d === 0) break; }
    out = out.slice(0, i) + 'TOKEN' + out.slice(j + 1);
  }
  return out;
};
const layers = (v) => v.split(/,(?![^()]*(?:\([^()]*\))*[^()]*\))/);

function rings(css) {
  const out = []; const stack = []; let buf = ''; let line = 1; let start = 1;
  const decl = () => {
    const m = buf.match(/^\s*([-\w]+)\s*:\s*([\s\S]+?)\s*$/);
    if (m) {
      const [, prop, value] = m; const sel = stack.join(' ');
      const focus = /:focus/.test(sel);
      let parts = [];
      if (/^outline(-color)?$/.test(prop)) parts = [value];
      else if (prop === 'box-shadow' || prop === '--neu-ring-pick') parts = layers(value).filter((p) => /(^|[\s,(])0 0 0 (?:[\d.]+px|var\(--neu-sz-focusHalo\))/.test(p));
      else if (focus && prop === 'border-color') parts = [value];
      for (const p of parts) out.push({ line: start, sel: sel.trim().slice(-90), prop, value: p.trim(), focus });
    }
    buf = '';
  };
  for (const c of css) {
    if (c === '\n') line++;
    if (c === '{') { stack.push(buf.trim()); buf = ''; }
    else if (c === '}') { decl(); stack.pop(); }
    else if (c === ';') decl();
    else { if (!buf.trim()) start = line; buf += c; }
  }
  return out;
}

const all = fs.readdirSync(SRC).filter((f) => f.endsWith('.css')).flatMap((f) => rings(read(f)).map((r) => ({ ...r, f })));
const otherBlue = all.filter((r) => {
  if (NOT_BLUE_ON_PURPOSE.some(([s, c]) => s.test(r.sel) && c.test(r.value))) return false;
  const rest = pastTheToken(r.value);
  if (RAW_BLUE.test(rest)) return true;
  // a focus ring draws no other colour either; the page-colour gap and a lit key's own shadow are not a ring colour
  return r.focus && OTHER_COLOUR.test(rest);
});

test('(premise) the scan finds the rings', () => {
  expect(all.filter((r) => r.focus).length).toBeGreaterThan(80);
});
test('the ring token is the accent blue in both themes', () => {
  for (const name of ['dark', 'light']) expect(TOKENS.color[name].focus, name).toBe(TOKENS.color[name].accent);
  expect(fs.readFileSync(path.join(SRC, 'theme.js'), 'utf8')).toContain("set('--neu-c-focus-ring', NEU.focus);");
});
test('no ring in a stylesheet draws another colour than the one token', () => {
  expect(otherBlue.map((r) => `${r.f}:${r.line} ${r.sel} { ${r.prop}: ${r.value} }`)).toEqual([]);
});
test('no ring written inline in a component draws a blue past the token', () => {
  const bad = fs.readdirSync(SRC).filter((f) => /\.(jsx|js)$/.test(f)).flatMap((f) => read(f).split('\n').map((l, i) => [l, `${f}:${i + 1}`])
    .filter(([l]) => !/^\s*\/\//.test(l) && [...l.matchAll(/(?:boxShadow|outline|outlineColor)\s*:\s*([^}]+)/g)].some((m) => /(?:0 0 0 |outline)/.test(m[0]) && RAW_BLUE.test(pastTheToken(m[1]))))
    .map(([, at]) => at));
  expect(bad).toEqual([]);
});
