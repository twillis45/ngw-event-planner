import fs from 'node:fs';
import { test as base } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
const test = base; const OUT = process.env.LLS_OUT + '/';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-ll', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [{ airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 }] } };
const V = { v1_lip1: '--neu-c-accent-lip:rgba(77,163,255,1) !important;', v2_lip1_amberC09: '--neu-c-accent-lip:rgba(77,163,255,1) !important;--neu-status-needs:#C3955E !important;--neu-c-led-warn:#C3955E !important;', v3_lip1_amberL78: '--neu-c-accent-lip:rgba(77,163,255,1) !important;--neu-status-needs:#DDAE77 !important;--neu-c-led-warn:#DDAE77 !important;', v4_amberL78only: '--neu-status-needs:#DDAE77 !important;--neu-c-led-warn:#DDAE77 !important;' };
for (const [tag, vp] of [['1440', { width: 1440, height: 900 }], ['390', { width: 390, height: 844 }]]) test(`exp ${tag}`, async ({ browser }, ti) => {
  test.setTimeout(300000);
  for (const [name, css] of Object.entries(V)) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, baseURL: ti.project.use.baseURL }); const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
    await page.goto('./?neu=1&noanalytics=1&theme=light'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.evaluate((c) => { const sh = new CSSStyleSheet(); sh.replaceSync(':root{' + c + '}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; }, css); await page.mouse.move(0, 0);
    await page.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('*,*::before,*::after{animation:none !important;transition:none !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
    await page.locator(tag === '1440' ? '[data-shell-place="next"]' : '[data-shell-tab="next"]').first().click(); await page.waitForTimeout(800); await page.mouse.move(0, 0);
    fs.mkdirSync(OUT + 'exp_' + name + '/shots', { recursive: true });
    fs.writeFileSync(OUT + `exp_${name}/shots/${tag}_light_A_next.png`, await page.screenshot({ scale: 'css' })); await ctx.close();
  }
});
