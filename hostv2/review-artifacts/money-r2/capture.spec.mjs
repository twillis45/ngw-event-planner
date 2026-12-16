// Captures for the money-r2 composites (run by hand: copy to e2e/zzCaptureMoneyR2.spec.mjs, BEFORE_URL=http://127.0.0.1:5999/ngw-event-planner/hostv2/ serves the build without the fix).
// Writes review-artifacts/money-r2/shots/<before|after>-<name>.png. Made-up plans only. Then `python3 composite.py` joins BOARD | BEFORE | AFTER.
import fs from 'node:fs';
import { test, expect, settled, quietDateIn, dateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const OUT = new URL('../review-artifacts/money-r2/shots/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const base = { id: 'e2e-mr2', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const PLAN = { ...base, totalBudget: 2000, vendors: V };
const SIZES = [['1440x900', 1440, 900], ['1180x820', 1180, 820], ['820x1180', 820, 1180], ['390x844', 390, 844]];
const WHICH = process.env.BEFORE_URL ? 'before' : 'after';
const go = (page, q) => page.goto((process.env.BEFORE_URL || '') + q);

for (const [name, w, h] of SIZES) test(`money ${WHICH} ${name}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  if (process.env.BEFORE_URL) { const orig = page.goto.bind(page); page.goto = (u, o) => orig(process.env.BEFORE_URL + u, o); }
  await bootNeu(page, PLAN, { section: 'Your money', query: '&neu=1&theme=dark' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + WHICH + '-money-' + name + '.png' });
});
for (const [name, w, h] of SIZES.slice(0, 2)) test(`plan ${WHICH} ${name}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  const e = { ...base, id: 'e2e-mr2p', date: dateIn(40), totalBudget: 2000, vendors: V, guestMode: 'list', guests: [] };
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, e);
  await go(page, '?elegant=1&neu=1&theme=dark'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 }); await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.locator('[data-shell-place="plan"]').click();
  const key = page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="budget"]'); await expect(key).toBeVisible({ timeout: 10_000 });
  if (await key.getAttribute('data-yp-open') === null) await key.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + WHICH + '-plan-' + name + '.png' });
});
