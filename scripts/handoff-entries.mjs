#!/usr/bin/env node
// ─── HANDOFF ENTRIES: one file per branch, folded into HANDOFF.md ────────────
// Owner, 12/9/2026: every PR prepending to HANDOFF.md made every two PRs in
// flight conflict, and each conflict re-ran CI. Entries now live one per file
// in handoff/ (see handoff/README.md), and this script:
//   (no flag)  checks each entry: named YYYY-MM-DD-<slug>.md, starts with "## "
//   --fold     moves them into HANDOFF.md under the marker, newest first, and
//              deletes the files (the one end-of-session PR runs this)
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = resolve(ROOT, 'handoff');
const FILE = resolve(ROOT, 'HANDOFF.md');
export const MARKER = '<!-- handoff entries: folded from handoff/, newest first -->';
export const NAME = /^\d{4}-\d{2}-\d{2}-[a-z0-9][a-z0-9.-]*\.md$/;

export function entryProblems(name, text) {
  const out = [];
  if (!NAME.test(name)) out.push(`${name}: name it YYYY-MM-DD-<branch>.md`);
  if (!/^## \S/.test(text)) out.push(`${name}: start with the entry's "## " heading`);
  return out;
}

// Newest first: by the date in the name, then by name, both descending.
export function fold(handoff, entries) {
  if (!handoff.includes(MARKER)) throw new Error('HANDOFF.md has no entries marker: ' + MARKER);
  const body = [...entries].sort((a, b) => (a.name < b.name ? 1 : -1))
    .map((e) => e.text.trim() + '\n').join('\n');
  return body ? handoff.replace(MARKER, MARKER + '\n\n' + body) : handoff;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const names = existsSync(DIR) ? readdirSync(DIR).filter((n) => n.endsWith('.md') && n !== 'README.md') : [];
  const entries = names.map((name) => ({ name, text: readFileSync(resolve(DIR, name), 'utf8') }));
  const problems = entries.flatMap((e) => entryProblems(e.name, e.text));
  if (problems.length) { console.error('✗ handoff entries:\n  ' + problems.join('\n  ')); process.exit(1); }
  if (process.argv.includes('--fold')) {
    writeFileSync(FILE, fold(readFileSync(FILE, 'utf8'), entries));
    for (const e of entries) unlinkSync(resolve(DIR, e.name));
    console.log(`✓ folded ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} into HANDOFF.md`);
  } else {
    console.log(`✓ ${entries.length} handoff entr${entries.length === 1 ? 'y' : 'ies'} waiting to fold`);
  }
}
