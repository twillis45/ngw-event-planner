// ─── EVERY CHOSEN BUTTON WEARS THE RING; NO CHECK (owner 12/28/2026) ──────────
// Replaces "a small key takes the 3px left bar" (owner 12/16 and 12/19). A pick-several key (data-pick-many) draws NO check
// ("remove the check", ~6:20 PM): the ring and a heavier label that takes no more room, and the set says several can be picked.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { SEEDS } from './compactOptionsSeeds.mjs';
import { bootSpace, openSpaceSheet } from './spaceSheetFixture.mjs';

const open = async (page, width, theme) => {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 834 });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, SEEDS.cancun);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
  const group = page.locator('[data-traveler="0"] [data-option-group="allergies"]');
  await group.getByRole('button', { name: /^Add\b/ }).click();
  return group.locator('.co-chip');
};
const look = (chip) => chip.evaluate((el) => {
  const s = getComputedStyle(el), b = getComputedStyle(el, '::before');
  const root = el.closest('[data-neu]'), p = document.createElement('div');
  p.style.cssText = 'position:absolute;left:-999px;box-shadow:var(--neu-sel-glow-key)'; root.appendChild(p);
  const ring = getComputedStyle(p).boxShadow; p.remove();
  return { ring: ring !== 'none' && s.boxShadow.startsWith(ring), bar: /(^|, )[^,]*\) 3px 0px 0px 0px inset/.test(s.boxShadow),
    check: b.content !== 'none' && b.content !== 'normal', even: s.paddingLeft === s.paddingRight, heavier: parseFloat(s.webkitTextStrokeWidth) > 0 };
});
const boxes = (chips) => chips.evaluateAll((els) => els.map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight, e.scrollWidth <= e.clientWidth, Math.round(e.scrollHeight)].join()));

for (const theme of ['light', 'dark']) for (const width of [390, 1194]) {
  test('a pick-several key: ring and heavier label, no check, nothing moves, ' + width + ' ' + theme, async ({ page }) => {
    const chips = await open(page, width, theme);
    const first = chips.first();
    expect(await look(first)).toMatchObject({ check: false, even: true, heavier: false });
    const before = await boxes(chips);
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(0, 0);
    await expect.poll(() => look(first)).toEqual({ ring: true, bar: false, check: false, even: true, heavier: true });
    expect(await boxes(chips), 'no chip moved, grew or wrapped on the tap').toEqual(before);
    expect(before.every((b) => b.includes(',true,')), 'no label is cut').toBe(true);
  });
}
// Owner 12/28: a ONE-OF-MANY button is heavier when chosen too, by the same stroke, and nothing moves. A place (the rail) is not.
for (const theme of ['light', 'dark']) for (const width of [390, 1194]) {
  test('a one-of-many key: heavier when chosen, nothing moves, ' + width + ' ' + theme, async ({ page }) => {
    await bootSpace(page, { vp: { width, height: width < 500 ? 844 : 834 }, theme });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();
    const keys = sheet.locator('[data-indoor-outdoor]'), key = sheet.locator('[data-indoor-outdoor="indoor"]');
    const stroke = () => keys.evaluateAll((els) => els.map((e) => [e.getAttribute('aria-pressed') === 'true', parseFloat(getComputedStyle(e).webkitTextStrokeWidth) > 0]));
    const before = await boxes(keys);
    await key.click();
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    expect(await stroke(), '[chosen, heavier] for each key').toEqual([[true, true], [false, false], [false, false]]);
    expect(await boxes(keys), 'no key moved or grew').toEqual(before);
  });
}
test('the side rail\'s chosen place is not stroked', async ({ page }) => {
  await bootSpace(page, { vp: { width: 1440, height: 900 }, theme: 'light' });
  const on = page.locator('.srail .srail-place.on, .srail .srail-row.on').first();
  await expect(on).toBeVisible();
  expect(await on.evaluate((e) => getComputedStyle(e).webkitTextStrokeWidth)).toBe('0px');
});
test('each traveler list says several can be picked', async ({ page }) => {
  await open(page, 390, 'light');
  const t = page.locator('[data-traveler="0"]');
  await t.locator('[data-option-group="diets"]').getByRole('button', { name: /^Add\b/ }).click();
  await expect(t.locator('[data-option-group="diets"] .co-note')).toHaveText('Pick all that apply');
  await expect(t.locator('[data-option-group="allergies"] .co-note')).toContainText('Pick every one that applies');
});
