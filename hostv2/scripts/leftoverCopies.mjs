#!/usr/bin/env node
// ─── LEFTOVER COPIES: code a diff moved to one home that still lives somewhere else (owner 12/23/2026, rules 1 and 2) ───
// A name-matching guard finds the copies you thought of. This one starts from the lines the diff REMOVED, cuts them into
// windows of WINDOW tokens, and lists every file at <head> that still holds one of those windows, apart from the windows that
// file itself gained in the diff (its new home). A copy that was not touched is exactly what it finds.
// usage: node scripts/leftoverCopies.mjs <base> <head> [--window=N] [--repo=<dir>]      (run it inside the checkout, or pass --repo)
// exit:  0 no leftover copy | 1 at least one file still holds code the diff removed elsewhere | 2 could not measure (bad revision, git failed)
// Text only; the last two lines are the limits and the summary. One line per file: <windows still held>  <file>:<first line>.
// WINDOW: measured on a real lane commit (12/23/2026, "one settled Thanksgiving seed"): 20 found the 3 seed copies a name guard
// missed; 30 found none. Identifiers, numbers and strings are tokens; whitespace and quote style are not, so a reformatted copy matches
// and a renamed identifier does not.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WINDOW = 20;
// Printed with every result so a reader does not take "none found" for "none exist".
export const LIMITS = 'limits: one new home is not reported (a window the diff adds to a single file is that file\'s home; added to two or more files, all are reported); a renamed identifier is not matched; quote style and whitespace are ignored; a string written with backticks is not matched against the same string in single or double quotes (measured 12/23/2026); CSS and JSON files are not read.';
export const CODE_FILE = /\.(?:m?jsx?|cjs|tsx?)$/;
const SKIP = /(?:^|\/)(?:node_modules|review-artifacts)\//;
const TOKEN = /[A-Za-z_$][\w$]*|\d+|'[^'\n]*'|"[^"\n]*"|[^\s\w]/g;
const SEP = '\u0001';

// -> { toks: string[], lines: number[] }   a quote-normalized token stream, each token with its 1-based line
export function tokenize(text) {
  const toks = []; const lines = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.match(TOKEN) || []) { toks.push(/^['"]/.test(m) && m.length > 1 ? '"' + m.slice(1, -1) + '"' : m); lines.push(i + 1); }
  });
  return { toks, lines };
}
export function windowsOf(toks, n = WINDOW) {
  const out = [];
  for (let i = 0; i + n <= toks.length; i++) out.push(toks.slice(i, i + n).join(SEP));
  return out;
}

const git = (repo, args, input) => {
  const r = spawnSync('git', ['-C', repo, ...args], { maxBuffer: 1 << 30, input });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${String(r.stderr).trim() || 'exit ' + r.status}`);
  return r.stdout;
};

// -> { removed: Set<window>, added: Map<file, Set<window>> }   from the -U0 diff of code files only
export function diffWindows(repo, base, head, n = WINDOW) {
  const diff = git(repo, ['diff', '-U0', '--no-renames', base, head]).toString('utf8').split('\n');
  const removed = new Set(); const added = new Map();
  let oldFile = null; let newFile = null; let minus = []; let plus = [];
  const flush = () => {
    if (minus.length && oldFile && CODE_FILE.test(oldFile)) for (const w of windowsOf(tokenize(minus.join('\n')).toks, n)) removed.add(w);
    if (plus.length && newFile && CODE_FILE.test(newFile)) {
      if (!added.has(newFile)) added.set(newFile, new Set());
      for (const w of windowsOf(tokenize(plus.join('\n')).toks, n)) added.get(newFile).add(w);
    }
    minus = []; plus = [];
  };
  for (const l of diff) {
    if (l.startsWith('--- ')) { flush(); oldFile = l.startsWith('--- a/') ? l.slice(6) : null; }
    else if (l.startsWith('+++ ')) newFile = l.startsWith('+++ b/') ? l.slice(6) : null;
    else if (l.startsWith('@@')) flush();
    else if (l.startsWith('-')) minus.push(l.slice(1));
    else if (l.startsWith('+')) plus.push(l.slice(1));
  }
  flush();
  return { removed, added };
}

// -> [{ file, windows, line }] sorted by windows held, most first
export function leftoverCopies(repo, base, head, n = WINDOW) {
  const { removed, added } = diffWindows(repo, base, head, n);
  if (!removed.size) return [];
  // A window the diff adds to ONE file is that file's new home and is not a leftover. One it adds to two or more files is a second copy:
  // none of those files is excused.
  const addedIn = new Map();
  for (const set of added.values()) for (const w of set) addedIn.set(w, (addedIn.get(w) || 0) + 1);
  const files = git(repo, ['ls-tree', '-r', '--name-only', head]).toString('utf8').split('\n').filter((f) => CODE_FILE.test(f) && !SKIP.test(f));
  // one cat-file process for every blob: header "<sha> blob <size>\n", the content, "\n"
  const buf = git(repo, ['cat-file', '--batch'], files.map((f) => `${head}:${f}`).join('\n') + '\n');
  const hits = []; let pos = 0;
  for (const f of files) {
    const nl = buf.indexOf(10, pos);
    const size = Number(buf.subarray(pos, nl).toString().split(' ')[2]);
    const text = buf.subarray(nl + 1, nl + 1 + size).toString('utf8');
    pos = nl + 1 + size + 1;
    const { toks, lines } = tokenize(text);
    const own = added.get(f) || new Set();
    let count = 0; let first = 0;
    windowsOf(toks, n).forEach((w, i) => { if (removed.has(w) && !(own.has(w) && addedIn.get(w) === 1)) { count++; if (!first) first = lines[i]; } });
    if (count) hits.push({ file: f, windows: count, line: first });
  }
  return hits.sort((a, b) => b.windows - a.windows || a.file.localeCompare(b.file));
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const opt = (k) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
  if (args.length !== 2) { console.error('usage: leftoverCopies.mjs <base> <head> [--window=N] [--repo=<dir>]'); return 2; }
  const n = opt('window') ? Number(opt('window')) : WINDOW;
  if (!Number.isInteger(n) || n < 1) { console.error(`--window must be a whole number, got ${opt('window')}`); return 2; }
  let hits;
  try { hits = leftoverCopies(opt('repo') || process.cwd(), args[0], args[1], n); } catch (e) { console.error(`could not measure: ${e.message}`); return 2; }
  for (const h of hits) console.log(`${String(h.windows).padStart(5)}  ${h.file}:${h.line}`);
  console.log(LIMITS);
  console.log(`leftover copies: ${hits.length} file(s) still hold code removed elsewhere between ${args[0]} and ${args[1]} (window ${n} tokens)`);
  return hits.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
