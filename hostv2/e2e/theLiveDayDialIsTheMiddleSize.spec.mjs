// ─── THE MIDDLE DIAL ON A PHONE (owner approved 12/30/2026, picture DAY-dial-middle) ──────────────────────────────────────
// Upright phone: the dial is as big as the screen's height leaves, never under dialPhone nor over dialPhoneMax; the head is one line (short date,
// clock on its baseline); a next row says "in N min" under its time; the turn keys stand at the dial's lower corners. A phone on its side shows a
// whole small dial beside the name and Done, "The whole day" under Done; a small one on its side draws no dial. Turning the dial never pushes
// "The whole day" under the places bar.
import { test, expect, goToStage, settled } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
import { bootDay } from './theDayParityFixture.mjs';
const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const upright = (h) => Math.min(Math.max(TOK.size.dialPhone, h - TOK.size.dialPhoneRest), TOK.size.dialPhoneMax);

const boot = async (page, vp) => {
  await bootDay(page, vp, { theme: 'light' });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-live-day] .neu-dial-t')).toContainText('First plates off the grill', { timeout: 15_000 });
  await settled(page); await page.waitForTimeout(600);
};
const box = (loc) => loc.first().evaluate((n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
const shown = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length).length);
const baseline = (page, sel) => page.locator(sel).evaluate((n) => { const m = document.createElement('span'); m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; n.appendChild(m); const y = m.getBoundingClientRect().top; m.remove(); return y; });
// the whole-day row stays above the places bar
const wholeAboveBar = async (page, when) => {
  const bar = await box(page.locator('.shell-tabs'));
  expect.soft((await box(page.locator('[data-neu-day-whole]'))).b, '"The whole day" above the places bar, ' + when).toBeLessThanOrEqual(bar.y);
};
// the head's Back to now lies on no hour number and on neither neighbour
const lapped = (page) => page.evaluate(() => {
  const k = document.querySelector('[data-neu-live-back]').getBoundingClientRect();
  const hit = (r) => r.width && r.left < k.right - 0.5 && r.right > k.left + 0.5 && r.top < k.bottom - 0.5 && r.bottom > k.top + 0.5;
  const ink = (el) => { const q = document.createRange(); q.selectNodeContents(el); return q.getBoundingClientRect(); };
  return [...document.querySelectorAll('[data-neu-vp-top] .eyebrow, [data-neu-vp-top] .clock, [data-neu-vp-top] .neu-vp-stand, [data-neu-live-day] .neu-dial-tick b')]
    .filter((el) => el.textContent && el.getClientRects().length && hit(el.matches('.neu-vp-stand') ? el.getBoundingClientRect() : ink(el))).map((el) => el.textContent);
});

for (const [width, height] of [[390, 844], [430, 932], [375, 667], [360, 780], [320, 568]]) {
  test('an upright phone shows the middle dial and a one-line head, ' + width + 'x' + height, async ({ page }) => {
    await boot(page, { width, height });
    const w = Math.round((await box(page.locator('.neu-dial'))).w);
    if (width >= 375) expect.soft(w, 'the dial').toBe(upright(height)); else expect.soft(w, 'the dial, inside its column').toBeLessThanOrEqual(upright(height));
    await expect.soft(page.locator('[data-neu-vp-top] .eyebrow')).toHaveText('Sat, Dec 12');
    const clock = page.locator('[data-neu-vp-top] .clock');
    expect.soft(await clock.evaluate((n) => [getComputedStyle(n).fontSize, getComputedStyle(n).fontVariantNumeric])).toEqual([TOK.type.readout + 'px', 'tabular-nums']);
    expect.soft(Math.abs(await baseline(page, '[data-neu-vp-top] .clock') - await baseline(page, '[data-neu-vp-top] .eyebrow')), 'date and clock on one baseline').toBeLessThanOrEqual(1);
    const row = page.locator('[data-neu-live-next]').first();
    await expect.soft(row.locator('.neu-live-at .neu-live-sub')).toHaveText('in 14 min');
    await expect.soft(row.locator('.neu-live-what .neu-live-sub')).toHaveCount(0);
    const dial = await box(page.locator('.neu-dial'));
    for (const [name, left] of [['Earlier', true], ['Later', false]]) {
      const k = await box(page.getByRole('button', { name, exact: true }));
      expect.soft((k.y + k.b) / 2, name + ' stands in the dial’s lower half').toBeGreaterThan(dial.y + dial.h * 0.75);
      expect.soft(left ? (k.x + k.r) / 2 < dial.x : (k.x + k.r) / 2 > dial.r, name + ' beside the face').toBe(true);
    }
  });
}

test('turning the dial on a 390x844 phone leaves "The whole day" above the places bar', async ({ page }) => {
  await boot(page, { width: 390, height: 844 });
  await wholeAboveBar(page, 'on the moment that is on');
  await page.getByRole('button', { name: 'Later', exact: true }).click();
  await expect(page.locator('[data-neu-live-back]')).toBeVisible();
  await page.waitForTimeout(450);
  await wholeAboveBar(page, 'turned one moment on');
  expect.soft(await lapped(page), 'Back to now lies on nothing').toEqual([]);
  expect.soft((await box(page.locator('[data-neu-live-back]'))).h, 'a finger tall').toBeGreaterThanOrEqual(TOK.size.tapMin);
  await page.locator('[data-neu-live-back]').click();
  await expect(page.locator('[data-neu-live-back]')).toHaveCount(0);
});

for (const [width, height] of [[844, 390], [812, 375], [932, 430]]) {
  test('a phone on its side shows a whole small dial beside the name and Done, ' + width + 'x' + height, async ({ page }) => {
    await boot(page, { width, height });
    const dial = await box(page.locator('.neu-dial'));
    expect.soft(Math.round(dial.w), 'the dial').toBe(TOK.size.dialSide);
    const ends = await page.locator('.neu-dial, .neu-dial-tick b').evaluateAll((els) => els.filter((e) => e.matches('.neu-dial') || e.textContent).map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.bottom]));
    expect.soft(Math.min(...ends.map((e) => e[0])), 'not sliced above').toBeGreaterThanOrEqual(0);
    expect.soft(Math.max(...ends.map((e) => e[1])), 'not sliced below').toBeLessThanOrEqual(height);
    const name = await box(page.locator('[data-neu-dial-name]')); const done = await box(page.locator('[data-neu-live-done]'));
    const whole = await box(page.locator('[data-neu-day-whole]')); const next = await box(page.locator('[data-neu-live-next]'));
    expect.soft(Math.min(name.x, done.x, whole.x), 'the name, Done and the list row stand beside the dial').toBeGreaterThanOrEqual(dial.r);
    expect.soft(whole.y, '"The whole day" is under Done').toBeGreaterThanOrEqual(done.b);
    expect.soft(next.y, 'the next rows follow it').toBeGreaterThanOrEqual(whole.b);
    expect.soft(whole.b, '"The whole day" is on the first screen').toBeLessThanOrEqual(height);
  });
}

for (const [width, height] of [[667, 375], [740, 360], [568, 320]]) {
  test('a small phone on its side draws no dial and keeps the turn keys, ' + width + 'x' + height, async ({ page }) => {
    await boot(page, { width, height });
    expect.soft(await shown(page, '.neu-dial'), 'no dial').toBe(0);
    for (const name of ['Earlier', 'Later']) await expect.soft(page.getByRole('button', { name, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Later', exact: true }).click();
    await expect.soft(page.locator('[data-neu-live-day] .neu-dial-t')).toContainText('Fix plates');
  });
}
