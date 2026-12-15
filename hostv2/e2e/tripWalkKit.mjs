// ─── THE TRIP WALKER (shared by tripWorkflowsCrawl.spec.mjs and tripCopyLeak.spec.mjs). Not a spec.
// ─── EVERY TRIP SCREEN, WALKED (owner 12/15/2026: "make sure ALL screens in workflows for trips are built out and not reskins") ───
// Seeds one plan per overnight/travel type (tripWorkflowsSeeds.mjs), opens Your plan, opens EVERY door of the shared list (the plate's Open key
// at 1440; the tile at 390), and keeps for each: the visible text (review-artifacts/trip-workflows/<type>/<vp>/<door>.txt) and a screenshot (.jpg).
// The text is what tripCopyLeak.spec.mjs reads for banned party terms. TRIP_CRAWL=1 runs it (the screenshots are the audit's evidence, not a gate).
import fs from 'node:fs';
import path from 'node:path';
import { settled } from './fixtures.mjs';

export const OUT = path.resolve('review-artifacts/trip-workflows');
export const BOARD = '.board[data-shell-view="plan"]';
export const TILE = BOARD + ' .yp-row[data-yp-section], ' + BOARD + ' .yp-row[data-yp-part]';
export const PLATE = BOARD + ' [data-dp-plate]';
export const VPS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
// the Your plan door: the sidebar's place at 1440, the bottom bar's tab on a phone
export const goPlan = async (page) => {
  const side = page.locator('[data-shell-place="plan"]').first();
  if (await side.isVisible().catch(() => false)) await side.click();
  else await page.getByRole('button', { name: 'Your plan', exact: true }).last().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
};
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const boot = async (browser, ev, vp, theme) => {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  return { ctx, page };
};
export const dump = async (page, dir, name) => {
  fs.mkdirSync(dir, { recursive: true });
  const text = await page.evaluate(() => {
    // every visible node's text, plus aria-labels and placeholders (a leak can live in an attribute)
    const bits = [document.body.innerText];
    document.querySelectorAll('[aria-label],[placeholder],[title]').forEach((e) => { if (e.getClientRects().length) bits.push(e.getAttribute('aria-label') || '', e.getAttribute('placeholder') || '', e.getAttribute('title') || ''); });
    return bits.filter(Boolean).join('\n');
  });
  fs.writeFileSync(path.join(dir, name + '.txt'), text);
  await page.screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 55 });
  return text;
};


/** Opens Your plan and every door of the shared list; calls onScreen(name, text) with each screen's visible text (the plan, each door's page, the Next step). */
export async function walkTrip(page, { dir = null, onScreen = async () => {} } = {}) {
  const see = async (name) => { const t = dir ? await dump(page, dir, name) : await page.evaluate(() => document.body.innerText); await onScreen(name, t); return t; };
  const index = { doors: [] };
  if (await page.locator('[data-neu-calm]').count()) { await see('00-calm-entry'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await see('01-next-step');
  await goPlan(page);
  const tiles = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-yp-section')), TILE);
  index.tileIds = tiles;
  await see('02-your-plan');
  for (const id of tiles) {
    const sel = id.startsWith('part:') ? BOARD + ' .yp-row[data-yp-part="' + id.slice(5) + '"]' : BOARD + ' .yp-row[data-yp-section="' + id + '"]';
    const row = { id };
    try {
      const tile = page.locator(sel).first();
      await tile.scrollIntoViewIfNeeded(); await tile.click(); await page.waitForTimeout(300);
      if (await page.locator(PLATE + ' [data-dp-key]').first().isVisible().catch(() => false)) {
        row.plate = await page.locator(PLATE).first().innerText().catch(() => '');
        await page.locator(PLATE + ' [data-dp-key]').click();
        await page.waitForTimeout(700);
      }
      await see('door-' + slug(id));
      row.ok = true;
      if (/demo=lodging/.test(page.url())) { await page.goBack(); await settled(page); await goPlan(page); }
      else { const back = page.locator('[aria-label="Back"]').first(); if (await back.isVisible().catch(() => false)) await back.click(); else await page.keyboard.press('Escape'); }
      await page.waitForTimeout(400);
      if (!(await page.locator(TILE).first().isVisible().catch(() => false))) await goPlan(page);
    } catch (e) { row.ok = false; row.err = String(e.message).slice(0, 160); }
    index.doors.push(row);
  }
  return index;
}
