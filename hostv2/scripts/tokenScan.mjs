// ─── THE TOKEN SCANNERS: ONE HOME ───
// What a color literal is, which files and layers may hold one, and how to find one with its line.
// Read by test/tokenGate.test.mjs (the ratchet over whole files) and ../../scripts/preflight.mjs (the added lines of a diff).
import { parse } from '@babel/parser';

// Token SOURCES: the files whose job is to hold the values. theme.js writes
// every themed custom property from the locked palette; textInks.js holds the
// host shell's own text inks theme.js reads (copy contrast, 12/5/2026).
export const TOKEN_SOURCES = new Set(['theme.js', 'textInks.js']);

export const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;

// Comments out, positions kept (so line numbers still point at the source).
export const blank = (s) => s.replace(/[^\n]/g, ' ');
export const stripCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, blank);
export const stripJs = (s) => {
  let out = '';
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { const e = s.indexOf('\n', i); const end = e < 0 ? s.length : e; out += blank(s.slice(i, end)); i = end; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); const end = e < 0 ? s.length : e + 2; out += blank(s.slice(i, end)); i = end; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; if (c !== '`' && s[j] === '\n') break; j++; }
      out += s.slice(i, j + 1); i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
};

export const COLOR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])|\b(?:rgba?|hsla?)\(/g;

// ── (a) CSS: walk rules, count literals in declaration values only ──────────
// Exempt: :root blocks (the token definitions), @media print (the print sheet),
// and rules whose every selector is in the splash (.sp-*, .splash) or invite
// stationery (.inv2*) layer — the ceremonial layers styles.css names exempt.
// The rules that DEFINE tokens (:root) and the print sheet may hold values.
export const EXEMPT_AT = /^(:root\b|@media\s+print)/;
export const EXEMPT_SEL = /(^|[\s>+~,(])\.(sp-|splash|inv2)/;
export const cssColorSites = (raw) => {
  const text = stripCss(raw);
  const sites = [];
  const stack = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{') { stack.push(text.slice(start, i).trim()); start = i + 1; }
    else if (ch === '}' || ch === ';') {
      const decl = text.slice(start, i);
      const prelude = stack[stack.length - 1] || '';
      const exempt = stack.some((p) => EXEMPT_AT.test(p) || /^@keyframes\s+(sp|spl|inv2)/.test(p))
        || (prelude && !prelude.startsWith('@') && prelude.split(',').every((sel) => EXEMPT_SEL.test(' ' + sel.trim())));
      const colon = decl.indexOf(':');
      if (!exempt && colon > 0 && prelude && !prelude.startsWith('@media') && !prelude.startsWith('@supports') && !prelude.startsWith('@container')) {
        const value = decl.slice(colon + 1);
        for (const m of value.matchAll(COLOR)) sites.push(lineOf(text, start + colon + 1 + m.index));
      }
      if (ch === '}') stack.pop();
      start = i + 1;
    }
  }
  return sites;
};

// (a) JS/JSX: literals inside string and template literals, found by PARSING.
// Until 11/21/2026 a regex paired quote characters over the comment-stripped
// text. A quote it could not see as code (inside a regex literal like
// /[\w']+/, or an apostrophe in JSX text) flipped every later pairing in the
// file, so real strings read as the gaps between strings and were skipped;
// and CSS comments inside template strings were counted. @babel/parser is the
// parser @vitejs/plugin-react already compiles this tree's JSX with (via
// @babel/core), so it adds no package. JSX text is copy, not paint, and is not
// a string here.
export const jsColorSites = (raw) => {
  const sites = [];
  const visit = (n) => {
    if (n.type === 'StringLiteral' || n.type === 'TemplateElement') {
      const body = raw.slice(n.start, n.end);
      const scanned = n.type === 'TemplateElement' ? stripCss(body) : body;
      for (const c of scanned.matchAll(COLOR)) sites.push(lineOf(raw, n.start + c.index));
    }
    for (const [k, v] of Object.entries(n)) {
      if (k === 'loc' || /Comments$/.test(k)) continue;
      for (const child of Array.isArray(v) ? v : [v]) if (child && typeof child.type === 'string') visit(child);
    }
  };
  visit(parse(raw, { sourceType: 'module', plugins: ['jsx'] }).program);
  return sites.sort((a, b) => a - b);
};
