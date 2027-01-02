#!/usr/bin/env node
// ─── PREFLIGHT: THE MECHANICAL RULES, ON WHAT A DIFF ADDS (SOP 11, stage S4) ───
//   node scripts/preflight.mjs --base <sha> [--allow <file.json>]
// Compares <sha> with the working tree (untracked files included). Exit 0 clean, 1 findings, 2 could not run.
//   literal    a bare z-index / px / rem / color in hostv2/src CSS or JS outside the token homes
//   skip       a new .skip / .only / .fixme
//   timeout    a timeout or retry count above what that file had (a file with none: above playwright.config.mjs)
//   known-red  a known-red, known, baseline or exception list that grew: the .json lists in hostv2/test and hostv2/e2e, a
//              KNOWN/EXEMPT/ALLOW/WAIVE/BASELINE/CEILING/EXPIRES constant in a test, cohesionSweepKnown.mjs
//   frozen     any edit to src/App.js, hostv2/src/NeuInvite*, hostv2/src/whatsNew.json
// <sha> must be an earlier commit of HEAD (not HEAD itself), and the diff must not be empty: else exit 2.
// --allow: [{"rule","file","line","what":["..."],"reason"}]. `what` is the text printed for the line, without
// "(in the base too)". An entry clears only those; anything else on the line fails. One that matches nothing fails.
// An entry is only a request: it clears nothing until the OWNER'S APPROVAL is recorded for it in scripts/preflightApprovals.json as it
// stands on origin/neu-preview: [{"rule","file","line","what":["..."],"change","date","words"}] (words: what the owner said). The copy in
// the work being checked is never read, so a builder cannot approve their own waiver. No record, or no preview ref: the entry is refused.
// `change` is the hash of what the work changed in that file (its added and removed lines since <sha>), as the REFUSED line prints it: an
// approval fits that one edit, and any other edit to the file is refused.
//   approvals  any edit to scripts/preflightApprovals.json: printed as FLAG when it is the only file changed (the coordinator landing a
//              record; check it against the owner's words), a failure beside any other work. No allow entry clears it.
// Not checked here (SOP review template; by hand): a deleted assertion or spec file; ms, ch, em and vh values; a literal
// inside calc(), a ternary, a style object declared outside `style`, a style property set in code or an @media condition;
// an aliased .only or it.todo; fixed waits, pinned numbers, repeated strings, new selectors and helpers, stray files,
// the ratchet runs and What's new.
// Needs hostv2's installed packages (@babel/parser, the one tokenGate uses); adds none.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const die = (msg) => { console.error('preflight: ' + msg); process.exit(2); };
const load = (m) => import(m).catch((e) => die(`cannot load ${m} (run npm ci in hostv2): ${e.message}`));
const { declarations, literals } = await load('../hostv2/scripts/neuLiteralCensus.mjs');
const { TOKEN_SOURCES, EXEMPT_AT, lineOf, cssColorSites, jsColorSites } = await load('../hostv2/scripts/tokenScan.mjs');
const { parse } = await load('../hostv2/node_modules/@babel/parser/lib/index.js').then((m) => m.default || m);

let opts;
try { opts = parseArgs({ options: { base: { type: 'string' }, allow: { type: 'string' } } }).values; } catch (e) { die(e.message); }
if (!opts.base) die('--base <sha> is required');

let root = process.cwd();
const git = (...a) => execFileSync('git', ['-c', 'core.quotePath=false', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
let base;
try { root = git('rev-parse', '--show-toplevel').trim(); base = git('rev-parse', '--verify', opts.base + '^{commit}').trim(); } catch (e) { die(`--base ${opts.base}: ${String(e.stderr || e.message).trim()}`); }
if (base === git('rev-parse', 'HEAD').trim()) die(`--base ${opts.base} is HEAD: name the commit this work started from`);
try { git('merge-base', '--is-ancestor', base, 'HEAD'); } catch { die(`--base ${opts.base} is not an earlier commit of HEAD`); }
const atBase = (f) => { try { return git('show', `${base}:${f}`); } catch { return null; } }; // null: not in the base
const read = (f) => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : null);

// ── the diff: file -> { added: line numbers in the new file, first: where the first hunk sits } ──
const changed = new Map();
let cur = null, old = null;
for (const l of git('diff', '-U0', '--no-renames', '--no-color', '--no-ext-diff', base).split('\n')) {
  if (l.startsWith('diff --git ')) {
    const m = l.match(/^diff --git a\/(.*) b\/\1$/);
    cur = m ? { added: new Set(), first: 0, body: [], hunk: false } : null;
    if (m) changed.set(m[1], cur);
    old = null; continue;
  }
  const h = cur && l.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
  if (cur && cur.hunk && /^[-+\\]/.test(l)) cur.body.push(l);
  if (!h) continue;
  cur.hunk = true;
  const from = Number(h[1]), n = h[2] === undefined ? 1 : Number(h[2]);
  cur.first = cur.first || Math.max(from, 1);
  for (let i = 0; i < n; i++) cur.added.add(from + i);
}
for (const f of git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
  const text = read(f) || '';
  const body = text ? text.replace(/\n$/, '').split('\n').map((l) => '+' + l).concat(text.endsWith('\n') ? [] : ['\\ No newline at end of file']) : [];
  changed.set(f, { added: new Set(text.split('\n').map((_, i) => i + 1)), first: 1, body });
}
// What the work changed in a file, as one hash. A diff with no lines (a binary file, an empty one) hashes the file itself.
const changeHash = (file) => {
  const { body = [] } = changed.get(file) || {};
  const full = path.join(root, file);
  const what = body.length ? body.join('\n') : fs.existsSync(full) ? fs.readFileSync(full) : 'deleted';
  return createHash('sha256').update(what).digest('hex');
};

if (!changed.size) die(`nothing changed since ${base.slice(0, 9)}`);

const findings = new Map(); // one per rule, file, line and subject
const report = (rule, file, line, what, subject = '') => {
  const k = [rule, file, line, subject].join('|');
  if (!findings.has(k)) findings.set(k, { rule, file, line, what: new Map() }); // text -> how many times on the line
  const w = findings.get(k).what;
  w.set(what, (w.get(what) || 0) + 1);
};

const HOST = /^hostv2\/src\/.*\.(css|jsx?|mjs)$/;
const JS = /\.(jsx?|mjs|cjs|tsx?)$/;
const TEST = /(^|\/)(e2e|test|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
const CONFIG = /(^|\/)playwright[^/]*\.config\.[cm]?js$|(^|\/)vite(st)?\.config\.[cm]?js$/;
const FROZEN = [/^src\/App\.js$/, /^hostv2\/src\/NeuInvite[^/]*$/, /^hostv2\/src\/whatsNew\.json$/];
const LIST = /^hostv2\/(test|e2e)\/[^/]*([Kk]nown[^/]*|[Bb]aseline|[Ee]xceptions)\.json$/;
const LIST_CODE = /(^|\/)cohesionSweepKnown\.mjs$/;
const LIST_CONST = /KNOWN|EXEMPT|ALLOW|WAIVE|BASELINE|CEILING|EXPIRES/; // a test's own lists and pinned limits

const ast = (src, file) => {
  try { return parse(src, { sourceType: 'module', plugins: /\.tsx?$/.test(file) ? ['jsx', 'typescript'] : ['jsx'], allowAwaitOutsideFunction: true }).program; } catch (e) { return die(`cannot parse ${file}: ${e.message}`); }
};
const walk = (n, fn, up = []) => {
  fn(n, up);
  for (const [k, v] of Object.entries(n)) {
    if (k === 'loc' || /Comments$/.test(k)) continue;
    for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walk(c, fn, [...up, n]);
  }
};
const keyName = (n) => (n.computed ? null : n.name ?? n.value ?? null);
const lines = (n) => Array.from({ length: n.loc.end.line - n.loc.start.line + 1 }, (_, i) => n.loc.start.line + i);

// ── literal ──
const LENGTH_OR_HEX = /px$|rem$|^#/;
const zIndexIn = (s) => [...s.matchAll(/z-index\s*:\s*(-?[1-9]\d*)/g)].map((m) => `z-index ${m[1]}`);
const UNITLESS = new Set(['opacity', 'flex', 'flex-grow', 'flex-shrink', 'font-weight', 'line-height', 'order']);
const kebab = (k) => String(k).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

// A literal the same rule already held in the base is still reported (its line was rewritten), and says so.
const cssLiterals = (file, src, added) => {
  const rows = src.split('\n');
  const had = new Set(declarations(atBase(file) || '').map((d) => `${d.ctx}|${d.prop}|${d.value}`.toLowerCase()));
  for (const d of declarations(src)) {
    if (d.ctx.split(' >> ').some((p) => EXEMPT_AT.test(p))) continue;
    // Outside :root a custom property is just a literal with a name, so it is read like any other.
    for (const lit of literals({ prop: d.prop.startsWith('--') ? 'custom' : d.prop, value: d.value })) {
      if (lit.startsWith('#') || /m?s$/.test(lit) && !/rem$/.test(lit)) continue; // colors below; durations are not in this rule
      for (let n = d.line; n <= d.end; n++) if (added.has(n) && rows[n - 1].toLowerCase().includes(lit)) report('literal', file, n, `${d.prop} ${lit}` + ([...had].some((k) => k.startsWith(`${d.ctx}|${d.prop}|`.toLowerCase()) && k.includes(lit)) ? ' (in the base too)' : ''));
    }
  }
};
const jsLiterals = (file, src, added) => {
  const hit = (node, what) => { const n = lines(node).find((x) => added.has(x)); if (n) report('literal', file, n, what); };
  walk(ast(src, file), (n, up) => {
    const inStyle = up.some((a) => a.type === 'JSXAttribute' && a.name.name === 'style');
    if (n.type === 'ObjectProperty') {
      const prop = kebab(keyName(n.key));
      const v = n.value.type === 'UnaryExpression' ? n.value.argument : n.value;
      if (v.type !== 'NumericLiteral') return;
      if (prop === 'z-index') { if (v.value) hit(n, `zIndex ${v.value}`); }
      else if (inStyle && !prop.startsWith('--') && !UNITLESS.has(prop)) literals({ prop, value: `${v.value}px` }).forEach((l) => hit(n, `${prop} ${l}`));
    } else if (n.type === 'StringLiteral' || n.type === 'TemplateElement') {
      const body = n.type === 'StringLiteral' ? n.value : n.value.raw.replace(/\/\*[\s\S]*?\*\//g, '');
      // Line by line, so a long style template reports the line that holds the value.
      body.split('\n').forEach((row, i) => {
        const at = n.loc.start.line + i;
        if (!added.has(at)) return;
        for (const l of literals({ prop: 'text', value: row })) if (LENGTH_OR_HEX.test(l) && !l.startsWith('#')) report('literal', file, at, l);
        zIndexIn(row).forEach((w) => report('literal', file, at, w));
      });
    }
  });
};
const colors = (file, src, added) => {
  const rows = src.split('\n');
  for (const n of (file.endsWith('.css') ? cssColorSites : jsColorSites)(src)) if (added.has(n)) report('literal', file, n, `color in "${rows[n - 1].trim()}"`);
};

// ── skip ──
const RUNNERS = new Set(['test', 'it', 'describe', 'suite']);
const skips = (file, src, added) => walk(ast(src, file), (n) => {
  if (n.type === 'Identifier' || n.type !== 'MemberExpression') return;
  const word = keyName(n.property);
  if (!['skip', 'only', 'fixme'].includes(word)) return;
  let o = n.object; while (o.type === 'MemberExpression') o = o.object;
  const at = n.property.loc.start.line;
  if (RUNNERS.has(o.name) && added.has(at)) report('skip', file, at, `${o.name} .${word}`);
});
const xskips = (file, src, added) => walk(ast(src, file), (n) => {
  if (n.type === 'CallExpression' && ['xit', 'xdescribe', 'fit', 'fdescribe', 'xtest'].includes(n.callee.name) && added.has(n.loc.start.line)) report('skip', file, n.loc.start.line, n.callee.name);
});

// ── timeout / retries ──
const TIME_KEYS = /^(timeout|retries|retry|repeatEach|testTimeout|hookTimeout|actionTimeout|navigationTimeout|globalTimeout)$/;
const TIME_CALLS = /^(setTimeout|setDefaultTimeout|setDefaultNavigationTimeout|slow)$/;
// every timeout or retry a source sets: { key, value (null: not a number we can work out), node }
const waits = (src, file) => {
  const out = [], consts = new Map();
  const num = (n) => {
    if (!n) return null;
    if (n.type === 'NumericLiteral') return n.value;
    if (n.type === 'Identifier') return consts.get(n.name) ?? null;
    if (n.type === 'BinaryExpression' && (n.operator === '*' || n.operator === '+')) { const a = num(n.left), b = num(n.right); return a === null || b === null ? null : n.operator === '*' ? a * b : a + b; }
    return null;
  };
  const tree = ast(src, file);
  walk(tree, (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') { const v = num(n.init); if (v !== null) consts.set(n.id.name, v); } });
  walk(tree, (n) => {
    if (n.type === 'ObjectProperty' && TIME_KEYS.test(keyName(n.key))) out.push({ key: keyName(n.key).replace(/^retry$/, 'retries'), value: num(n.value), node: n });
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && TIME_CALLS.test(keyName(n.callee.property))) {
      const call = keyName(n.callee.property), on = n.callee.object.name;
      if (call === 'slow') { if (RUNNERS.has(on)) out.push({ key: 'slow', value: null, node: n }); }
      else if (call !== 'setTimeout') out.push({ key: 'timeout', value: num(n.arguments[0]), node: n });
      else if (RUNNERS.has(on)) out.push({ key: 'test timeout', value: num(n.arguments[0]), node: n }); // a whole test's limit, not one wait's
    }
  });
  return out;
};
let defaults;
const configDefaults = () => {
  if (defaults) return defaults;
  defaults = { timeout: 30000, retries: 0 }; // Playwright's own, when the config says nothing
  const src = atBase('hostv2/playwright.config.mjs');
  if (src) walk(ast(src, 'playwright.config.mjs'), (n, up) => {
    const top = up.filter((a) => a.type === 'ObjectExpression').length === 1;
    if (top && n.type === 'ObjectProperty' && keyName(n.key) in defaults && n.value.type === 'NumericLiteral') defaults[keyName(n.key)] = n.value.value;
  });
  return defaults;
};
const timeouts = (file, src, added) => {
  const before = atBase(file);
  const had = before === null ? [] : waits(before, file);
  for (const w of waits(src, file)) {
    const at = lines(w.node).find((x) => added.has(x));
    if (!at) continue;
    const same = had.filter((h) => h.key === w.key).map((h) => h.value).filter((v) => v !== null);
    const limit = same.length ? Math.max(...same) : configDefaults()[/retries|repeat/.test(w.key) ? 'retries' : 'timeout'];
    if (w.value === null) report('timeout', file, at, `${w.key}: not a number this check can work out`, w.key);
    else if (w.value > limit) report('timeout', file, at, `${w.key} ${w.value}, above ${limit}`, w.key);
  }
};

// ── known-red ──
// A list as a flat set of facts, parents first: each entry by its id, each key, count and expiry by its path.
const facts = (json) => {
  const out = new Map();
  const visit = (v, at, key) => {
    const inside = v && typeof v === 'object';
    if (at) out.set(at, { key, value: inside ? null : v, empty: inside && !Object.keys(v).length });
    if (Array.isArray(v)) v.forEach((e) => { const id = e && typeof e === 'object' ? e.id ?? e.selector ?? JSON.stringify(e) : e; visit(e && typeof e === 'object' ? e : true, `${at}[${id}]`, String(id)); });
    else if (inside) Object.entries(v).forEach(([k, x]) => visit(x, `${at}.${k}`, k));
  };
  visit(json, '', '');
  return out;
};
// `was` and `now` are facts(); `lineFor` places a finding on the added line that shows it.
const grown = (file, was, now, lineFor) => {
  const fresh = [];
  for (const [at, { key, value, empty }] of now) {
    if (fresh.some((f) => at.startsWith(f + '.') || at.startsWith(f + '['))) continue; // a new entry is one finding, not one per field
    const before = was.get(at)?.value;
    if (!was.has(at)) {
      if (empty) continue; // a new list with nothing in it forgives nothing
      fresh.push(at);
      report('known-red', file, lineFor(key), typeof value === 'number' ? `${at.slice(1)} 0 -> ${value}` : `new entry ${key}`, at);
    } else if (typeof value === 'number' && value > (before ?? 0)) report('known-red', file, lineFor(String(value)), `${at.slice(1)} ${before ?? 0} -> ${value}`, at);
    else if (typeof value === 'string' && /expires/i.test(at) && value > String(before)) report('known-red', file, lineFor(value), `${at.slice(1)} ${before} -> ${value}`, at);
  }
};
const placeIn = (src, info) => { const rows = src.split('\n'); return (needle) => [...info.added].find((n) => rows[n - 1]?.includes(needle)) ?? info.first; };
const listGrowth = (file, src, info) => {
  const before = atBase(file);
  const json = (s) => { try { return JSON.parse(s); } catch (e) { return die(`cannot read ${file}: ${e.message}`); } };
  grown(file, facts(before === null ? {} : json(before)), facts(json(src)), placeIn(src, info));
};
// A list written in code, read as the value it spells; what cannot be worked out is its own source text.
const spelled = (n, src) => {
  if (!n) return null;
  if (n.type === 'ArrayExpression') return n.elements.map((e) => spelled(e, src));
  if (n.type === 'ObjectExpression') return Object.fromEntries(n.properties.map((p) => [p.type === 'ObjectProperty' ? keyName(p.key) ?? src.slice(p.key.start, p.key.end) : src.slice(p.start, p.end), p.type === 'ObjectProperty' ? spelled(p.value, src) : true]));
  if (n.type === 'NewExpression' || n.type === 'CallExpression') return n.arguments.length ? spelled(n.arguments[0], src) : [];
  if (['NumericLiteral', 'StringLiteral', 'BooleanLiteral'].includes(n.type)) return n.value;
  return src.slice(n.start, n.end);
};
const listsIn = (file, src) => {
  const out = {};
  walk(ast(src, file), (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && LIST_CONST.test(n.id.name)) out[n.id.name] = spelled(n.init, src); });
  return out;
};
const codeListGrowth = (file, src, info) => {
  const before = atBase(file);
  const now = listsIn(file, src);
  if (Object.keys(now).length) grown(file, facts(before === null ? {} : listsIn(file, before)), facts(now), placeIn(src, info));
};

for (const [file, info] of [...changed].sort()) {
  if (FROZEN.some((re) => re.test(file))) report('frozen', file, info.first || 1, 'frozen file edited');
  const src = read(file);
  if (src === null) continue; // deleted
  const { added } = info;
  if (LIST.test(file)) listGrowth(file, src, info);
  if (!added.size) continue;
  if (LIST_CODE.test(file)) src.split('\n').forEach((row, i) => {
    if (added.has(i + 1) && !/^\s*(\/\/.*)?$/.test(row)) report('known-red', file, i + 1, row.trim());
  });
  else if (JS.test(file) && TEST.test(file)) codeListGrowth(file, src, info);
  if (HOST.test(file) && !TEST.test(file) && !TOKEN_SOURCES.has(path.basename(file))) {
    (file.endsWith('.css') ? cssLiterals : jsLiterals)(file, src, added);
    colors(file, src, added);
  }
  if (JS.test(file) && TEST.test(file)) { skips(file, src, added); xskips(file, src, added); }
  if (JS.test(file) && (TEST.test(file) || CONFIG.test(file))) timeouts(file, src, added);
}

// ── the approval record ──
const RECORD = 'scripts/preflightApprovals.json';
if (changed.has(RECORD)) {
  if (changed.size === 1) console.log(`FLAG approvals ${RECORD}: the approval record changed; check each record against the owner's words`);
  else report('approvals', RECORD, 1, 'approval record edited');
}

// ── allow list, then the verdict ──
let allow = [];
if (opts.allow) {
  try { allow = JSON.parse(fs.readFileSync(opts.allow, 'utf8')); } catch (e) { die(`--allow ${opts.allow}: ${e.message}`); }
  if (!Array.isArray(allow) || !allow.every((a) => a.rule && a.file && a.line && Array.isArray(a.what) && a.what.length && String(a.reason || '').trim())) die('--allow: a list of {rule, file, line, what: [text], reason}, each with a reason');
}
// The owner's approvals, from the preview's copy only (never this work's): no preview or no file means none.
const APPROVALS = `origin/neu-preview:${RECORD}`;
let approvals = [];
if (allow.length) {
  let text = null;
  try { text = git('show', APPROVALS); } catch { text = null; }
  if (text !== null) {
    try { approvals = JSON.parse(text); } catch (e) { die(`${APPROVALS}: ${e.message}`); }
    if (!Array.isArray(approvals)) die(`${APPROVALS}: not a list`);
  }
}
const said = (v) => typeof v === 'string' && v.trim() !== '';
const approved = (a) => approvals.some((p) => p && p.rule === a.rule && p.file === a.file && Number(p.line) === Number(a.line)
  && Array.isArray(p.what) && a.what.every((w) => p.what.includes(w)) && p.change === changeHash(a.file) && said(p.date) && said(p.words));
const refused = allow.filter((a) => !approved(a));
refused.forEach((a) => console.log(`REFUSED allow entry with no recorded owner approval: ${a.rule} ${a.file}:${a.line} ${a.what.join(', ')} (${a.reason}); the change is ${changeHash(a.file)}`));
allow = allow.filter(approved);
const used = new Set();
const bare = (w) => w.replace(' (in the base too)', '');
let failed = 0, allowed = 0;
for (const f of findings.values()) {
  const at = `${f.rule} ${f.file}:${f.line}`;
  const rest = [];
  const cleared = new Map(); // allow entry -> the texts it cleared here
  for (const [w, n] of f.what) {
    const text = n > 1 ? `${w} x${n}` : w;
    const i = f.rule === 'approvals' ? -1 : allow.findIndex((a) => a.rule === f.rule && a.file === f.file && Number(a.line) === f.line && a.what.includes(bare(text)));
    if (i < 0) { rest.push(text); continue; }
    used.add(`${i} ${bare(text)}`);
    cleared.set(i, [...(cleared.get(i) || []), text]);
  }
  if (rest.length) { failed++; console.log(`FAIL ${at} ${rest.join(', ')}`); }
  for (const [i, texts] of cleared) { allowed++; console.log(`ALLOWED ${at} ${texts.join(', ')} — ${allow[i].reason}`); }
}
const unused = allow.flatMap((a, i) => a.what.filter((w) => !used.has(`${i} ${w}`)).map((w) => `${a.rule} ${a.file}:${a.line} ${w} (${a.reason})`));
unused.forEach((u) => console.log(`UNUSED allow entry matches nothing: ${u}`));
console.log(`preflight: ${changed.size} files changed since ${base.slice(0, 9)}; ${failed} failing, ${allowed} allowed, ${unused.length} unused allow entries, ${refused.length} refused`);
process.exitCode = failed || unused.length || refused.length ? 1 : 0;
