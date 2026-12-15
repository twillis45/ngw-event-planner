// BEFORE | AFTER composites for the score-fixes-plan work (12/15/2026). Usage, from hostv2/ with dist built:
//   node review-artifacts/score-fixes-plan/capture.mjs before     (run with the BEFORE build in dist/)
//   node review-artifacts/score-fixes-plan/capture.mjs after      (run with the AFTER build in dist/)
//   node review-artifacts/score-fixes-plan/capture.mjs compose    (writes sbs-*.png from the saved before-*/after-* crops)
// Same crop, same seed, same clock for both. Serves dist with vite preview on its own port (not a PW_* port).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { previewUrl } from '../../deployBase.mjs';

const OUT = path.dirname(new URL(import.meta.url).pathname);
const mode = process.argv[2];
const PORT = 5597;
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const BRUNCH = { id: 'sfp-brunch', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: '2027-01-04', startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
const DAYS = { '2026-12-11': -5, '2026-12-12': -4, '2026-12-13': -3 };
const stepsOn = (day, n, p) => Array.from({ length: n }, (_, i) => ({ id: p + i, week: 'This month', task: 'Step ' + p + i, done: false, leadDays: DAYS[day] }));
const CAL = { id: 'sfp-cal', name: 'Cal plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [...stepsOn('2026-12-11', 102, 'a'), ...stepsOn('2026-12-12', 12, 'b'), ...stepsOn('2026-12-13', 4, 'c')] };

const boot = async (browser, ev, vp, theme, at) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1024, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(at));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await page.goto(previewUrl(PORT) + '?elegant=1&neu=1&noanalytics=1&theme=' + theme); await page.waitForTimeout(2200);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};
const planTab = (page) => page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click().then(() => page.waitForTimeout(900));

const capture = async (tag) => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 4000));
  const browser = await chromium.launch();
  try {
    // 1. the phone Plan page, the end of the list: the More tile
    { const { ctx, page } = await boot(browser, BRUNCH, { width: 390, height: 844 }, 'dark', '2026-12-15T10:00:00'); await planTab(page);
      await page.locator('[data-yp-more]').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${tag}-more-390.png` }); await ctx.close(); }
    // 2. the legend line, 1440 and 390
    for (const [w, h] of [[1440, 900], [390, 844]]) { const { ctx, page } = await boot(browser, BRUNCH, { width: w, height: h }, 'dark', '2026-12-15T10:00:00'); await planTab(page);
      const el = page.locator('[data-yp-prog]'); await el.scrollIntoViewIfNeeded();
      const b = await el.boundingBox(); await page.screenshot({ path: `${OUT}/${tag}-legend-${w}.png`, clip: { x: Math.max(0, b.x - 8), y: Math.max(0, b.y - 8), width: Math.min(w, b.width + 16), height: b.height + 16 } }); await ctx.close(); }
    // 3. the calendar week holding Dec 11 ("+99") at 390
    { const { ctx, page } = await boot(browser, CAL, { width: 390, height: 844 }, 'light', '2026-12-15T10:00:00');
      await page.locator('[data-shell-tab="plan"]:visible').first().click().catch(() => {});
      await page.getByText('Calendar', { exact: true }).first().click().catch(() => {}); await page.waitForTimeout(800);
      await page.locator('[data-cal-grid]').click().catch(() => {}); await page.waitForTimeout(600);
      const row = page.locator('.cal-cell[data-date="2026-12-11"]').first().locator('xpath=..'); await row.scrollIntoViewIfNeeded();
      const b = await row.boundingBox(); await page.screenshot({ path: `${OUT}/${tag}-cal-390.png`, clip: { x: 0, y: Math.max(0, b.y - 24), width: 390, height: b.height + 48 } }); await ctx.close(); }
  } finally { await browser.close(); server.kill(); }
};

const compose = async () => {
  const sets = [['more-390', 'The phone Plan page, the More tile (390x844)'], ['legend-1440', 'The status legend line, 1440'], ['legend-390', 'The status legend line, 390'], ['cal-390', 'The calendar week with "+99" (Dec 11), 390']];
  const browser = await chromium.launch(); const page = await browser.newPage();
  for (const [k, title] of sets) {
    const img = (t) => 'data:image/png;base64,' + fs.readFileSync(`${OUT}/${t}-${k}.png`).toString('base64');
    await page.setContent(`<body style="margin:0;background:#fff;font:600 18px system-ui;color:#111"><div style="padding:12px 16px">${title}</div><div style="display:flex;gap:24px;padding:0 16px 16px;align-items:flex-start">` +
      ['before', 'after'].map((t) => `<div><div style="padding:6px 0;color:${t === 'before' ? '#b00020' : '#0a6b2b'}">${t.toUpperCase()}</div><img style="display:block;max-width:${k.startsWith('legend-1440') ? 900 : 440}px;border:1px solid #999" src="${img(t)}"></div>`).join('') + '</div></body>');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/sbs-${k}.png`, fullPage: true });
  }
  await browser.close();
};

if (mode === 'before' || mode === 'after') await capture(mode); else if (mode === 'compose') await compose(); else console.log('usage: capture.mjs before|after|compose');
