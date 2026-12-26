// ─── SHARED BY the plan-r2 specs (subtitle, legend, phone grid): three seeded events, one boot to Your plan, and a line counter ───────────
import { expect, settled, dateIn, openShellMenu } from './fixtures.mjs';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEPS = [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }];
export const EVENTS = {
  Brunch: { id: 'e2e-r2-brunch', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
    venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
    guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], timeline: STEPS, budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] },
  'Couples Trip': { id: 'e2e-r2-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
    venueCity: 'Cancún', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: STEPS },
  Wedding: { id: 'e2e-r2-wed', name: 'Garden Wedding', type: 'Wedding', createdAt: '2026-10-01', date: dateIn(120), startTime: '15:00', startTimeSource: 'host',
    venue: 'The Glass House', venueAddress: '9 Park Ave, Springfield, VA 22150', guestMode: 'list', guestEstimate: 80, guestCountSource: 'host',
    guests: Array.from({ length: 20 }, (_, i) => g(i, i < 5 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] },
};
export const VPS = [{ w: 1440, h: 900 }, { w: 820, h: 1180 }, { w: 390, h: 844 }, { w: 360, h: 780 }];
export const TILE = '.board[data-shell-view="plan"] [data-yp-group]:not([aria-label="The One-Event Pass"]) .yp-row';
export const bootPlan = async (browser, ev, vp, theme = 'dark') => {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.w < 1024 });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openShellMenu(page);   // upright, the places are in the side view (owner 12/26/2026); a no-op where they are always drawn
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click();
  await expect(page.locator(TILE).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  return { ctx, page };
};
/** How many lines of text an element draws: the distinct line tops of its text, from the browser's own layout. */
export const linesOf = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel); if (!el) return null;
  const r = document.createRange(); r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))).size;
}, selector);
