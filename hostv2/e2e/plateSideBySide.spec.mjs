// BEFORE | AFTER composites of the right plate, same door, same seed, same viewport and theme (owner 12/15/2026, 1:19 PM: "do the same side by side for panel sections").
// Not a gate: it only runs with PLATE_SHOTS=1 and PLATE_BEFORE_URL (a static server on a build of origin/neu-preview before this change), and writes
// review-artifacts/plate-sections/sidebyside-<theme>-<size>-<door>.png (one composite per door; the plan seeds are e2e/plateSeeds.mjs).
//   PLATE_SHOTS=1 PLATE_BEFORE_URL=http://127.0.0.1:5871/ scripts/pwslot.sh npx playwright test e2e/plateSideBySide.spec.mjs --project=desktop
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { settled } from './fixtures.mjs';
import { BRUNCH, TRIP } from './plateSeeds.mjs';

const BEFORE = process.env.PLATE_BEFORE_URL;
const DOORS = { Brunch: ['space', 'messages', 'split', 'rain', 'family', 'cohosts', 'tasks', 'settings', 'pass', 'help'], 'Couples Trip': ['space', 'messages', 'split', 'family', 'cohosts', 'tasks', 'days', 'settings', 'pass', 'lodging', 'help'] };
const BOARD = '.board[data-shell-view="plan"]';
const OUT = path.resolve('review-artifacts/plate-sections');

const shoot = async (browser, base, ev, synced, vp, theme, doors) => {
  shoot.plates = {};
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, sync]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (sync) localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, synced]);
  await page.goto(base + '?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(BOARD + ' .yp-row').first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  const out = {}, plates = {};
  for (const d of doors) {
    const tile = page.locator(BOARD + ' .yp-row[data-yp-section="' + d + '"]');
    if (!(await tile.count())) continue;
    await tile.scrollIntoViewIfNeeded(); await tile.click(); await page.waitForTimeout(400);
    const box = await page.locator(BOARD + ' [data-dp-plate]').first().boundingBox();
    out[d] = await page.screenshot();
    if (d === 'cohosts' && base === './') {
      await page.locator(BOARD + ' [data-dp-plate] [data-dp-key]').click(); await page.waitForTimeout(900);
      console.log('COHOSTPAGE ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[aria-modal="true"]')].map((x) => x.textContent.slice(0, 300)))));
      await page.screenshot({ path: path.join(OUT, 'cohosts-page-' + vp.width + '.png') });
      const back = page.locator('[aria-label="Back"]').first();
      if (await back.isVisible().catch(() => false)) await back.click(); else await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    plates[d] = await page.screenshot({ clip: box ? { x: box.x - 10, y: Math.max(0, box.y - 10), width: box.width + 20, height: Math.min(vp.height - Math.max(0, box.y - 10), box.height + 20) } : undefined });
  }
  await ctx.close();
  shoot.plates = plates;
  return out;
};

for (const [name, ev, synced] of [['Brunch', BRUNCH, true], ['Couples Trip', TRIP, false]]) for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }]) for (const theme of ['dark', 'light']) {
  test(`sidebyside ${name} ${vp.width} ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop' || !process.env.PLATE_SHOTS || !BEFORE);
    test.setTimeout(300_000);
    fs.mkdirSync(OUT, { recursive: true });
    const before = await shoot(browser, BEFORE, ev, synced, vp, theme, DOORS[name]);
    const after = await shoot(browser, './', ev, synced, vp, theme, DOORS[name]);
    const comp = await browser.newPage({ viewport: { width: vp.width * 2 + 30, height: vp.height + 50 } });
    for (const d of Object.keys(after)) {
      if (!before[d]) continue;
      const img = (b) => 'data:image/png;base64,' + b.toString('base64');
      await comp.setContent(`<body style="margin:0;background:#888;font:700 22px system-ui;color:#fff"><div style="display:flex;gap:30px"><div><div style="height:50px;line-height:50px;padding-left:10px">BEFORE (${name}, ${d})</div><img src="${img(before[d])}" style="display:block"></div><div><div style="height:50px;line-height:50px;padding-left:10px">AFTER</div><img src="${img(after[d])}" style="display:block"></div></div></body>`);
      await comp.waitForTimeout(200);
      await comp.screenshot({ path: path.join(OUT, `sidebyside-${theme}-${vp.width}-${name === 'Brunch' ? 'brunch' : 'trip'}-${d}.png`) });
    }
    await comp.close();
  });
}

// BOARD | BUILT: the design canvas board nearest each door (Xs2NMYKQ9LpKQv4iwF2nUv; the boards are 390x844 dark phone pages, there is no per-door plate board except
// YP1-D, Money open) next to the BUILT plate at the same state. Board copies: review-artifacts/plate-sections/boards (rendered with the canvas's own runtime, support.js).
const BOARDS = { messages: 'SD1', split: 'MN5', rain: 'TA3', family: 'FM1', cohosts: 'CO1', tasks: 'CK1', days: 'DY1', settings: 'NV5', pass: 'PS1', help: 'HP1', lodging: 'LD1', budget: 'YP1-D' };
for (const [name, ev, synced] of [['Brunch', BRUNCH, true], ['Couples Trip', TRIP, false]]) for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }]) {
  test(`board vs built ${name} ${vp.width} dark`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop' || !process.env.PLATE_SHOTS);
    test.setTimeout(300_000);
    fs.mkdirSync(OUT, { recursive: true });
    const doors = Object.keys(BOARDS);
    await shoot(browser, './', ev, synced, vp, 'dark', doors);
    const plates = shoot.plates;
    const bp = await browser.newPage({ viewport: { width: 700, height: 900 } });
    const comp = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
    for (const d of Object.keys(plates)) {
      await bp.goto('file://' + path.join(OUT, 'boards', BOARDS[d] + '.dc.html')); await bp.waitForTimeout(2000);
      const board = await bp.screenshot({ clip: { x: 0, y: 0, width: 390, height: 844 } });
      const img = (b) => 'data:image/png;base64,' + b.toString('base64');
      await comp.setContent(`<body style="margin:0;background:#888;font:700 22px system-ui;color:#fff"><div style="display:flex;gap:30px;align-items:flex-start"><div><div style="height:50px;line-height:50px;padding-left:10px">BOARD ${BOARDS[d]} (phone page, dark)</div><img src="${img(board)}" style="display:block"></div><div><div style="height:50px;line-height:50px;padding-left:10px">BUILT plate (${name}, ${vp.width}, dark)</div><img src="${img(plates[d])}" style="display:block"></div></div></body>`);
      await comp.waitForTimeout(200);
      await comp.setViewportSize({ width: 390 + 30 + vp.width, height: 900 });
      await comp.screenshot({ path: path.join(OUT, `sidebyside-board-${BOARDS[d]}-dark-${vp.width}-${name === 'Brunch' ? 'brunch' : 'trip'}-${d}.png`), fullPage: true });
    }
  });
}
