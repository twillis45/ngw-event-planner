// ─── EVERY SELECTOR SURVIVES THE BUILD (12/30/2026) ──────────────────────
// The CSS minifier (esbuild 0.18, with vite's default browser targets) reads a `:has(~ x)` inside a selector LIST as
// nesting and rewrites the list: neighbors vanish and others are printed twice. neu-dot.css lost three done marks in
// the built app that way, with every source test green. So this reads the BUILT stylesheets in dist/ (the bundle this
// suite is served) and asks that each selector written in src/*.css is still in them.
import { readFileSync, readdirSync } from 'node:fs';
import postcss from 'postcss';
import { test, expect } from './fixtures.mjs';

// the two spellings differ only the way a minifier respells them: space, quotes and the old one-colon pseudo-elements
const norm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([>+~,=]|[|^$*]=)\s*/g, '$1')
  .replace(/([([]) /g, '$1').replace(/ ([)\]])/g, '$1').replace(/ of /g, ' of').replace(/["']/g, '')
  .replace(/::(before|after|first-line|first-letter)/g, ':$1').trim();
const selectors = (file) => {
  const out = [];
  postcss.parse(readFileSync(file, 'utf8')).walkRules((r) => {
    if (r.parent.type === 'atrule' && /keyframes/.test(r.parent.name)) return;
    out.push(...r.selectors.map(norm));
  });
  return out;
};
const cssIn = (dir) => readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => new URL(dir + f, import.meta.url));

test('every selector in src/*.css is in the built stylesheets', () => {
  const built = new Set(cssIn('../dist/assets/').flatMap(selectors));
  const lost = cssIn('../src/').flatMap((f) => selectors(f).filter((s) => !built.has(s)).map((s) => `${f.pathname.split('/').pop()}: ${s}`));
  expect(lost).toEqual([]);
});
