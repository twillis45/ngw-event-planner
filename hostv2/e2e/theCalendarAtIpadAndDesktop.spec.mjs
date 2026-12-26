// ─── THE CALENDAR ON A LAPTOP OR A LANDSCAPE IPAD, IN THE DEPTH LOOK (?neu=1; canvas CL-D 1440x900, CL-IL 1180x820; owner 12/12/2026) ──
// The month and the rail side by side on two plates. It was the phone's column stretched wide: a rail, a "Show the month" key to find,
// a Today / Week / Month switch. Now the month is simply there (no key, no switch), the rail beside it, each on one raised plate.
// Measured against neuTokens.json at both viewports; every screen is saved to review-shots/vp-day/. Made-up plan only.
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { bootDay, LIVE } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/vp-day/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const D = { name: 'D', width: 1440, height: 900 };
const IL = { name: 'IL', width: 1180, height: 820 };

const openCalendar = async (page, vp) => {
  await bootDay(page, vp, { at: '2026-12-08T10:00:00', event: { ...LIVE, rosDone: {} } });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
  else { await page.getByRole('button', { name: /^(Show places|Menu)$/ }).first().click(); await page.getByRole('button', { name: 'Calendar', exact: true }).first().click(); }
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);

for (const vp of [D, IL]) {
  test('Calendar at ' + vp.name + ' ' + vp.width + 'x' + vp.height + ': the month and the rail on two plates, no key to find', async ({ page }) => {
    await openCalendar(page, vp);
    const cols = page.locator('[data-neu-cal-cols]');
    await expect(cols).toBeVisible();
    const month = await rect(page.locator('[data-neu-cal-month-plate]'));
    const rail = await rect(page.locator('[data-neu-cal-rail-plate]'));
    expect(month.x + month.w, 'the month leads on the left, the rail is the right-hand column').toBeLessThan(rail.x);
    // owner 12/25/2026, ONE CONTENT COLUMN ("ALL columns go into place"): replaces the 12/12 token rail. The month is the first column.
    expect(Math.abs(month.w - Math.min(TOK.size.colMain, (month.w + rail.w) / 2)), 'the month is the first column: colMain, never past half the row').toBeLessThanOrEqual(1);
    expect(rail.x - (month.x + month.w), 'the plates keep one gap').toBe(TOK.space.plate);
    expect(await css(page.locator('[data-neu-cal-month-plate]'), 'borderTopLeftRadius')).toBe(TOK.radius.plate + 'px');
    expect(await css(page.locator('[data-neu-cal-month-plate]'), 'paddingLeft'), 'a plate keeps 24px inside').toBe(TOK.space.pad + 'px');
    // the month is simply there: no "Show the month" key, no Today / Week / Month switch, the seven columns and 56px days
    await expect(page.locator('[data-cal-grid]')).toBeHidden();
    await expect(page.locator('.cal-toggle')).toBeHidden();
    await expect(page.locator('[data-cal-month]')).toBeVisible();
    const cell = await rect(page.locator('.cal-cell').first());
    expect(cell.h).toBe(TOK.size.dayCell);
    // A day gives way on the narrower plate, never past the token and never under 36, on the desktop as on the iPad (owner 12/26/2026, ruling 3: 52 at 1440 since the 470px middle plate).
    expect(cell.w, 'a day is never past the token').toBeLessThanOrEqual(TOK.size.dayCell);
    expect(cell.w).toBeGreaterThanOrEqual(36);
    const cols7 = await page.locator('[data-cal-month] .cal-row').nth(1).locator('.cal-cell').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    expect(cols7).toBe(7);
    await expect(page.locator('[data-cal-range]')).toHaveText('December 2026');
    expect(await css(page.locator('[data-cal-range]'), 'fontSize')).toBe(TOK.type.title + 'px');
    await expect(page.locator('[data-neu-cal-today]')).toHaveText('Today · Tue, Dec 8 · 4 days');
    // the rail beside it, and the one key it keeps: add a date
    await expect(page.getByRole('dialog', { name: 'Calendar' }).locator('[data-neu-rail]')).toBeVisible();
    expect((await rect(page.locator('[data-cal-add]'))).w).toBeGreaterThanOrEqual(44);
    // one tap on a day opens it below the grid (it was: find the key, show the month, then tap)
    await page.locator('.cal-cell[data-date="2026-12-09"]').click();
    await expect(page.locator('[data-cal-picked] .cal-group-label')).toHaveText('Wednesday, December 9');
    // every control is at least 44px; the page does not scroll sideways
    const small = await page.locator('[data-neu-cal-cols]').evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map((el) => { const r = el.getBoundingClientRect(); return { who: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
    expect(small, 'controls under 44px').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect.soft(await neuAudit(page, '[data-cal-month]'), 'neumorphism standards on the month grid').toEqual([]);
    await page.screenshot({ path: SHOTS + 'calendar-' + vp.name + '.png' });
  });
}

test('the rail still folds to months and the page still opens a day: the rail’s own key and a bead keep working beside the month', async ({ page }) => {
  await openCalendar(page, D);
  await page.getByRole('dialog', { name: 'Calendar' }).locator('[data-neu-rail-zoom]').click();
  await expect(page.locator('[data-neu-months]')).toBeVisible();
  await page.getByRole('dialog', { name: 'Calendar' }).locator('[data-neu-rail-zoom]').click();
  await expect(page.getByRole('dialog', { name: 'Calendar' }).locator('[data-neu-rail]')).toBeVisible();
  await page.getByRole('dialog', { name: 'Calendar' }).locator('[data-neu-rail-b]').nth(2).click();
  await expect(page.locator('[data-cal-picked]')).toBeVisible();
});

