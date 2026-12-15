// RESCORE-MISC (independent scorer, 12/15/2026). Not a product spec: it DRIVES the owner's 12/14 lodging rulings in a real
// browser and SAVES what it saw (screenshots + rescore-rulings.json). Made-up plans only; clipboard is stubbed; nothing is sent.
//   RM_OUT=<abs dir> ./scripts/pwslot.sh npx playwright test e2e/rescoreMiscRulings.spec.mjs --project=desktop --retries=0
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { groupBooked, coupleBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const OUT = process.env.RM_OUT || '/tmp/rescore-misc';
fs.mkdirSync(OUT, { recursive: true });
const rec = {};
const save = () => fs.writeFileSync(`${OUT}/rescore-rulings.json`, JSON.stringify(rec, null, 1));
const stubClipboard = (page) => page.addInitScript(() => {
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__copied.push(String(t)); return Promise.resolve(); } }, configurable: true });
});

test('ruling 1: "Is anyone traveling in?" row on create, driven in the browser', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill('Bachelor weekend March 6-9 for 8');
  const row = page.locator('[data-heard-row="travel"]'); await row.waitFor({ timeout: 15000 });
  rec.createRowText0 = (await row.innerText()).replace(/\s+/g, ' ');
  await page.screenshot({ path: `${OUT}/ruling-create-0-ask.png` });
  const box = await row.boundingBox(); rec.createRowBox = box;
  await row.click(); rec.createRowText1 = (await row.innerText()).replace(/\s+/g, ' ');
  await page.screenshot({ path: `${OUT}/ruling-create-1-yes.png` });
  await row.click(); rec.createRowText2 = (await row.innerText()).replace(/\s+/g, ' ');
  await page.screenshot({ path: `${OUT}/ruling-create-2-no.png` });
  // a typed town answers it (no ask)
  await page.getByPlaceholder(/crab feast/i).first().fill('Bachelor weekend in Nashville March 6-9 for 8');
  await page.waitForTimeout(600);
  rec.createRowTextTown = (await page.locator('[data-heard-row="travel"]').innerText()).replace(/\s+/g, ' ');
  save();
  expect(rec.createRowText0).toContain('Is anyone traveling in?');
});

test('ruling 2: the occasion note is copyable; the copy button copies exactly the shown text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await stubClipboard(page);
  await bootCockpit(page, { ...coupleBooked(), lodging: { ...coupleBooked().lodging, occasion: 'our anniversary' } });
  await page.waitForTimeout(500);
  const shown = (await page.locator('[data-occasion-text]').innerText()).trim();
  const btn = page.getByRole('button', { name: /^Copy the wording$/ });
  rec.occasionBtnBox = await btn.boundingBox();
  await page.screenshot({ path: `${OUT}/ruling-occasion-before-copy.png` });
  await btn.click(); await page.waitForTimeout(300);
  rec.occasionShown = shown; rec.occasionCopied = await page.evaluate(() => window.__copied);
  rec.occasionCaveat = (await page.locator('[data-occasion-caveat]').innerText()).trim();
  rec.occasionSendButtons = await page.getByRole('button', { name: /\bsend\b/i }).count();
  await page.screenshot({ path: `${OUT}/ruling-occasion-after-copy.png` });
  save();
  expect(rec.occasionCopied).toEqual([shown]);
});

test('ruling 3 and 4: typed share and deposit only, nothing collected; no lodging lookup (network audit)', async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const outside = [];
  page.on('request', (r) => { const u = r.url(); if (!/^(http:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(u)) outside.push(r.method() + ' ' + u.slice(0, 120)); });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await bootCockpit(page, groupBooked());
  await page.waitForTimeout(800);
  const t = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return { buttons: [...document.querySelectorAll('button,a[href]')].filter(vis).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 50)),
      inputs: [...document.querySelectorAll('input,select,textarea')].filter(vis).map((e) => ({ id: e.id, type: e.type, label: (e.labels && e.labels[0] && e.labels[0].textContent.trim().slice(0, 40)) || e.getAttribute('aria-label') || e.placeholder })),
      text: document.body.innerText.replace(/\s+/g, ' ') };
  });
  rec.stay = { buttons: t.buttons, inputs: t.inputs, collectLine: (/You collect these yourself[^.]*\.[^.]*\./.exec(t.text) || [])[0],
    paymentWords: (t.text.match(/\b(pay now|checkout|charge|stripe|venmo|zelle|paypal|card number|collect payment|send payment)\b/gi) || []) };
  await page.screenshot({ path: `${OUT}/ruling-stay-booked-1440.png`, fullPage: true });
  rec.outsideRequestsOnLoad = [...outside];
  save();
  expect(rec.stay.collectLine || '').toContain('You collect these yourself');
});
