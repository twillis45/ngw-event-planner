import { test, expect, settled } from './fixtures.mjs';
import fs from 'node:fs';
const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
const mk = async (page) => { await page.clock.setFixedTime(new Date('2026-12-14T12:00:00')); await page.goto('./?elegant=1&neu=1'); await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill('Girls trip to Nashville March 6-9 for 8'); await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 }); await page.goto('./?elegant=1&neu=1'); await settled(page); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {}); await page.waitForTimeout(600); };
const out = {}; const w = () => fs.writeFileSync(`${ROOT}/data/r2-timeouts.json`, JSON.stringify(out, null, 1));
test.describe('phone hero', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  test('hero row vs the dock at 390x844', async ({ page }) => {
    test.setTimeout(120000);
    await mk(page); await page.goto('./?elegant=1&neu=1'); await settled(page);
    const row = page.getByText(/where everyone stays/i).filter({ visible: true }).first();
    out.phone = {};
    const geo = () => row.evaluate((el) => { const r = el.getBoundingClientRect(); const dock = document.querySelector('[data-shell-tabs]'); const dr = dock ? dock.getBoundingClientRect() : null;
      const sc = [...document.querySelectorAll('body *')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2).map((e) => e.tagName + '.' + String(e.className).slice(0, 24) + ' sh=' + e.scrollHeight + ' ch=' + e.clientHeight + ' top=' + Math.round(e.scrollTop));
      return { rowTop: Math.round(r.top), rowBottom: Math.round(r.bottom), dockTop: dr ? Math.round(dr.top) : null, dockH: dr ? Math.round(dr.height) : null, underDock: dr ? r.bottom > dr.top : null, scrollers: sc }; });
    out.phone.before = await geo();
    // a real finger on it
    const b = await row.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1200);
    out.phone.afterTap = await page.evaluate(() => location.search + ' | ' + document.body.innerText.slice(0, 120).replace(/\n+/g, ' | ')); await page.screenshot({ path: `${ROOT}/r2time-phone-after-tap.png` });
    // can a person scroll it clear of the dock
    await page.goto('./?elegant=1&neu=1'); await settled(page);
    await page.evaluate(() => { const s = [...document.querySelectorAll('body *')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2); if (s) s.scrollTop = 99999; });
    await page.waitForTimeout(500); out.phone.afterScrollToEnd = await geo().catch(() => null); await page.screenshot({ path: `${ROOT}/r2time-phone-scrolled.png` });
    w();
  });
});
test.describe('share row desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('share with family reached by the Your plan list', async ({ page }) => {
    test.setTimeout(120000); out.share = {};
    await mk(page);
    out.share.railRows = await page.evaluate(() => [...document.querySelectorAll('.srail-row')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const rr = page.locator('.srail-row', { hasText: 'Share with family' }).first();
    out.share.railRowVisible = await rr.isVisible(); out.share.railGroupDisplay = await rr.evaluate((el) => getComputedStyle(el.closest('.srail-g')).display);
    await page.getByText('Your plan', { exact: true }).filter({ visible: true }).first().click(); await page.waitForTimeout(800);
    const more = page.getByText(/^More$/).filter({ visible: true }).first(); out.share.moreRow = await more.count();
    if (out.share.moreRow) { await more.click({ timeout: 4000 }).catch((e) => { out.share.moreErr = String(e.message).split('\n')[0]; }); await page.waitForTimeout(900); await page.screenshot({ path: `${ROOT}/r2time-more.png` }); out.share.moreText = (await page.evaluate(() => (document.querySelector('.sheet') || document.body).innerText)).slice(0, 700); }
    const sh = page.getByText('Share with family').filter({ visible: true }).first(); out.share.afterMoreRow = await sh.count();
    if (out.share.afterMoreRow) { await sh.click({ timeout: 5000 }).catch((e) => { out.share.shErr = String(e.message).split('\n')[0]; }); await page.waitForTimeout(1200); out.share.text = (await page.evaluate(() => (document.querySelector('.sheet') || document.body).innerText)).slice(0, 1200); await page.screenshot({ path: `${ROOT}/r2time-share-family.png` }); }
    w();
  });
});
