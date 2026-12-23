// ─── ONE SOURCE FOR THE CORPUS TOTALS (owner rule 12/23/2026: "Systematic single source tokenized") ───
//
// Four suites once each carried the playbook corpus totals as bare numbers
// (decisions, block uses, cost targets, vendors, impacts...). One added
// decision meant editing the same fact in four files, and a missed edit was a
// red suite nobody could explain. The totals now live ONCE, with provenance, in
// lib/__fixtures__/corpusCensus.js; a suite that needs one imports it.
//
// This is a RATCHET in the style of textGateRatchet: it fails when a census
// value reappears as a literal in a suite that imports ALL_PLAYBOOKS, or in
// any suite that already reads the census. A line that is a different fact
// that happens to share the number goes in EXCEPTIONS with the reason.
import fs from 'fs';
import path from 'path';
import { CENSUS, CENSUS_VALUES, CENSUS_ADDITIONS } from '../__fixtures__/corpusCensus';
import { ALL_PLAYBOOKS } from '../playbooks';

const DIR = __dirname;
// Values big enough that a match elsewhere is the corpus total, not a coincidence.
// Small ones (vendors 29, lift 32, unmapped 77, over-ceiling 65/79) are policed
// only inside suites that import the census.
const FOUR = ['howMuchOpensUp.test.js', 'researchCanAddACostFactor.test.js', 'whatElseThisChanges.test.js', 'oneVocabularyForWhatBlocks.test.js'];
const BIG = CENSUS_VALUES.filter((n) => n >= 100);

// file -> [literal, reason]
const EXCEPTIONS = {};

const strip = (src) => src.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
const literalsIn = (src) => {
  const out = [];
  strip(src).split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/\.(?:toBe|toEqual|toBeGreaterThan|toBeLessThan|toBeGreaterThanOrEqual|toBeLessThanOrEqual)\(\s*(\d+)\s*\)/g)) out.push([Number(m[1]), i + 1]);
    for (const m of line.matchAll(/\b\d+\s*:\s*(\d+)\b/g)) out.push([Number(m[1]), i + 1]); // { 0: 256 } tables
  });
  return out;
};

describe('corpus totals live in one place', () => {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.test.js') && f !== path.basename(__filename));
  const sources = files.map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]);

  test('no suite restates a census value as a literal', () => {
    const hits = [];
    for (const [f, src] of sources) {
      const readsCensus = /corpusCensus/.test(src);
      if (!readsCensus && !/ALL_PLAYBOOKS/.test(src)) continue;
      const watch = readsCensus || FOUR.includes(f) ? CENSUS_VALUES : BIG;
      for (const [n, line] of literalsIn(src)) {
        if (!watch.includes(n)) continue;
        if ((EXCEPTIONS[f] || []).some(([lit]) => lit === n)) continue;
        hits.push(`${f}:${line} states ${n} (census: ${Object.keys(CENSUS).filter((k) => CENSUS[k].value === n).join(', ')}). Import it from lib/__fixtures__/corpusCensus.js.`);
      }
    }
    expect(hits).toEqual([]);
  });

  test('every exception still points at a literal that exists', () => {
    for (const [f, list] of Object.entries(EXCEPTIONS)) {
      const src = sources.find(([n]) => n === f);
      expect(src).toBeTruthy();
      for (const [lit] of list) expect(literalsIn(src[1]).some(([n]) => n === lit)).toBe(true);
    }
  });

  test('the census has provenance for every pinned value', () => {
    for (const [k, c] of Object.entries(CENSUS)) {
      expect(typeof c.value).toBe('number');
      expect(String(c.why || '').length).toBeGreaterThan(20);
      expect(String(c.setOn || '')).toMatch(/^\d{1,2}\/\d{1,2}\/20\d\d$/);
      expect(k.length).toBeGreaterThan(0);
    }
  });

  // Relationships the corpus must keep whatever its size — these need no pinned total.
  test('no playbook repeats a decision id, and blocks are a list when present', () => {
    const bad = [];
    for (const pb of ALL_PLAYBOOKS) {
      const seen = new Set();
      for (const d of (pb.decisions || [])) {
        if (seen.has(d.id)) bad.push(`${pb.type}: duplicate decision id ${d.id}`);
        seen.add(d.id);
        if (d.blocks !== undefined && !Array.isArray(d.blocks)) bad.push(`${pb.type}.${d.id}: blocks is not a list`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('the decisions added since the last census are all present, by playbook and id', () => {
    for (const [type, id] of CENSUS_ADDITIONS) {
      const pb = ALL_PLAYBOOKS.find((p) => p.type === type);
      expect(`${type}.${pb && (pb.decisions || []).find((d) => d.id === id) ? id : 'MISSING'}`).toBe(`${type}.${id}`);
    }
  });
});
