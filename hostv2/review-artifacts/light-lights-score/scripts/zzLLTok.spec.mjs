import { test } from '@playwright/test';
import { settled } from './fixtures.mjs';
test('tok', async ({ page }) => {
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  for (const theme of ['light', 'dark']) { await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    const t = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); return Object.fromEntries(['--neu-c-warn-light','--neu-c-led-warn','--neu-c-led-warn-ring','--neu-c-warn-edge','--neu-status-needs','--neu-c-accent','--neu-c-accent-lip','--neu-c-accent-40','--neu-c-accent-80','--neu-c-warn'].map((k) => [k, cs.getPropertyValue(k).trim()])); });
    console.log('TOK ' + process.env.LLS_BUILD + ' ' + theme + ' ' + JSON.stringify(t)); } });
