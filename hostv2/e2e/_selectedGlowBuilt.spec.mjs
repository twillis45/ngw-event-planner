// CAPTURE ONLY (underscore, SEL_GLOW_BUILT=1). The built big-control glow (owner 12/19/2026), full-size PNGs, light and dark, plus the measured box-shadow of the selected control.
import fs from 'node:fs';
import { test, settled, dateIn, openSectionByName, sheetSettled, openInviteDesign } from './fixtures.mjs';
test.beforeEach(({}, ti) => { test.skip(!process.env.SEL_GLOW_BUILT); });
const OUT = new URL('../review-artifacts/neu-selected-glow-built/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = { id: 'e2e-selglow', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' }],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })) };
const CSS = { built: '' };
const boot = async (page, w, h, theme, extra = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?neu=1&noanalytics=1&theme=' + theme + extra); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const SCREENS = {
  guests: { w: 390, h: 844, setup: async (page) => { await openSectionByName(page, 'Guests'); await sheetSettled(page);
    await page.locator('[data-reply-key]').first().click(); await page.waitForTimeout(300);
    const hk = page.locator('[data-helping-key]'); if (await hk.count()) { await hk.click(); await page.waitForTimeout(300); }
    await page.locator('[data-reply-strip]').scrollIntoViewIfNeeded().catch(() => {}); } },
  plan: { w: 390, h: 844, setup: async (page) => { await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await page.waitForTimeout(900); } },
  rail: { w: 1440, h: 900, setup: async (page) => { await page.locator('[data-shell-place="day"]').first().click(); await page.waitForTimeout(900); } },
  seg: { w: 1440, h: 900, setup: async (page) => { await page.locator('[data-shell-place="day"]').first().click(); await page.waitForTimeout(900); } },
};
const rows = {};
for (const [name, s] of Object.entries(SCREENS)) for (const theme of ['dark', 'light']) {
  test(`${name} ${theme}`, async ({ page }) => {
    await boot(page, s.w, s.h, theme, s.extra); await s.setup(page); await page.mouse.move(0, 0); await page.waitForTimeout(300);
    for (const [c, css] of Object.entries(CSS)) {
      await page.evaluate((c) => { window.__sg = window.__sg || new CSSStyleSheet(); window.__sg.replaceSync(c); if (!document.adoptedStyleSheets.includes(window.__sg)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__sg]; }, css); await page.waitForTimeout(250);
      await page.screenshot({ path: `${OUT}${name}-${theme}-${c}.png` });
      const m = await page.evaluate(() => { const el = document.querySelector('[data-reply-key][aria-pressed="true"], .srail-place.on, .yp-row[data-yp-sel], .neu-iv-segkey[aria-pressed="true"], [data-helping-key][aria-pressed="true"]'); const q = (sel, ps) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, ps).boxShadow.slice(0, 260) : 'none'; }; return JSON.stringify({ reply: q('[data-reply-key][aria-pressed="true"]'), helping: q('[data-helping-key][aria-pressed="true"]'), place: q('.srail-place.on', '::before'), ypRow: q('.yp-row[data-yp-sel]', '::before'), seg: q('[data-neu-day-preview] > .picker > button[aria-pressed="true"]'), segOff: q('[data-neu-day-preview] > .picker > button[aria-pressed="false"]') }); });
      console.log(name, theme, c, m);
      
    }
  });
}
test('composites', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  for (const [name, s] of Object.entries(SCREENS)) {
    const w = s.w === 390 ? 390 : 720, imgs = (t) => ['built'].map((c) => `<figure><img width="${w}" src="file://${OUT}${name}-${t}-${c}.png"><figcaption>${c.toUpperCase()}</figcaption></figure>`).join('');
    const html = `<body style="margin:0;background:#888;font:14px sans-serif"><style>div{display:flex;gap:8px;padding:8px}figure{margin:0;color:#fff}</style><div>${imgs('dark')}</div><div>${imgs('light')}</div></body>`;
    await page.setContent(html); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}composite-${name}.png`, fullPage: true });
  }
});
