// P4-1 screenshots + measures (12/17/2026): the item sheet's price-check links at 390 and 1440, dark and light. Writes PNGs and measures.json
// under review-artifacts/p4-1-retailers/. Measures, not eyeballs: the theme actually applied (data-theme + body background), the 44px tap
// height of every link, and the contrast of the link text and the note against what is behind them (WCAG ratio).
import path from 'node:path';
import fs from 'node:fs';
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'p4-1-retailers');
const PLAN = { id: 'links-shots', name: 'Our New Year', type: "New Year's Eve Party", createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 25, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 1000,
  venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA', venueZip: '22314' };
const measures = {};
for (const theme of ['dark', 'light']) for (const [name, w, h] of [['390', 390, 844], ['1440', 1440, 900]]) for (const [key, re] of [['wine', /^Open Sparkling wine for the toast/], ['cider', /^Open Sparkling cider/]]) {
  test(`${key} ${theme} ${name}`, async ({ page }) => {
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(([e, th]) => {
      localStorage.setItem('ngw-theme', th);
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [PLAN, theme]);
    await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme);
    await settled(page);
    await openSectionByName(page, /The spread|Food/, { settle: 700 });
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();
    for (const g of ['Food', 'Drinks', 'Dessert', 'Supplies']) {
      const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
      if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
    }
    await sheet.getByRole('button', { name: re }).first().click();
    const item = page.locator('[data-shop-item-sheet]');
    await item.locator('[data-store-found]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
      const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.95)) return c; } return [255, 255, 255]; };
      const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
      const one = (el) => { const r = el.getBoundingClientRect(); const fg = rgb(getComputedStyle(el).color); return { text: el.textContent.trim().slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), contrast: cr(fg, bgOf(el)) }; };
      const f = document.querySelector('[data-shop-item-sheet] [data-store-found]');
      return {
        theme: document.documentElement.getAttribute('data-theme'), bodyBg: getComputedStyle(document.body).backgroundColor,
        links: [...f.querySelectorAll('[data-store-search] a, [data-near-me]')].map(one),
        note: one(f.querySelector('[data-store-near-note]')),
      };
    });
    expect(m.theme, 'the theme under test is the one on the page').toBe(theme);
    for (const l of m.links) expect(l.h, 'tap height of ' + l.text).toBeGreaterThanOrEqual(44);
    measures[`${key}-${theme}-${name}`] = m;
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'measures.json'), JSON.stringify(measures, null, 1) + '\n');
    await item.screenshot({ path: path.join(OUT, `${key}-${theme}-${name}.png`) });
  });
}
