// Env-guarded capture for the venue-find side by side (VENUE_CAPTURE=<tag>). Writes review-artifacts/venue-find/<tag>-*.png.
// Run once against the build BEFORE the change (tag "before") and once AFTER ("after"); then VENUE_COMPOSITE=1 builds the labeled sheets.
// The geocoder and the read endpoint are mocked; nothing live is called.
import { test, settled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TAG = process.env.VENUE_CAPTURE || '';
const OUT = fileURLToPath(new URL('../review-artifacts/venue-find/', import.meta.url));
const ROWS = JSON.parse(readFileSync(new URL('../../src/lib/__tests__/fixtures/nominatimNizuc.json', import.meta.url), 'utf8'));
const FACTS = { name: 'Nizuc Resort & Spa', kind: '', street: '', city: '', region: '', postcode: '', country: '', addressText: '', phone: '1-855-696-4982', email: '', sourceHost: 'www.nizuc.com', found: ['name', 'phone'] };
const EVENT = { id: 'e2e-venue-cap', name: 'Anniversary dinner', type: 'Dinner Party', date: dateIn(40), time: '19:00', recordKind: 'host_event', venueKind: 'venue', guestMode: 'count', guestEstimate: 6, guestCountSource: 'host', budget: [], vendors: [], guests: [] };

test.describe('venue-find capture', () => {
  test.skip(!TAG, 'VENUE_CAPTURE not set');
  test('board VN6', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(new URL('../review-artifacts/venue-find/board-VN6.html', import.meta.url).href);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}board-VN6.png` });
  });
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    test(`capture ${TAG} ${w}`, async ({ page }) => {
      test.setTimeout(120000);
      mkdirSync(OUT, { recursive: true });
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript((e) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVENT);
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 404, json: {} }));
      await page.route('https://e2e-mock.invalid/api/venue/read', (r) => r.fulfill({ status: 200, json: FACTS }));
      await page.route('https://nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 200, json: /countrycodes=us/.test(r.request().url()) ? [] : ROWS }));
      await page.goto('?elegant=1'); await settled(page);
      await openSectionByName(page, 'Venue');
      await openPartMore(page, 'venue', 'Everything on one page');
      const box = page.locator('.sheet input[data-venue-field]:visible').first();
      await box.click(); await box.fill('');
      await page.keyboard.type('Nizuc', { delay: 5 });
      await page.keyboard.press('Enter');
      await page.locator('.sheet [data-venue-suggestion]').first().waitFor({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}${TAG}-suggest-${w}.png` });
      const open = page.locator('.sheet [data-venue-site-open]');
      if (await open.count()) {
        await open.click();
        await page.locator('.sheet [data-venue-site-input]').fill('https://www.nizuc.com/');
        await page.locator('.sheet [data-venue-site-read]').click();
        await page.locator('.sheet [data-venue-site-card]').waitFor({ timeout: 8000 });
        await page.waitForTimeout(300);
      }
      await page.screenshot({ path: `${OUT}${TAG}-site-${w}.png` });
    });
  }
});

test.describe('venue-find composite', () => {
  test.skip(!process.env.VENUE_COMPOSITE, 'VENUE_COMPOSITE not set');
  for (const [w, h, label] of [[390, 844, 'suggest'], [390, 844, 'site'], [1440, 900, 'suggest'], [1440, 900, 'site']]) {
    test(`composite ${label} ${w}`, async ({ page }) => {
      const img = (f) => existsSync(OUT + f) ? 'data:image/png;base64,' + readFileSync(OUT + f).toString('base64') : '';
      const board = w === 390 ? img('board-VN6.png') : '';
      const cell = (title, src, note) => `<figure style="margin:0;flex:${w === 390 ? '0 0 390px' : '1'}"><figcaption style="font:600 18px system-ui;color:#E8EAED;margin:0 0 8px">${title}</figcaption>${src ? `<img src="${src}" style="width:100%;display:block;border:1px solid #333">` : `<div style="border:1px solid #333;padding:20px;font:14px system-ui;color:#9AA0A8">${note}</div>`}</figure>`;
      const html = `<body style="margin:0;background:#0C0C0C;padding:24px"><div style="display:flex;gap:24px;align-items:flex-start">${w === 390 ? cell('BOARD VN6 (390 only)', board, '') : cell('BOARD', '', 'No board draws this at 1440 (VN6 is a 390 frame).')}${cell('BUILT before', img(`before-${label}-${w}.png`), 'missing')}${cell('BUILT after', img(`after-${label}-${w}.png`), 'missing')}</div><p style="font:13px system-ui;color:#9AA0A8">VN6 draws a name field, Find venues, Write my inquiry and I’ll sort this. It draws no website row and no outside-the-US suggestion; these use the canvas rules (raised = tappable, one lit key).</p></body>`;
      await page.setViewportSize({ width: w === 390 ? 1300 : 4400, height: 1000 });
      await page.setContent(html);
      await page.screenshot({ path: `${OUT}composite-${label}-${w}.png`, fullPage: true });
    });
  }
});
