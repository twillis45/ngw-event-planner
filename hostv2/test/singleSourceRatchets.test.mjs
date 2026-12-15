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
