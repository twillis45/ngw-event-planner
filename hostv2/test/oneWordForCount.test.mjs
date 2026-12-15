// ─── "1 DAYS" (independent score 12/15/2026: the Calendar month header read "Today · Tue, Dec 15 · 1 days") ───────────────────
// One helper, src/plural.js, says "N thing" with the right form; the Calendar header uses it. Cases 0, 1 and 2, and a scan that the
// Calendar sheet does not build a count by gluing ' days' on a number.
// Red-proof: put `+ ' days'` back in CalendarSheet.jsx and the scan fails; make countOf always add "s" and the 1 case fails.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { countOf } from '../src/plural.js';

describe('countOf: a count and its noun', () => {
  it('0 days, 1 day, 2 days', () => {
    expect(countOf(0, 'day')).toBe('0 days');
    expect(countOf(1, 'day')).toBe('1 day');
    expect(countOf(2, 'day')).toBe('2 days');
  });
  it('an irregular plural is passed in', () => {
    expect(countOf(1, 'guest')).toBe('1 guest');
    expect(countOf(2, 'person', 'people')).toBe('2 people');
  });
});

describe('the Calendar header', () => {
  it('builds "N days" with countOf, not by gluing a literal', () => {
    const src = fs.readFileSync(new URL('../src/CalendarSheet.jsx', import.meta.url), 'utf8');
    expect(src.includes("+ ' days'"), "CalendarSheet.jsx glues ' days' onto a number").toBe(false);
    expect(src).toMatch(/countOf\(/);
  });
});
