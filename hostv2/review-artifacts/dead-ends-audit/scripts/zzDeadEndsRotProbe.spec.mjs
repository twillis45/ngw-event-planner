// ROUND 2, PHASE 3: root-cause the second layer that appears on Your checklist / Calls to make / What could go wrong when the iPad turns, and prove whether the host can get out.
import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { VP, newCtx, seed, snap, inject } from './zzDeadEndsKit.mjs';
import { eventFor } from './zzDeadEndsEvents.mjs';
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const LAY = () => [...document.querySelectorAll('[role=dialog]')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => ({ label: (e.getAttribute('aria-label') || (document.getElementById(e.getAttribute('aria-labelledby') || '') || {}).textContent || e.className || '').toString().slice(0, 40), modal: e.getAttribute('aria-modal'), inert: !!e.closest('[inert]'), top: Math.round(e.getBoundingClientRect().top), h: Math.round(e.getBoundingClientRect().height), left: Math.round(e.getBoundingClientRect().left), w: Math.round(e.getBoundingClientRect().width) })).concat([...document.querySelectorAll('[data-parts-beside]')].map(() => ({ label: '[data-parts-beside present]' })));
for (const [look, key, name] of [['neu', 'tasks', 'Your checklist'], ['neu', 'decisions', 'Calls to make'], ['neu', 'risks', 'What could go wrong'], ['default', 'tasks', 'Your checklist'], ['default', 'decisions', 'Calls to make']]) for (const [vpk, tv] of [['t820', { width: 1180, height: 820 }], ['p390', { width: 844, height: 390 }]]) test(`rotation ${name} ${look} ${vpk}`, async ({ browser }) => {
  test.setTimeout(150_000);
  const { ctx, page } = await newCtx(browser, VP[vpk], { base }); await seed(page, eventFor('couples-trip', 'mid'), { theme: 'dark', clock: '2027-04-20T10:00:00' });
  await page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark'); await page.waitForTimeout(2000); await inject(page);
  const o = { look, key, vpk, steps: [] }; const mark = async (n) => { o.steps.push({ n, layers: await page.evaluate(LAY), vw: await page.evaluate(() => innerWidth), focus: await page.evaluate(() => (document.activeElement ? document.activeElement.tagName + ' ' + (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').slice(0, 30) : '')) }); };
  const hb = page.getByRole('button', { name: /show places|^menu$/i }).first(); if (!(await page.locator('[data-shell-tab]:visible,[data-shell-place]:visible').count()) && (await hb.count())) { await hb.tap().catch(() => {}); await page.waitForTimeout(500); }
  await page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first().tap().catch(() => {}); await page.waitForTimeout(600);
  const more = page.locator('[data-yp-more][aria-expanded="false"]').first(); if (await more.count()) await more.tap().catch(() => {});
  await page.locator(`[data-yp-section="${key}"]:visible`).first().tap({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(1200); await mark('opened (portrait)');
  await page.setViewportSize(tv); await page.waitForTimeout(1500); await mark('turned to landscape'); await page.screenshot({ path: ROOT + `shots/rotate/rp-${key}-${look}-${vpk}-land.png` });
  await page.setViewportSize({ width: VP[vpk].w, height: VP[vpk].h }); await page.waitForTimeout(1500); await mark('turned back to portrait'); await page.screenshot({ path: ROOT + `shots/rotate/rp-${key}-${look}-${vpk}-back.png` });
  await page.keyboard.press('Escape'); await page.waitForTimeout(500); await mark('after Escape');
  const back = page.locator('button:visible', { hasText: /^\s*(‹|<)?\s*(Your plan|Back|All sections)\s*$/ }); o.backButtons = await back.count();
  const boxes = []; for (let i = 0; i < Math.min(o.backButtons, 4); i++) { const b = await back.nth(i).boundingBox().catch(() => null); const hit = b ? await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('button') ? (e.closest('button').textContent || '').trim().slice(0, 20) : e.tagName) : null; }, [b.x + b.width / 2, b.y + b.height / 2]) : null; boxes.push({ i, b, hit }); } o.backBoxes = boxes;
  const real = boxes.find((x) => x.hit && /your plan|back|all sections/i.test(x.hit));
  if (real) { await back.nth(real.i).tap().catch(() => {}); await page.waitForTimeout(800); await mark('after tapping the Back that is really on top'); }
  writeFileSync(ROOT + `data/rotprobe-${key}-${look}-${vpk}.json`, JSON.stringify(o, null, 1)); await ctx.close();
});
