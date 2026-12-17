// THE SURFACE FILLS THE VIEWPORT (owner 12/15/2026 19:17: "check canvas on super wide screens. extra large are missing some background
// canvas on edges."). The stage is capped at --neu-sz-stageMax (1680) and centered; the body behind it took --field (carbon deep,
// #0d0e10), so above 1680 two bands of a different dark framed the plan. Measured red before the fix at 1920 (120px each side) and 3440.
// Content measures stay; only the surface moves. Every edge/corner pixel and the outer 24px strips must equal the surface token.
// EVS/WIDE_* env narrow a run; defaults below are the gate.
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { sampleEdges, surfaceRgb, dist, measureShell } from './wideEdgeKit.mjs';

const mk = (id, name, type, extra) => ({ id, name, type, createdAt: '2026-10-01', date: dateIn(40), startTime: '11:00', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }], ...extra });
const EVENTS = { brunch: mk('w-brunch', 'Sunday Brunch', 'Brunch'), trip: mk('w-trip', 'Anniversary in Cancun', 'Couples Trip', { endDate: dateIn(45), venueCity: 'Cancun', venueState: '', venueCountry: 'MX', guestEstimate: 2 }), wedding: mk('w-wed', 'The Wedding', 'Wedding', { guestEstimate: 80 }) };
const VPS = (process.env.WIDE_VPS || '1440x900,1920x1080,2560x1440,3440x1440,3840x2160,5120x1440,2560x1080').split(',').map((s) => s.split('x').map(Number));
const EVS = (process.env.WIDE_EVS || 'brunch').split(',');
const THEMES = (process.env.WIDE_THEMES || 'dark,light').split(',');
const SCREENS = (process.env.WIDE_SCREENS || 'calm,plan,Guests,Money').split(',');

const boot = async (browser, ev, vp, theme, screen) => {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: Number(process.env.WIDE_DPR || 1) });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const q = './?neu=1&noanalytics=1&theme=' + theme;
  if (screen === 'splash') { await page.goto(q); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto(q + '&splashhold&splashfull'); await page.locator('.splash').waitFor(); await page.waitForTimeout(700); return { ctx, page }; }
  await page.addInitScript(([e, welcomed]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (!welcomed) { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, screen !== 'welcome']);
  await page.goto(q); await settled(page);
  return { ctx, page };
};
const go = async (page, screen) => {
  if (['splash', 'welcome', 'calm'].includes(screen)) return;
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]').click(); await page.waitForTimeout(500);
  if (screen === 'plan') return;
  await page.locator('.board[data-shell-view="plan"] .yp-row').filter({ has: page.locator('.neu-yp-key', { hasText: new RegExp('^' + screen + '$') }) }).first().click(); await page.waitForTimeout(900);
};

const TOL = 3;
for (const evk of EVS) for (const theme of THEMES) for (const screen of SCREENS) for (const vp of VPS) {
  test(`the surface reaches every edge: ${evk} ${theme} ${screen} ${vp.join('x')}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, EVENTS[evk], vp, theme, screen);
    await go(page, screen);
    const m = await measureShell(page);
    const surf = await surfaceRgb(page);
    const px = await sampleEdges(page);
    const bad = Object.entries(px).filter(([, v]) => dist(v, surf) > TOL).map(([k, v]) => k + ' ' + v);
    expect.soft(bad, 'edge pixels that are not the surface ' + surf).toEqual([]);
    const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number).slice(0, 3);
    expect.soft(dist(rgb(m.body.color), surf), 'body background is the surface').toBeLessThanOrEqual(TOL);
    expect.soft(dist(rgb(m.html.color), surf), 'html background is the surface').toBeLessThanOrEqual(TOL);
    expect.soft(m.scroll[0], 'no sideways scroll').toBeLessThanOrEqual(m.vw);
    await ctx.close();
  });
}
