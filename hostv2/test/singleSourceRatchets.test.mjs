// ─── SINGLE SOURCE, AS A RATCHET (owner 12/15/2026: "remember single sources. we shouldn't be pulling the same answers from different places.") ───
// docs/audits/2026-12-15_SINGLE_SOURCE_SWEEP.md counts the places that restate a fact instead of reading its one home.
// This test pins today's count per file (test/singleSourceBaseline.json, the grandfather list) so the number can only fall:
// a second label for a plan door, a ninth local money formatter, a UTC "today", a raw storage key, a new hex or px font size
// each fails here, naming the file. Paying a copy down lowers the baseline: node scripts/singleSourceCensus.mjs --write
// (it refuses to raise a count; --force is for a reviewed exception). Red-proofed in the audit: reintroduce each fault, watch it fail.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { census, total, HOMES, BASELINE, REPO } from '../scripts/singleSourceCensus.mjs';
import path from 'node:path';

const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
const now = census();
const FACTS = Object.keys(HOMES);

describe('single source: restating a fact is grandfathered, never growing', () => {
  it('(premise) the census found its labels and every fact has copies to count', () => {
    expect(now._labels.length).toBeGreaterThanOrEqual(15);
    for (const k of FACTS) expect(total(base[k]), k + ' baseline is empty, so the ratchet would pass anything').toBeGreaterThan(0);
  });
  it('(premise) each fact names a home that exists', () => {
    for (const f of ['src/lib/sectionDirectory.js', 'src/lib/currency.js', 'src/lib/dates.js', 'src/lib/customEventStore.js', 'hostv2/src/theme.js', 'hostv2/src/neuTokens.json']) {
      expect(fs.existsSync(path.join(REPO, f)), f).toBe(true);
    }
  });
  for (const k of FACTS) {
    it(k + ': no file restates it more than today, and no new file starts', () => {
      const over = Object.entries(now[k]).filter(([f, n]) => n > ((base[k] || {})[f] || 0)).map(([f, n]) => f + ' ' + ((base[k] || {})[f] || 0) + ' -> ' + n);
      expect(over, 'home: ' + HOMES[k]).toEqual([]);
    });
  }
});

// THE CELIAC WORD (rule 2): the test is written once per side (web: lib/dietOptions.js, server: app/outward.py). It was
// copied six times. No baseline: there are no grandfathered copies. A copy is the British spelling anywhere in code, or
// the word, in any case, inside a string or a regex. Sample events and playbook prose are content.
const CELIAC_HOMES = ['src/lib/dietOptions.js', 'backend/app/outward.py'];
const CONTENT = /(^|\/)(data|__tests__|node_modules)(\/|$)|\.test\.|^src\/App\.js$/;
// The word as a word (\b written in a regex counts), not part of a name like CELIAC_KEY: after an opening quote or slash on its line.
const COPY = /coeliac|(['"`/])(?:(?!\1).)*?(?:\\b|(?<![A-Za-z_]))celiac(?![A-Za-z_])/i;
// THE CHIP'S LABEL IS NOT THE WORD TEST: these lines name the "Celiac" chip (or the need), listed by file. Only the listed text is excused.
const CELIAC_LABELS = {
  'src/lib/dietRows.js': "CELIAC_KEY = 'celiac, gluten or wheat allergy'",
  'src/lib/doItForMe.js': "allergyChoicesOf(ev).includes('Celiac')",
  'src/lib/playbooks/index.js': "'Celiac':",
  'backend/app/routers/helper_link.py': '"Celiac" in ticks',
};
const sources = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => {
  const f = `${dir}/${e.name}`;
  if (CONTENT.test(f)) return [];
  if (e.isDirectory()) return sources(f);
  return /\.(js|jsx|mjs|ts|tsx|py)$/.test(e.name) ? [f] : [];
});
const code = (line) => !/^\s*(\/\/|\/\*|\*|#)/.test(line);
const linesOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter(code);
const isCopy = (line, f) => COPY.test(CELIAC_LABELS[f] ? line.replace(CELIAC_LABELS[f], '') : line);

describe('single source: the celiac word test has one home per side', () => {
  it('(premise) the detector sees every shape the copies took', () => {
    for (const l of [String.raw`/^\s*(celiac|coeliac)\s*$/i.test(k)`, String.raw`/celiac/i.test(w)`, String.raw`['Gluten-free', /gluten|celiac/],`,
      String.raw`re.search(r"\bceliac\b", s)`, "if (word === 'celiac') {", 'ok = w in ("celiac",)', String.raw`/\bCeliac\b/i.test(w)`, "if (note.includes('has celiac')) {", 'said = "Severe COELIAC"']) expect(isCopy(l), l).toBe(true);
  });
  it('no other file writes it', () => {
    const found = ['src', 'hostv2/src', 'backend/app'].flatMap(sources).filter((f) => !CELIAC_HOMES.includes(f))
      .flatMap((f) => linesOf(f).filter((l) => isCopy(l, f)).map((l) => `${f}: ${l.trim()}`));
    expect(found).toEqual([]);
  });
  it('each listed label line is still there once (a gone line leaves the list)', () => {
    for (const [f, label] of Object.entries(CELIAC_LABELS)) expect(linesOf(f).filter((l) => l.includes(label)).length, f).toBe(1);
  });
  it('each home states the word list once', () => {
    for (const f of CELIAC_HOMES) expect(linesOf(f).filter((l) => l.includes('coeliac')).length, f).toBe(1);
  });
});
