// CAPTURE ONLY (underscore, GLOW_OUT). Same seed, same screens, per build: Plan and The Day at 1440x900 and 390x844, Guests at 390, Money at 1440, light and dark.
import fs from 'node:fs';
import { test, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
test.beforeEach(() => { test.skip(!process.env.GLOW_OUT); });
const OUT = process.env.GLOW_OUT + '/';
fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = { id: 'e2e-glowrework', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }], foodChoices: {},
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' }],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })) };
const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const tab = async (page, name, place) => { const w = page.viewportSize().width; const t = w >= 1280 ? page.locator('[data-shell-place="' + place + '"]').first() : page.locator('[data-shell-tabs]').getByRole('button', { name, exact: true }); await t.click(); await page.waitForTimeout(900); };
const SCREENS = {
  guests: { vps: [390], setup: async (page) => { await openSectionByName(page, 'Guests'); await sheetSettled(page);
    await page.locator('[data-reply-key]').first().click(); await page.waitForTimeout(300);
    const hk = page.locator('[data-helping-key]'); if (await hk.count()) { await hk.click(); await page.waitForTimeout(300); }
    await page.locator('[data-reply-strip]').scrollIntoViewIfNeeded().catch(() => {}); } },
  plan: { vps: [390, 1440], setup: async (page) => { await tab(page, 'Your plan', 'plan'); const k = page.locator('.yp-row:visible').first(); if (page.viewportSize().width >= 1280 && await k.count()) { await k.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); } } },
  day: { vps: [390, 1440], setup: async (page) => { await tab(page, 'The Day', 'day'); } },
  money: { vps: [1440, 390], setup: async (page) => { await tab(page, 'The Day', 'day'); await page.waitForTimeout(300); await openSectionByName(page, 'Your money', { timeout: 6000 }); await page.waitForTimeout(600); } },
  'money-lines': { vps: [1440, 390], setup: async (page) => { await SCREENS.money.setup(page); await page.locator('[data-money-views] [role="tab"]').nth(1).click(); await page.waitForTimeout(600); } },
};
for (const [name, s] of Object.entries(SCREENS)) for (const w of s.vps) for (const theme of ['dark', 'light']) {
  test(`${name} ${w} ${theme}`, async ({ page }) => {
    await boot(page, w, w === 390 ? 844 : 900, theme); await s.setup(page); await page.mouse.move(0, 0); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}${name}-${w}-${theme}.png` });
  });
}
