#!/usr/bin/env node
// ─── BARE LITERALS IN hostv2/src/neu-*.css, AS A RATCHET ───
// A declaration in a neu-*.css file that is not a custom-property definition (--x: ...) may not carry a bare
// px / rem / ms value, a hex color, or a z-index number: those live in neuTokens.json / theme.js and are read with var().
// Allowed bare: 0 (any unit) and 1px (the hairline; the rim tokens are 1px lines, and a 1px border/outline is that same line).
// Every existing literal is KNOWN (test/neuLiteralKnown.json): one entry per file | context > selector | property | literal, no line numbers.
// The test fails on a literal that is not known (new) and on a known entry whose literal is gone (stale), so the list only shrinks.
//   node scripts/neuLiteralCensus.mjs            print counts per file
//   node scripts/neuLiteralCensus.mjs --write    rewrite the known list (refuses to ADD entries; --force is for a reviewed exception)
// Limit: entries are unique per (file, selector, property, literal), so a second copy of the same literal in the same declaration is not seen.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.join(HERE, '..', 'src');
export const KNOWN = path.join(HERE, '..', 'test', 'neuLiteralKnown.json');

const norm = (s) => s.replace(/\s+/g, ' ').trim();

// Walks the stylesheet; calls onDecl(context, prop, value) for each declaration. Comments and quoted strings are skipped.
export function declarations(css) {
  const out = [];
  const stack = []; // prelude of each open block
  let buf = '', i = 0, paren = 0;
  const n = css.length;
  const flushDecl = () => {
    const d = buf; buf = '';
    const k = d.indexOf(':');
    if (k < 0 || !d.trim()) return;
    out.push({ ctx: stack.map(norm).join(' >> '), prop: d.slice(0, k).trim().toLowerCase(), value: norm(d.slice(k + 1)) });
  };
  while (i < n) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && css[j] !== c) j += css[j] === '\\' ? 2 : 1; buf += css.slice(i, j + 1); i = j + 1; continue; }
    if (c === '(') paren++;
    if (c === ')') paren--;
    if (paren === 0 && c === '{') { stack.push(buf); buf = ''; i++; continue; }
    if (paren === 0 && c === '}') { if (buf.trim()) flushDecl(); stack.pop(); buf = ''; i++; continue; }
    if (paren === 0 && c === ';') { flushDecl(); i++; continue; }
    buf += c; i++;
  }
  return out.filter((d) => d.ctx && !/^@(font-face|import|charset)/.test(d.ctx));
}

const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const LEN = /(?<![\w#.-])-?(?:\d+\.?\d*|\.\d+)(px|rem|ms)\b/g;

// -> the bare literals in one declaration, de-duplicated
export function literals({ prop, value }) {
  if (prop.startsWith('--')) return [];
  const found = new Set();
  const v = value.replace(/url\([^)]*\)/g, '');
  for (const m of v.matchAll(HEX)) found.add(m[0].toLowerCase());
  for (const m of v.matchAll(LEN)) {
    const num = parseFloat(m[0]);
    if (num === 0) continue;
    if (num === 1 && m[1] === 'px') continue;
    found.add(m[0]);
  }
  if (prop === 'z-index' && /^-?\d+$/.test(value.replace(/\s*!important/, '')) && parseInt(value, 10) !== 0) found.add(value.replace(/\s*!important/, ''));
  return [...found];
}

export function files() {
  return fs.readdirSync(SRC).filter((f) => /^neu-.*\.css$/.test(f)).sort();
}

// -> Map file -> Set of entries
export function census() {
  const byFile = new Map();
  for (const f of files()) {
    const set = new Set();
    for (const d of declarations(fs.readFileSync(path.join(SRC, f), 'utf8'))) {
      for (const lit of literals(d)) set.add(`${f} | ${d.ctx} | ${d.prop} | ${lit}`);
    }
    byFile.set(f, set);
  }
  return byFile;
}

export const allEntries = (c = census()) => [...c.values()].flatMap((s) => [...s]).sort();

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const c = census();
  const now = allEntries(c);
  if (process.argv.includes('--write')) {
    const old = fs.existsSync(KNOWN) ? new Set(JSON.parse(fs.readFileSync(KNOWN, 'utf8')).entries) : null;
    const added = old ? now.filter((e) => !old.has(e)) : [];
    if (added.length && !process.argv.includes('--force')) {
      console.error('refusing to ADD ' + added.length + ' known literal(s); the list only shrinks:\n  ' + added.slice(0, 10).join('\n  '));
      process.exit(1);
    }
    fs.writeFileSync(KNOWN, JSON.stringify({ $comment: 'Known bare literals in hostv2/src/neu-*.css. Only shrinks. Regenerate: node scripts/neuLiteralCensus.mjs --write', entries: now }, null, 1) + '\n');
    console.log('wrote ' + now.length + ' entries');
  }
  for (const [f, s] of c) if (s.size) console.log(String(s.size).padStart(5) + '  ' + f);
  console.log(String(now.length).padStart(5) + '  total');
}
