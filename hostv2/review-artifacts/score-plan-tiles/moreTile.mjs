// Phone, AFTER: how big is the More tile, and where do its label and icon sit?
import { chromium } from '@playwright/test';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const page = await ctx.newPage();
await page.clock.setFixedTime(new Date('2026-12-15T10:00:00'));
const ev = { id: 'mt', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: '2026-12-19', startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [] };
await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, ev);
await page.goto(process.env.AFTER + '?elegant=1&neu=1&noanalytics=1&theme=dark'); await page.waitForTimeout(1800);
const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
await page.locator('[data-shell-place="plan"]').first().click().catch(async () => { await page.getByText('Your plan', { exact: true }).first().click(); }); await page.waitForTimeout(800);
const more = page.locator('[data-yp-more]').first(); await more.scrollIntoViewIfNeeded();
console.log(JSON.stringify(await more.evaluate((e) => { const r = e.getBoundingClientRect(); const l = e.querySelector('.neu-yp-key'); const lr = l && l.getBoundingClientRect(); return { w: r.width, h: r.height, label: l && l.textContent, labelY: lr && Math.round(lr.top - r.top), parentCols: getComputedStyle(e.parentElement).gridTemplateColumns, aspect: getComputedStyle(e).aspectRatio, gridCol: getComputedStyle(e).gridColumn }; })));
await page.screenshot({ path: 'moretile-after-dark-P.png' });
await b.close();
