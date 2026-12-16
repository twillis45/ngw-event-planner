// ─── THE SINGLE-SOURCE CENSUS (owner 12/15/2026: "remember single sources. we shouldn't be pulling the same answers from different places.") ───
// A RATCHET, not a rule of nature. Each fact below has ONE home (named in HOMES). This script counts the places that
// restate the fact instead of reading it, per file, and test/singleSourceRatchets.test.mjs fails when a count goes UP
// or a new file starts restating one. The baseline (test/singleSourceBaseline.json) is the grandfather list: the
// copies that exist today. It only ever shrinks: `node scripts/singleSourceCensus.mjs --write` refuses to raise a count.
// Nothing here reads a screen; it reads source text, so it proves where a fact is derived, not what it shows
// (e2e/oneValueEverySurface.spec.mjs does the second half).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
export const BASELINE = path.join(HERE, '..', 'test', 'singleSourceBaseline.json');

export const HOMES = {
  sectionLabelLiterals: 'src/lib/sectionDirectory.js (sectionGroups) names every plan door; read label, never retype it',
  localMoneyHelpers: 'src/lib/currency.js (formatCurrency / formatMoney)',
  utcToday: 'src/lib/dates.js (localISO / getToday): toISOString() is UTC, a different "today" after about 7 PM in US time zones',
  rawCustomEventsKey: 'src/lib/customEventStore.js (LS_CUSTOMS)',
  labelMapsInHostv2: 'one map per concept; AREA_LABELS, KEY_WORDS and PART_TITLE all name plan parts today',
  hexInCss: 'hostv2/src/neuTokens.json via theme.js (var(--neu-*))',
  hexInJs: 'hostv2/src/theme.js and neuTokens.json',
  pxFontSizeCss: 'the --t-* type tokens',
  placeholderWords: 'src/lib/partPath.js (emptyLine): an unanswered row says its own question (step.ask) or nothing; no page writes "Not yet" / "Not set" itself. State words live in statusLegend',
};
// The words an unanswered row used to say in place of a question (owner, 12/16/2026). Whole string literals only: '—' (a numeric
// tile's dash, the meal sentinel) and 'Pending' (the RSVP value) are data, not copy, and are left out on purpose.
export const PLACEHOLDER_WORDS = ['Not yet', 'Not set yet', 'Not set', 'None yet', 'Nothing yet', 'Not noted yet', 'Not booked yet', 'Nothing booked yet', 'Nothing to buy yet', 'No one yet', 'Not decided', 'TBD'];

const walk = (dir, exts, skip = []) => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (['node_modules', '__tests__', 'playbooks', 'assets', 'dist', 'build'].includes(e.name)) continue; out.push(...walk(p, exts, skip)); }
    else if (exts.some((x) => e.name.endsWith(x)) && !/\.test\./.test(e.name) && !skip.includes(e.name)) out.push(p);
  }
  return out;
};
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const tally = (files, fn, { comments = true } = {}) => {
  const out = {};
  for (const f of files) {
    let s = fs.readFileSync(f, 'utf8');
    if (comments) s = stripComments(s);
    const n = fn(s, f);
    if (n > 0) out[rel(f)] = n;
  }
  return out;
};
const count = (s, re) => (s.match(re) || []).length;

export function sectionLabels() {
  const s = fs.readFileSync(path.join(REPO, 'src/lib/sectionDirectory.js'), 'utf8');
  const labels = [...s.matchAll(/\{ k: '[a-z]+', label: '([^']+)'/g)].map((m) => m[1]);
  return [...new Set(labels)];
}

export function census() {
  const JS = [...walk(path.join(REPO, 'hostv2/src'), ['.js', '.jsx']), ...walk(path.join(REPO, 'src/lib'), ['.js', '.mjs', '.jsx'])];
  const HOSTV2_JS = JS.filter((f) => rel(f).startsWith('hostv2/src/'));
  const CSS = walk(path.join(REPO, 'hostv2/src'), ['.css']);
  const labels = sectionLabels().filter((l) => / /.test(l)).map((l) => l.replace(/’/g, "'"));
  const esc = (l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]");
  const labelRe = labels.map((l) => new RegExp('([\'"`>])' + esc(l) + '([\'"`<])', 'g'));
  return {
    _labels: labels,
    sectionLabelLiterals: tally(JS.filter((f) => rel(f) !== 'src/lib/sectionDirectory.js'), (s) => labelRe.reduce((n, re) => n + count(s, re), 0)),
    localMoneyHelpers: tally(JS.filter((f) => rel(f) !== 'src/lib/currency.js'), (s) => count(s, /(?:const|function)\s+(?:money|usd|fmtMoney|fmtUsd|dollars|fmtDollars|money0|formatMoney)\b/g)),
    utcToday: tally(JS, (s) => count(s, /toISOString\(\)\s*\.(?:slice|substring)\(\s*0\s*,\s*10\s*\)/g)),
    rawCustomEventsKey: tally(JS.filter((f) => rel(f) !== 'src/lib/customEventStore.js'), (s) => count(s, /['"`]ngw-hostv2-custom-events['"`]/g)),
    labelMapsInHostv2: tally(HOSTV2_JS, (s) => count(s, /^\s*(?:export\s+)?const\s+[A-Z][A-Z_]*(?:LABELS?|TITLES?|WORDS)\s*=\s*\{/gm)),
    hexInCss: tally(CSS, (s) => count(s, /#[0-9a-fA-F]{3,8}\b/g), { comments: false }),
    hexInJs: tally(HOSTV2_JS.filter((f) => rel(f) !== 'hostv2/src/theme.js'), (s) => count(s, /['"`]#[0-9a-fA-F]{3,8}['"`]/g)),
    placeholderWords: tally(JS, (s) => count(s, new RegExp('[\'"`](?:' + PLACEHOLDER_WORDS.join('|') + ')[\'"`]', 'g'))),
    pxFontSizeCss: tally(CSS, (s) => count(s, /font-size:\s*[0-9.]+px/g), { comments: false }),
  };
}
export const total = (m) => Object.values(m || {}).reduce((a, b) => a + b, 0);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = census();
  const { _labels, ...facts } = now;
  if (process.argv.includes('--write')) {
    const old = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
    if (old && !process.argv.includes('--force')) {
      for (const k of Object.keys(facts)) if (old[k]) for (const [f, n] of Object.entries(facts[k])) if (n > ((old[k] || {})[f] || 0)) { console.error(`refusing to raise ${k} ${f}: ${(old[k] || {})[f] || 0} -> ${n}`); process.exit(1); }
    }
    fs.writeFileSync(BASELINE, JSON.stringify(facts, null, 1) + '\n');
    console.log('baseline written');
  }
  for (const k of Object.keys(facts)) console.log(k.padEnd(24), String(total(facts[k])).padStart(5), 'in', String(Object.keys(facts[k]).length).padStart(3), 'files  home:', HOMES[k]);
  console.log('section labels read from sectionDirectory:', _labels.length);
}
