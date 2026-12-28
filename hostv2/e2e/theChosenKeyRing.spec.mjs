// ─── EVERY CHOSEN BUTTON WEARS THE RING; A CHECK ONLY WHERE SEVERAL CAN BE CHOSEN (owner 12/28/2026, "yes") ──────────
// Replaces "a small key takes the 3px left bar" (owner 12/16 and 12/19). A pick-several key (data-pick-many) also draws a small
// ink check in a slot that is reserved while it is not chosen, so no neighbour moves and no label wraps or is cut.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { SEEDS } from './compactOptionsSeeds.mjs';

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
    drawn: b.content !== 'none' && b.content !== 'normal', check: b.visibility, ink: b.borderRightColor === s.color, stroke: parseFloat(b.borderRightWidth) };
});
const boxes = (chips) => chips.evaluateAll((els) => els.map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight, e.scrollWidth <= e.clientWidth, Math.round(e.scrollHeight)].join()));

for (const theme of ['light', 'dark']) for (const width of [390, 1194]) {
  test('a pick-several key: ring and ink check, no bar, nothing moves, ' + width + ' ' + theme, async ({ page }) => {
    const chips = await open(page, width, theme);
    const first = chips.first();
    expect(await look(first)).toMatchObject({ drawn: true, check: 'hidden' });
    const before = await boxes(chips);
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(0, 0);
    await expect.poll(() => look(first)).toEqual({ ring: true, bar: false, drawn: true, check: 'visible', ink: true, stroke: 2 });
    expect(await boxes(chips), 'no chip moved, grew or wrapped on the tap').toEqual(before);
    expect(before.every((b) => b.includes(',true,')), 'no label is cut').toBe(true);
  });
}
test('a pick-one key draws no check', async ({ page }) => {
  await open(page, 390, 'light');
  const on = page.locator('[data-shell-tabs] .shell-tab.on').first();
  expect(await on.evaluate((e) => getComputedStyle(e, '::before').borderRightWidth)).toBe('0px');
});
