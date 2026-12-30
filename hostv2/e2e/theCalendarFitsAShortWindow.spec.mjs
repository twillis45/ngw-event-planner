// ─── THE CALENDAR FITS A SHORT WINDOW (owner 12/30/2026, iPad sideways in a browser, the month cut after its third week: "why doesn't it fit") ───
// The card that keeps the plan in her calendar, the one-time copy, the source line and Done took their whole height first, and the month and the plan by
// date got what was left: three weeks signed out, one row of letters with the subscription on. Now the two plates never go under the month and what its
// marks mean; where the window cannot hold both, what stands under them scrolls into view.
// On the bundle with accounts and an API (5277), so the card is measured signed out, signed in and with the subscription on; every request is answered here.
import { test, expect, settled } from './fixtures.mjs';
import { LIVE } from './theDayParityFixture.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const ME = { id: '99999999-8888-7777-6666-555555555555', email: 'main@example.invalid', aud: 'authenticated', role: 'authenticated' };
const SESSION = { access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 9999999, user: ME };
const STATES = { 'signed out': {}, 'signed in': { session: SESSION }, 'subscription on': { session: SESSION, code: 'abcdefghijklmnopqrstuvwxyz012345' } };
const VPS = [[1180, 650], [1180, 690], [1024, 650], [1180, 820], [1366, 900], [1440, 900], [2560, 1440]].map(([width, height]) => ({ width, height }));

const openCalendar = async (page, vp, { session = null, code = null } = {}, theme = 'dark') => {
  await page.setViewportSize(vp);
  await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
  await page.route(/https:\/\/rsvpsync(-mock)?\./, (r) => { const u = r.request().url();
    return r.fulfill({ json: u.includes('studio_members') ? [{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }] : u.includes('/auth/') ? ME : [] }); });
  await page.addInitScript(([e, s, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    if (s) localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(s));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [{ ...LIVE, rosDone: {}, ...(code ? { calendarCode: code } : {}) }, session, theme]);
  await page.goto(BASE + '?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
};
// what is cut by its plate or by the window: name -> its box; [] when both are whole
const cut = () => {
  const plate = document.querySelector('[data-neu-cal-month-plate]').getBoundingClientRect(); const out = [];
  for (const [name, sel] of [['the month', '[data-cal-month]'], ['what its marks mean', '[data-neu-cal-key]']]) {
    const r = document.querySelector(sel).getBoundingClientRect(); const end = Math.min(plate.bottom, innerHeight);
    if (r.top < plate.top - 0.5 || r.bottom > end + 0.5) out.push(`${name} ${Math.round(r.top)}-${Math.round(r.bottom)}, seen to ${Math.round(end)}`);
  }
  const rail = document.querySelector('[data-neu-cal-rail-plate]').getBoundingClientRect();
  if (Math.abs(rail.bottom - plate.bottom) > 1) out.push('the plan by date does not end where the month ends');
  if (document.querySelector('[data-neu-cal-foot]').getBoundingClientRect().top < plate.bottom) out.push('the card stands on the plates');
  return out;
};

for (const [name, state] of Object.entries(STATES)) for (const vp of VPS) for (const theme of vp.width === 1180 && vp.height === 650 ? ['dark', 'light'] : ['dark']) {
  test(`the month is whole at ${vp.width}x${vp.height}, ${name}, ${theme}, and the card and Done are reached under it`, async ({ page }) => {
    await openCalendar(page, vp, state, theme);
    if (state.code) await expect(page.locator('[data-cal-sub-url]')).toBeVisible();
    else if (state.session) await expect(page.locator('[data-cal-sub-on]')).toBeVisible();
    else await expect(page.locator('[data-cal-sub-signed-out]')).toBeVisible();
    await expect.poll(() => page.evaluate(cut)).toEqual([]);
    // a wheel over the card's own column reaches Done, whole, and Done still leaves
    const done = page.locator('[data-cal-done]');
    await page.mouse.move(vp.width - 4, vp.height / 2); await page.mouse.wheel(0, 2000);
    await expect(done).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.cal-sub')).toBeInViewport({ ratio: 1 });
    await done.click();
    await expect(page.locator('[data-calendar]')).toHaveCount(0);
  });
}

test('a month of six weeks is whole too, and turning to it needs no reload', async ({ page }) => {
  await openCalendar(page, VPS[0], STATES['subscription on']);
  await page.getByRole('button', { name: 'Next month' }).click();   // January 2027: six weeks
  await expect(page.locator('[data-cal-month] .cal-row')).toHaveCount(7);
  await expect.poll(() => page.evaluate(cut)).toEqual([]);
});

test('the sidebar is still the way out from the first screen, before any scroll', async ({ page }) => {
  await openCalendar(page, VPS[0], STATES['subscription on']);
  await page.locator('.srail').getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.locator('[data-calendar]')).toHaveCount(0);
});
