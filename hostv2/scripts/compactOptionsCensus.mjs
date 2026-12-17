// ─── THE LONG-OPTION CENSUS (owner 12/16/2026 03:04: "wasted space with all of the options listed this way") ───
// A RATCHET. A group of more than LONG_OVER options (docs/audits/2026-12-16_COMPACT_OPTIONS.md says why 6) that the shell draws
// as a button per option, always open, wastes the screen for the common case (nothing applies). The one recipe is
// CompactOptions.jsx: a row "Allergies: None" and one key that opens the list. This script finds, in source text, every place that
// maps a long option list straight into buttons or chips, per file. test/compactOptionsCensus.test.mjs fails when a count goes UP
// or a new file starts; paying one down lowers test/compactOptionsBaseline.json (node scripts/compactOptionsCensus.mjs --write
// refuses to raise a count). It reads text, so it proves where a long list is drawn, not what it shows (e2e/compactOptions.spec.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
export const BASELINE = path.join(HERE, '..', 'test', 'compactOptionsBaseline.json');
export const LONG_OVER = 6;               // a group of 7 or more compacts; 6 or fewer stays inline
export const RECIPE_FILE = 'hostv2/src/CompactOptions.jsx';   // the one place that draws every option, once, inside its picker

const walk = (dir, exts) => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (['node_modules', '__tests__', 'assets', 'dist', 'build'].includes(e.name)) continue; out.push(...walk(p, exts)); }
    else if (exts.some((x) => e.name.endsWith(x)) && !/\.test\./.test(e.name)) out.push(p);
  }
  return out;
};
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const strs = (body) => (body.match(/'[^'\n]*'|"[^"\n]*"/g) || []).length;

// every exported or file-level literal list of strings with more than LONG_OVER entries in src/lib and hostv2/src: name -> length
export function longLists() {
  const found = {};
  for (const f of [...walk(path.join(REPO, 'src', 'lib'), ['.js']), ...walk(path.join(REPO, 'hostv2', 'src'), ['.js', '.jsx'])]) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/(?:export\s+)?const\s+([A-Z][A-Z0-9_]+)\s*=\s*(?:Object\.freeze\(\s*)?\[([^\]]*)\]/g)) {
      const n = strs(m[2]);
      if (n > LONG_OVER && m[2].replace(/'[^'\n]*'|"[^"\n]*"|\s|,/g, '') === '') found[m[1]] = Math.max(found[m[1]] || 0, n);
    }
    // an alias: export const A = B;  where B is already long
  }
  for (const f of walk(path.join(REPO, 'src', 'lib'), ['.js'])) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/export\s+const\s+([A-Z][A-Z0-9_]+)\s*=\s*([A-Z][A-Z0-9_]+)\s*;/g)) if (found[m[2]]) found[m[1]] = found[m[2]];
  }
  return found;
}

// a place that maps one of those lists (or a literal long list) into buttons or chips, per file
export function census() {
  const lists = longLists();
  const names = Object.keys(lists);
  const out = {}; const sites = [];
  // multi-select = the group holds several answers (a membership test or a toggle); a pick-one list is a different recipe and is only listed
  const add = (r, t, i, name, kind, tail) => {
    const multi = /\.includes\(|toggleIn|toggle\(|answerList|\.has\(/.test(t.slice(i, i + 700)) || kind === 'passed to a helper' && /toggleIn/.test(t);
    if (multi) out[r] = (out[r] || 0) + 1;
    sites.push({ file: r, line: t.slice(0, i).split('\n').length, list: name, options: lists[name] || null, kind, select: multi ? 'multi' : 'single' });
  };
  for (const f of walk(path.join(REPO, 'hostv2', 'src'), ['.jsx'])) {
    const r = rel(f); if (r === RECIPE_FILE) continue;
    const t = fs.readFileSync(f, 'utf8');
    const hit = (name, i, kind) => {
      const tail = t.slice(i, i + 700);
      if (!/<button|chip\(|<Chip\b|className="chip"|role="radio"/.test(tail)) return;
      add(r, t, i, name, kind, tail);
    };
    for (const n of names) for (const m of t.matchAll(new RegExp('\\b' + n + '\\.map\\(', 'g'))) hit(n, m.index, 'named list');
    // handed to a local helper that draws the buttons: chips(i, 'allergies', TRAVELER_ALLERGIES, 'Allergies') / options={LIST}
    if (/aria-pressed|role="radio"/.test(t) && /\.map\(/.test(t)) {
      for (const n of names) for (const m of t.matchAll(new RegExp('(?:[A-Za-z]*(?:[Cc]hip|[Pp]ill|[Oo]ption|[Pp]ick|[Cc]hoice)[A-Za-z]*\\([^)\\n]*|options=\\{)\\b' + n + '\\b', 'g'))) {
        add(r, t, m.index, n, 'passed to a helper', t.slice(0, 0) + t);
      }
    }
    for (const m of t.matchAll(/\[((?:\s*(?:'[^'\n]*'|"[^"\n]*")\s*,?){7,})\]\.map\(/g)) hit('literal', m.index, 'literal list');
  }
  return { counts: out, sites, lists };
}

export const total = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const now = census().counts;
  if (process.argv.includes('--sites')) console.log(JSON.stringify(census(), null, 1));
  else if (process.argv.includes('--write')) {
    const old = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
    const up = old ? Object.entries(now).filter(([f, n]) => n > (old[f] || 0)) : [];
    if (up.length && !process.argv.includes('--force')) { console.error('refusing to raise a count: ' + JSON.stringify(up)); process.exit(1); }
    fs.writeFileSync(BASELINE, JSON.stringify(now, null, 1) + '\n'); console.log('wrote', BASELINE, total(now));
  } else console.log(JSON.stringify(now, null, 1), total(now));
}
