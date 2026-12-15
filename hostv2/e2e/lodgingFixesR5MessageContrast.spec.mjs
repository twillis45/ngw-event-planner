// Re-score 12/15/2026, N1: the deposit and pay-by messages were 11px grey on an amber chip (2.19:1 neu, 1.32:1 plain).
// Measured from computed colors in neu and plain, light and dark: at least 4.5:1 and at least 12px.
import { test, expect } from './fixtures.mjs';
import { groupBooked } from './lodgingFixesSeed.mjs';

const LOOKS = [['plain light', '', 'light'], ['plain dark', '', 'dark'], ['neu light', '&neu=1', 'light'], ['neu dark', '&neu=1', 'dark']];
for (const [name, q, theme] of LOOKS) {
  test(`R5 the deposit and pay-by messages read at 4.5:1 and 12px: ${name}`, async ({ page }) => {
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
    }, groupBooked());
    await page.goto('./?demo=lodging' + q);
    await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await page.locator('#lc-dep-each').fill('abc'); await page.locator('#lc-dep-each').blur();
    await page.locator('#lc-pay-by').fill('2020-01-01');
    await page.locator('#lc-dep-each').fill('900'); await page.locator('#lc-dep-each').blur();   // a warning, then the error one above is gone
    const measure = (sel) => page.locator(sel).evaluate((el) => {
      const parse = (c) => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
      const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      // composite the ancestors' backgrounds under the element's own
      const chain = []; for (let n = el; n; n = n.parentElement) chain.push(parse(getComputedStyle(n).backgroundColor));
      let bg = { r: 255, g: 255, b: 255 };
      for (const c of chain.reverse()) if (c.a > 0) bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) };
      const fg = parse(getComputedStyle(el).color);
      const a = lum(fg) + 0.05, b2 = lum(bg) + 0.05;
      return { ratio: Math.max(a, b2) / Math.min(a, b2), px: parseFloat(getComputedStyle(el).fontSize) };
    });
    const warn = await measure('[data-dep-warn]');
    await page.locator('#lc-dep-each').fill('-5'); await page.locator('#lc-dep-each').blur();
    const err = await measure('[data-dep-error]');
    const pay = await measure('[data-payby-error]');
    for (const [k, m] of [['warn', warn], ['error', err], ['payby', pay]]) {
      expect(m.ratio, `${name} ${k} contrast`).toBeGreaterThanOrEqual(4.5);
      expect(m.px, `${name} ${k} size`).toBeGreaterThanOrEqual(12);
    }
  });
}
