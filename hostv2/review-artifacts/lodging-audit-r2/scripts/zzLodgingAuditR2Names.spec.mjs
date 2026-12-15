import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
const NAMES = ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'];
const UNFURL = { ok: true, title: 'House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths', price: 2180, image: 'https://a0.muscache.com/im/pictures/mock-e2e-fixture.jpg', facts: { beds: 6, bedrooms: 4 }, sleeps: 10, rating: 4.86, ratingCount: 214 };
const vis = (page) => page.evaluate(() => [...document.querySelectorAll('input,textarea,button')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().left > 360).map((e) => e.tagName.toLowerCase() + ':' + (e.getAttribute('aria-label') || e.placeholder || e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50)));
test('the real names route, group', async ({ page }) => {
  test.setTimeout(240000);
  const out = { log: [] }; const w = () => fs.writeFileSync(`${ROOT}/data/r2-names-real.json`, JSON.stringify(out, null, 1));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/api/lodging/unfurl**', (r) => r.fulfill({ json: UNFURL }));
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  await page.goto('./?elegant=1&neu=1'); await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill('Girls trip to Nashville March 6-9 for 8'); await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  await page.goto('./?elegant=1&neu=1'); await settled(page); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {}); await page.waitForTimeout(500);
  await openSectionByName(page, 'Who’s going'); await settled(page);
  out.log.push({ at: 'start', v: await vis(page) });
  await page.getByRole('button', { name: /Yes, I.ll list names/i }).first().click(); await page.waitForTimeout(900);
  for (let i = 0; i < 9; i++) {
    const v = await vis(page); out.log.push({ at: 'after-click-' + i, v: v.slice(-8), inputs: await page.evaluate(() => [...document.querySelectorAll('input,textarea')].filter((e) => e.getBoundingClientRect().width).map((e) => (e.getAttribute('aria-label') || e.placeholder || e.type))) }); w();
    await page.screenshot({ path: `${ROOT}/r2names-0${i}.png` });
    const inp = page.locator('input:not([type=hidden]), textarea').filter({ visible: true }).filter({ hasNot: page.locator('[aria-label*=Search i]') });
    const cand = page.locator('input[placeholder*="name" i], input[aria-label*="name" i], input[placeholder*="Add" i]').filter({ visible: true }).first();
    if (await cand.count()) { out.inputFound = await cand.evaluate((e) => e.getAttribute('placeholder') || e.getAttribute('aria-label')); break; }
    const labels = await page.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width); const i = bs.findIndex((e) => /Close what.s counted/.test(e.innerText)); return bs.slice(i + 1).map((e) => e.innerText.replace(/\s+/g, ' ').trim()); });
    out.log.push({ questionChoices: labels });
    if (!labels.length) { out.stuck = 'no choices at step ' + i; break; }
    if (labels.includes('＋')) { out.inputFound = 'Add a guest'; break; }
    const pick = labels.find((l) => /^(Not this time|Adults only|No\b)/.test(l)) || labels[labels.length - 1];
    out.log.push({ clicked: pick }); await page.getByRole('button', { name: pick, exact: true }).filter({ visible: true }).last().click(); await page.waitForTimeout(900);
  }
  w();
  if (out.inputFound) {
    const typed = [];
    for (const nm of NAMES) {
      const cand = page.locator('[aria-label="Add a guest"]').filter({ visible: true }).first();
      if (!(await cand.count())) {
        out.afterFirstAdd = out.afterFirstAdd || await page.evaluate(() => [...document.querySelectorAll('button,input,textarea')].filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().left > 350 && e.getBoundingClientRect().left < 740).map((e) => e.tagName.toLowerCase() + ':' + (e.getAttribute('aria-label') || e.placeholder || e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50)));
        await page.screenshot({ path: `${ROOT}/r2names-after-first.png` });
        const re = page.locator('button', { hasText: /Add names|Add another|Add a guest|＋/ }).filter({ visible: true }).first();
        if (await re.count()) { await re.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(600); }
      }
      if (!(await cand.count())) { out.typeStop = 'input gone before ' + nm; break; }
      await cand.fill(nm); await page.getByRole('button', { name: 'Add', exact: true }).filter({ visible: true }).first().click({ timeout: 4000 }); await page.waitForTimeout(500); typed.push(nm);
    }
    out.typed = typed; await page.screenshot({ path: `${ROOT}/r2names-typed.png` });
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).at(-1)); out.saved = (ev.guests || []).map((g) => g.name); out.guestMode = ev.guestMode; out.guestEstimate = ev.guestEstimate;
  }
  w();
  // now the lodging door: after a lodging pick so the room plan can draw
  await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1500);
  const ut = page.getByRole('button', { name: /Use this town/i }); if (await ut.count()) { await ut.first().click(); await page.waitForTimeout(1200); }
  await page.locator('textarea').first().fill('https://www.airbnb.com/rooms/20421338'); await page.getByRole('button', { name: /Read what I pasted/i }).click(); await page.waitForTimeout(1600);
  const add = page.getByRole('button', { name: /Add .*shortlist/i }).first(); if (await add.count()) { await add.click(); await page.waitForTimeout(1000); }
  await page.getByRole('button', { name: /^Pick /i }).first().click(); await page.waitForTimeout(1000);
  await page.getByLabel('Booking code').fill('CONF-12345'); await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1500);
  const rp = page.locator('[data-room-plan]'); out.roomPlanOnScreen = await rp.count();
  if (out.roomPlanOnScreen) { await rp.first().scrollIntoViewIfNeeded(); out.roomPlanText = (await rp.first().innerText()).slice(0, 700); }
  await page.screenshot({ path: `${ROOT}/r2names-roomplan.png` });
  out.needRoomLine = await page.evaluate(() => (document.body.innerText.match(/[^\n]*(still need a room|haven.t booked|Everyone says)[^\n]*/gi) || []).slice(0, 4));
  const dl = page.getByRole('button', { name: 'Draw lots' }); if (await dl.count()) { await dl.click(); await page.waitForTimeout(600); out.afterDraw = await page.evaluate(() => (document.body.innerText.match(/[^\n]*(still need a room|haven.t booked|Everyone says)[^\n]*/gi) || []).slice(0, 4)); await page.screenshot({ path: `${ROOT}/r2names-drawn.png` }); }
  w();
});
