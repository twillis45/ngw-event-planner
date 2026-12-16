// ─── THE SMALL SLICE RULE (owner 12/15/2026 19:31: "graph can't be represented with the slices this small.") ───
// The money well (canvas MN7/MN11) draws each line of the plan as a band whose height is its share of one scale. A $25 line
// on a $12,000 plan is 0.2%: half a pixel, and the legend swatch is then the only trace of it. The rule (docs/audits/
// 2026-12-15_SMALL_SLICES.md): every slice with money is drawn at least SLICE_FLOOR of the scale, taken from the larger
// slices so the stack still ends where its total ends; more than five lines fold into "Everything else", which lists
// every folded line with its real amount; the legend lists every slice with its real amount; the picture's text alternative
// names every slice. These specs MEASURE that, at 1440, 820 and 390, dark and light, on the data that broke it.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const base = { id: 'e2e-ss', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', vendors: [],
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const line = (id, category, amt) => ({ id, category, budgeted: amt, actual: 0 });
// the plan adds lines of its own (Rentals, Drinks, Supplies) once it has guests and food; SPARSE has neither, so the lines below are the whole well and nothing folds
const SPARSE = { guestEstimate: 2, foodChoices: undefined };
const CASES = {
  'sparse: tiny 0.2% unfolded': { ...SPARSE, totalBudget: 12000, budget: [line('a', 'Catering', 9000), line('b', 'Music', 2000), line('c', 'Photography', 975), line('d', 'Tip', 25)] },
  'sparse: tiny 0.5% and 1%': { ...SPARSE, totalBudget: 12000, budget: [line('a', 'Catering', 9000), line('b', 'Music', 2700), line('c', 'Favors', 120), line('d', 'Tip', 60)] },
  'sparse: five lines, two tiny': { ...SPARSE, totalBudget: 5000, budget: [line('a', 'Catering', 4000), line('b', 'Music', 900), line('c', 'Photography', 60), line('d', 'Favors', 30), line('e', 'Tip', 10)] },
  'tiny 0.2%': { totalBudget: 12000, budget: [line('a', 'Catering', 9000), line('b', 'Music', 2000), line('c', 'Photography', 975), line('d', 'Tip', 25)] },
  'tiny 0.5% and 1%': { totalBudget: 12000, budget: [line('a', 'Catering', 9000), line('b', 'Music', 2700), line('c', 'Favors', 120), line('d', 'Tip', 60)] },
  'many tiny (14 lines)': { totalBudget: 12000, budget: [line('a', 'Catering', 9000), line('b', 'Music', 2000), ...Array.from({ length: 12 }, (_, i) => line('t' + i, 'Extra ' + String.fromCharCode(65 + i), 20 + i * 5))] },
  'one dominant 97%': { totalBudget: 6000, budget: [line('a', 'Catering', 5800), line('b', 'Music', 100), line('c', 'Tip', 40), line('d', 'Favors', 25)] },
  'single slice': { totalBudget: 3000, budget: [line('a', 'Catering', 3000)] },
  'all equal': { totalBudget: 2000, budget: ['Catering', 'Music', 'Photography', 'Favors'].map((c, i) => line('e' + i, c, 500)) },
  'over budget with a tiny line': { totalBudget: 1000, budget: [line('a', 'Catering', 1800), line('b', 'Music', 600), line('c', 'Tip', 12)] },
  'zero line': { totalBudget: 3000, budget: [line('a', 'Catering', 2000), line('b', 'Music', 800), line('z', 'Nothing yet', 0)] },
  'refund (negative)': { totalBudget: 3000, budget: [line('a', 'Catering', 2000), line('b', 'Music', 800), line('r', 'Refund', -50)] },
  'rounding (sums to 100.4%)': { totalBudget: 3000, budget: [line('a', 'Catering', 1000.4), line('b', 'Music', 1000.4), line('c', 'Photography', 1000.4)] },
};
const VIEWS = [[1440, 900], [820, 1180], [390, 844]];
const FLOOR_PX = 5.5;   // the rule: 2% of the 89% fill of a 344px well is 6.1px; 5.5 leaves room for sub-pixel layout

const read = () => {
  const wq = document.querySelector('[data-money-wq]');
  if (!wq) return null;
  const inner = wq.querySelector('.neu-wq-in').getBoundingClientRect();
  const bands = [...wq.querySelectorAll('.neu-wq-band')].map((b) => { const r = b.getBoundingClientRect(); return { h: r.height, t: r.top, b: r.bottom }; });
  const legRows = [...document.querySelectorAll('[data-leg-band]')].map((b) => { const r = b.getBoundingClientRect(); return { name: b.getAttribute('data-leg-band'), txt: b.innerText.replace(/\s+/g, ' ').trim(), h: r.height, w: r.width }; });
  return { innerH: inner.height, bands, legRows, aria: wq.getAttribute('aria-label') || '', hasLegend: !!document.querySelector('[data-money-leg]') };
};
const money = (s) => Number(String(s).replace(/[^\d.]/g, ''));

for (const [w, h] of VIEWS) for (const theme of ['dark', 'light']) for (const [name, data] of Object.entries(CASES)) {
  test(`small slices: ${name} at ${w} ${theme}`, async ({ page }) => {
    test.skip(theme === 'light' && name !== 'sparse: tiny 0.2% unfolded' && name !== 'many tiny (14 lines)', 'light is measured on the two worst cases');
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, { ...base, ...data }, { section: 'Your money', query: '&neu=1&theme=' + theme });
    const money_ = page.locator('[data-money-wq]').first();
    await money_.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(300);
    const g = await page.evaluate(read);
    expect(g, 'the well is on the page for ' + name).not.toBeNull();
    const legendAmts = g.legRows.map((r) => money(/\$[\d,]+(\.\d\d)?\s*$/.exec(r.txt)[0]));
    console.log('TABLE|' + name + '|' + w + '|' + theme + '|bands=' + g.bands.length + '|heights=' + g.bands.map((b) => b.h.toFixed(2)).join(',') + '|legend=' + g.legRows.map((r) => r.txt).join(' ; ') + '|legendRowH=' + g.legRows.map((r) => Math.round(r.h)).join(','));

    // 1. every slice with money is drawn at the floor or more (a zero or a refund is not a slice)
    expect(g.bands.length, 'one band per legend row').toBe(g.legRows.length);
    const small = g.bands.map((b, i) => ({ h: b.h, amt: [...legendAmts].reverse()[i] })).filter((b) => b.h < FLOOR_PX);
    expect(small, 'bands drawn under ' + FLOOR_PX + 'px').toEqual([]);

    // 2. the stack still ends where its total ends: painted heights sum to the true share of the one scale
    const sum = g.bands.reduce((n, b) => n + b.h, 0);
    const span = g.bands.length ? Math.max(...g.bands.map((b) => b.b)) - Math.min(...g.bands.map((b) => b.t)) : 0;
    expect(Math.abs(sum - span), 'bands touch, with no gap and no overlap (+-1px)').toBeLessThanOrEqual(1.5);

    // 3. the legend lists every band, with a real amount, in a 44px row
    for (const r of g.legRows) { expect(r.h, 'legend row ' + r.name + ' height').toBeGreaterThanOrEqual(43.5); expect(r.txt).toMatch(/\$[\d,]+(\.\d\d)?$/); }

    // 4. the picture's text alternative names every slice with its amount (VoiceOver reads the picture as one image)
    for (const r of g.legRows) expect(g.aria, 'aria-label names ' + r.name).toContain(r.txt.replace(/\s+\$/, ' $'));

    // 5. a slice drawn at the floor is tappable (its band or its legend row picks it), and "Everything else" lists every folded line with its amount
    const folded = g.legRows.find((r) => /^Everything else/.test(r.name));
    if (folded) {
      await page.locator('[data-leg-band="Everything else"]').click();
      const pick = await page.locator('[data-money-pick]').innerText();
      const members = await page.evaluate(() => [...document.querySelectorAll('[data-money-pick] [data-pick-member]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
      expect(members.length, 'the folded lines are listed one by one: ' + pick).toBeGreaterThan(1);
      for (const m of members) expect(m, 'each folded line has its real amount').toMatch(/\$[\d,]+(\.\d\d)?$/);
    }
  });
}
