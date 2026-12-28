// A PRICED FIXTURE STAYS OFF THE PREMIUM (12/2/2026: main went red with no code
// change). eachPartHasItsPage's money plan was dated dateIn(20): on 12/2 that is
// 12/22, Christmas week, so lib/estimatorFactors adds its +25% premium, the
// tiers move to $300/$700/$1,100, the plan's own $700 lands on Mid-range and
// "Covers your plan" is not drawn. The product is right; the fixture drifted.
// The same trap hit theBudgetQuestionWearsT2 on 12/1 (#388). Specs that assert
// prices now date their plan with e2e/fixtures quietDateIn, which asks the
// product's own getDatePremium, so it cannot drift from the rules.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { quietDateIn } from '../e2e/fixtures.mjs';
import { getDatePremium } from '@app/lib/estimatorFactors';

const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

describe('a priced fixture stays off the premium', () => {
  it('dateIn(20) on 12/1/2026 is 12/21, no premium: why it passed the day before', () => {
    const d = new Date(2026, 11, 1, 12); d.setDate(d.getDate() + 20);
    expect(ymd(d)).toBe('2026-12-21');
    expect(getDatePremium(ymd(d)).multiplier).toBe(1);
  });
  it('dateIn(20) on 12/2/2026 is Christmas week: the bomb', () => {
    const d = new Date(2026, 11, 2, 12); d.setDate(d.getDate() + 20);
    expect(ymd(d)).toBe('2026-12-22');
    expect(getDatePremium(ymd(d)).multiplier).toBeGreaterThan(1);
  });
  it('quietDateIn(days) is never before `days` out and never carries a premium, every day of 2026–2030', () => {
    // fixtures.mjs cannot import the product (CI's Node reads src/lib as
    // CommonJS), so its rule is checked here against getDatePremium itself.
    for (let i = 0; i < 366 * 5; i++) {
      const now = new Date(2026, 0, 1, 12); now.setDate(now.getDate() + i);
      for (const days of [4, 10, 20, 21, 30]) {
        const got = quietDateIn(days, now);
        const min = new Date(now); min.setDate(min.getDate() + days);
        expect(got >= ymd(min), `${ymd(now)} + ${days}`).toBe(true);
        expect(getDatePremium(got).multiplier, `${ymd(now)} + ${days} → ${got}`).toBe(1);
      }
    }
  });
  // THE CLASS (12/28/2026: theUprightIpadIsQuiet dated its plan dateIn(4), which became 1/1: the New Year's premium lifts All-out to the figure the
  // plan needs, so the added "Covers your plan" row and its line are rightly not drawn). A spec that asserts that row dates its plan off the premium.
  it('a spec that asserts the "Covers your plan" row and counts days from today also uses quietDateIn', () => {
    const dir = new URL('../e2e/', import.meta.url);
    const code = (f) => readFileSync(new URL(f, dir), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const rows = readdirSync(dir).filter((f) => f.endsWith('.spec.mjs')).filter((f) => /data-budget-covers|Covers your plan(?!’)/.test(code(f)));
    expect(rows.length, 'the search finds the specs that assert the row').toBeGreaterThan(2);
    expect(rows.filter((f) => /\bdateIn\(/.test(code(f)) && !/\bquietDateIn\(/.test(code(f)))).toEqual([]);
  });
});
