// ─── AN OPENED MOMENT FITS THE SCREEN (owner 12/30/2026, iPad sideways in a browser: "It's there but doesn't fit the viewport") ───
// The morning's "Up first" key opened the dial under a large clock, the chips, the weather and "Before guests arrive", and the scroll that should have reached it
// stopped partway. Now the opened moment is the live day's own stage, first on the page. In the drawn box of the page (never the window: the plate clips above the
// window's edge) the page's title, the whole dial with its hour numbers, the moment's name and Done are all whole; the same for the live day, which shares the stage.
import { test, expect, goToStage, settled } from './fixtures.mjs';
import { bootMorning } from './theMorningFixture.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const VPS = [[1180, 690], [1000, 580], [1024, 690], [1194, 834], [820, 1180], [844, 390], [1440, 900]].map(([width, height]) => ({ width, height }));

// what is not whole on the screen: name -> its box; [] when everything fits
const cut = () => {
  const app = document.querySelector('.app'); const a = app.getBoundingClientRect();
  const seen = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && e.textContent.trim());
  const parts = { title: seen('.neu-screen-name, [data-day-head] h1, [data-day-head] h2').slice(0, 1), dial: [document.querySelector('.neu-dial')].filter(Boolean), numbers: seen('.neu-dial-tick > b'), name: seen('.neu-dial-t, [data-neu-live-name]'), done: seen('[data-neu-live-done]') };
  if (innerHeight > innerWidth) delete parts.title;   // a tall iPad's title is in its own bar over the page, which never scrolls
  const out = [];
  for (const [k, els] of Object.entries(parts)) {
    if (!els.length) { out.push(k + ' is not drawn'); continue; }
    for (const e of els) { const r = e.getBoundingClientRect(); if (r.top < a.top - 0.5 || r.bottom > Math.min(a.bottom, innerHeight) + 0.5 || r.left < a.left - 0.5 || r.right > a.right + 0.5) out.push(`${k} ${Math.round(r.top)}-${Math.round(r.bottom)} of ${Math.round(a.top)}-${Math.round(a.bottom)}`); }
  }
  if (parts.name.length > 1) out.push('the name is said twice');
  // and the words on the face stay in it
  const w = document.querySelector('.neu-dial-well').getBoundingClientRect();
  for (const e of document.querySelectorAll('.neu-dial-well > *')) { const r = e.getBoundingClientRect(); if (r.height && (r.top < w.top || r.bottom > w.bottom)) out.push('cut by the face: ' + e.textContent); }
  return out;
};
const openMoment = async (page, vp, theme) => {
  await bootMorning(page, vp, { theme }); await goToStage(page, 'The Day'); await settled(page);
  await page.locator('[data-neu-up-first]').click();
  await expect(page.locator('[data-neu-live-done]')).toBeVisible();
};

for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test(`an opened moment is whole on the screen at ${vp.width}x${vp.height}, ${theme}`, async ({ page }) => {
    await openMoment(page, vp, theme);
    await expect.poll(() => page.evaluate(cut)).toEqual([]);
    expect(await page.locator('.neu-vpd-now', { hasText: 'On now' }).count(), 'nothing is on before the doors').toBe(0);
  });
}
// The live day beside the sidebar at 1024 is not listed: its 226 dial stands in a column too narrow for its left hour number ("12p"), with or without this change;
// the paused batch 3 layout rebuilds that column.
for (const vp of VPS.filter((v) => v.width !== 1024)) {
  test(`the live day's dial and Done are whole on the screen at ${vp.width}x${vp.height}`, async ({ page }) => {
    await bootDay(page, vp); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day'); await expect(page.locator('[data-neu-live-done]')).toBeVisible();
    await expect.poll(() => page.evaluate(cut)).toEqual([]);
  });
}
test('Back to the morning puts the morning back, and its key opens the moment again; Done stays the only write', async ({ page }) => {
  await openMoment(page, VPS[0], 'light');
  await page.locator('[data-neu-morning-back]').click();
  await expect(page.locator('[data-neu-morning]')).toBeVisible();
  await page.locator('[data-neu-up-first]').click();
  await expect(page.locator('[data-neu-vp-day-h]')).toContainText('0 of');
  await page.locator('[data-neu-live-done]').click();
  await expect(page.locator('[data-neu-vp-day-h]')).toContainText('1 of');
});
