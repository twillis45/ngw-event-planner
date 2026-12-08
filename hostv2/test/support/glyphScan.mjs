// ─── WHERE A MARK IS DRAWN IN SOURCE: ONE SCANNER FOR THE GLYPH GATES ───────
//
// Two gates read the stylesheet and the components through this file
// (glyphGate.test.mjs): raw text characters used as marks, and inline <svg>
// outside the glyph module. The scanner lives here, once, so the two gates and
// any later wave's check cannot disagree about what "a mark in source" means.
//
// It PARSES (@babel/parser, the parser @vitejs/plugin-react already compiles
// this tree with), as tokenGate.test.mjs does, rather than pairing quotes: a
// comment never counts, an apostrophe in JSX text cannot flip the pairing, and
// a string is read by its VALUE, so '›' and &rsaquo; are found the same as
// '›'.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.resolve(HERE, '../../src');
export const rel = (p) => path.relative(SRC, p).split(path.sep).join('/');

// The one home of every mark (glyphs.jsx). The gates exempt it by exact path,
// not by a name pattern: a pattern would be a hole anyone could step through
// by naming a file well.
export const GLYPH_HOME = 'glyphs.jsx';

// The text characters this app has used as marks. Chevrons and carets (› ‹ ▾ ▴
// ▸ ⌄ ⌃), ticks and crosses (✓ ✕ ×), rings and bullets (○ •), and the one-offs
// the audit found (✎ ⋯ ★ ✦). Each has a drawn twin in glyphs.jsx or is waiting
// on one.
//
// LEFT OUT ON PURPOSE, because they are punctuation and prose, not marks:
//   ·  the separator in "Sat · 3 PM · Example Hall" (about 370 uses)
//   →  and ↑ ↓: an arrow inside a sentence ("Other calendars → From URL")
//   …  an ellipsis
// A wave that draws a mark for one of these adds it here in the same commit.
export const MARK_CHARS = '✓✕×›‹▾▴▸⌄⌃•○✎⋯★✦';

// × is two things. As a close mark it stands alone in its text ("×" in a
// button). As multiplication it sits inside a longer text ("2 × 3", "packs ×
// shelf price", "{qty}× {unit}", " ×3"). Only the first is a mark. Every other
// character in MARK_CHARS is a mark wherever it appears.
const IS_PROSE = { '×': (value) => value !== '×' };

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  if (d.isDirectory()) return d.name === '__tests__' ? [] : walk(p);
  return /\.(css|jsx?)$/.test(d.name) && !/\.test\./.test(d.name) ? [p] : [];
});
export const sourceFiles = () => walk(SRC).sort();

const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;
const stripCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const cssUnescape = (v) => v.replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));

const ast = (raw) => parse(raw, { sourceType: 'module', plugins: ['jsx'] }).program;
const walkAst = (n, fn) => {
  fn(n);
  for (const [k, v] of Object.entries(n)) {
    if (k === 'loc' || /Comments$/.test(k)) continue;
    for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walkAst(c, fn);
  }
};

// A text, read by its value, to the marks it holds: [{ line, char }]. `line` is
// the line the text starts on; each newline inside it moves the mark down one.
const marksIn = (value, line) => {
  const out = [];
  let at = line;
  for (const char of value) {
    if (char === '\n') at += 1;
    else if (MARK_CHARS.includes(char) && !(IS_PROSE[char] && IS_PROSE[char](value))) out.push({ line: at, char });
  }
  return out;
};

/** Marks drawn as text in one source file: strings, template strings and JSX
 *  text in .js/.jsx, and `content:` declarations in .css. Comments never count. */
export const rawMarkSites = (file) => rawMarkSitesIn(fs.readFileSync(file, 'utf8'), file.endsWith('.css'));
export function rawMarkSitesIn(raw, isCss) {
  if (isCss) {
    const text = stripCss(raw);
    return [...text.matchAll(/content\s*:\s*([^;}]+)/g)].flatMap((m) => marksIn(cssUnescape(m[1]), lineOf(text, m.index)));
  }
  const out = [];
  walkAst(ast(raw), (n) => {
    if (n.type === 'StringLiteral' || n.type === 'JSXText') out.push(...marksIn(n.value, n.loc.start.line));
    // A template string can hold a whole stylesheet (LodgingCockpit's style block): CSS comments in it are not marks.
    if (n.type === 'TemplateElement') out.push(...marksIn(stripCss(n.value.cooked ?? n.value.raw), n.loc.start.line));
  });
  return out;
}

/** Inline <svg> elements in one .js/.jsx file: [{ line }]. A data: URI in CSS
 *  (the paper-grain noise) is a texture, not a mark, and is not an element. */
export const svgSites = (file) => (file.endsWith('.css') ? [] : svgSitesIn(fs.readFileSync(file, 'utf8')));
export function svgSitesIn(raw) {
  const out = [];
  walkAst(ast(raw), (n) => {
    if (n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && n.name.name === 'svg') out.push({ line: n.loc.start.line });
  });
  return out;
}

/** { file: count } over the tree, GLYPH_HOME excluded, files with none left out. */
export function countBy(sitesOf, { skipHome = false } = {}) {
  const counts = {};
  const sites = {};
  for (const f of sourceFiles()) {
    const r = rel(f);
    if (skipHome && r === GLYPH_HOME) continue;
    const s = sitesOf(f);
    if (s.length) { counts[r] = s.length; sites[r] = s; }
  }
  return { counts, sites };
}
