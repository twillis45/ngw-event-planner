#!/usr/bin/env node
// docs/audits/INDEX.md check (12/15/2026). `npm run audits:index`.
// Fails (exit 1) on: a file linked from two rows, a row whose file does not
// exist, a file in docs/audits/ with no row (the 65 that predate this check are
// grandfathered in audits-index-grandfathered.json; a NEW one fails), and a
// grandfathered name that now has a row or is gone (stale, so the list shrinks).
// Warns (never fails) on a row dated out of its table's own direction: the
// file's tables are mixed (the "newest first" rule in the file is not followed
// by its own rows), so only a warning is honest.
// Pairs with `.gitattributes` (`docs/audits/INDEX.md merge=union`): union merges
// both sides' appended rows, and this check catches what union cannot, a row
// added twice with different text.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');

// Returns { errors: string[], warnings: string[] }.
export function checkAuditsIndex({ dir = path.join(ROOT, 'docs', 'audits'), grandfathered } = {}) {
  const errors = [];
  const warnings = [];
  const index = path.join(dir, 'INDEX.md');
  if (!fs.existsSync(index)) return { errors: [`${index} does not exist`], warnings };
  if (!grandfathered) {
    const gf = path.join(HERE, 'audits-index-grandfathered.json');
    grandfathered = fs.existsSync(gf) ? JSON.parse(fs.readFileSync(gf, 'utf8')).files : [];
  }
  const lines = fs.readFileSync(index, 'utf8').split('\n');
  const rowsByFile = new Map(); // file -> [line numbers]
  const tables = []; // each: [{ n, date }]
  let table = null;
  lines.forEach((line, i) => {
    const n = i + 1;
    if (!/^\|/.test(line)) { table = null; return; }
    if (/^\|\s*-/.test(line) || /^\|\s*Date\s*\|/.test(line)) { if (!table) { table = []; tables.push(table); } return; }
    if (!table) { table = []; tables.push(table); }
    const date = (line.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|/) || [])[1];
    if (date) table.push({ n, date });
    for (const m of line.matchAll(/\]\(([^)\s/]+\.(?:md|json))\)/g)) {
      if (!rowsByFile.has(m[1])) rowsByFile.set(m[1], []);
      rowsByFile.get(m[1]).push(n);
    }
  });
  for (const [f, ns] of rowsByFile) {
    if (ns.length > 1) errors.push(`duplicate row: ${f} is linked from lines ${ns.join(', ')}`);
    if (!fs.existsSync(path.join(dir, f))) errors.push(`row without a file: line ${ns[0]} links ${f}, which does not exist`);
  }
  const files = fs.readdirSync(dir).filter((f) => /\.(md|json)$/.test(f) && f !== 'INDEX.md');
  for (const f of files) {
    if (!rowsByFile.has(f) && !grandfathered.includes(f)) errors.push(`file without a row: ${f} has no row in INDEX.md (add one in the same commit)`);
  }
  for (const f of grandfathered) {
    if (rowsByFile.has(f)) errors.push(`stale grandfather entry: ${f} now has a row; remove it from audits-index-grandfathered.json`);
    else if (!files.includes(f)) errors.push(`stale grandfather entry: ${f} no longer exists; remove it from audits-index-grandfathered.json`);
  }
  for (const t of tables) {
    if (t.length < 3) continue;
    let desc = 0; let asc = 0;
    for (let k = 1; k < t.length; k++) { if (t[k].date < t[k - 1].date) desc++; else if (t[k].date > t[k - 1].date) asc++; }
    const dir2 = desc >= asc ? 'newest first' : 'oldest first';
    for (let k = 1; k < t.length; k++) {
      const out = dir2 === 'newest first' ? t[k].date > t[k - 1].date : t[k].date < t[k - 1].date;
      if (out) warnings.push(`order: line ${t[k].n} (${t[k].date}) is out of its table's ${dir2} order`);
    }
  }
  return { errors, warnings };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const dirArg = process.argv[2];
  const { errors, warnings } = checkAuditsIndex(dirArg ? { dir: path.resolve(dirArg) } : {});
  const shown = warnings.slice(0, 5);
  for (const w of shown) console.warn(`WARN  ${w}`);
  if (warnings.length > shown.length) console.warn(`WARN  ... and ${warnings.length - shown.length} more order warnings (not failures)`);
  for (const e of errors) console.error(`FAIL  ${e}`);
  console.log(errors.length ? `audits:index FAILED (${errors.length})` : `audits:index ok (${warnings.length} order warnings)`);
  process.exit(errors.length ? 1 : 0);
}
