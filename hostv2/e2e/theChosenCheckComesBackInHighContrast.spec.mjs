// ─── FORCED COLORS DROPS THE RING, SO THE CHECK COMES BACK (owner 12/28/2026) ─
// Windows high contrast draws no box-shadow. A chosen key with its own mark shows it again; one with none draws one.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { SEEDS } from './compactOptionsSeeds.mjs';

// The check is the family's tick drawn as a CSS mask in the system ink (12/29), so it is measured, not read as a character.
const marks = (el) => el.evaluate((e) => ['::before', '::after'].map((p) => {
  const s = getComputedStyle(e, p);
  return { content: s.content, mask: s.maskImage || s.webkitMaskImage || 'none', width: parseFloat(s.width) || 0, ink: s.backgroundColor };
}).filter((m) => m.content !== 'none' && m.content !== 'normal'));
const check = async (el) => (await marks(el)).some((m) => m.content.includes('✓') || m.mask !== 'none');

const system = (page) => page.evaluate(() => Object.fromEntries(['CanvasText', 'Canvas'].map((n) => {
  const d = document.body.appendChild(document.createElement('div'));
  d.style.cssText = 'forced-color-adjust:none; background-color:' + n;
  const c = getComputedStyle(d).backgroundColor; d.remove(); return [n, c];
})));

// the pixels that change when the mark alone is hidden: enough of them, and a stroke rather than a filled block
async function tickShows(page, el) {
  await page.mouse.move(0, 0); await page.waitForTimeout(400);
  const shot = async () => (await el.screenshot({ animations: 'disabled' })).toString('base64');
  const withIt = await shot();
  // hidden by giving this element a see-through mask token (the app's CSP refuses an injected style tag)
  await el.evaluate((e) => { e.style.setProperty('--neu-gl-tick', 'linear-gradient(transparent, transparent)'); });
  const without = await shot();
  await el.evaluate((e) => { e.style.removeProperty('--neu-gl-tick'); });
  const seen = await page.evaluate(async (two) => {
    const [a, b] = await Promise.all(two.map(async (t) => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(t), (c) => c.charCodeAt(0))], { type: 'image/png' }));
      const g = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); g.drawImage(bmp, 0, 0);
      return g.getImageData(0, 0, bmp.width, bmp.height);
    }));
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < a.data.length; i += 4) {
      if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) < 96) continue;
      const x = (i / 4) % a.width, y = Math.floor(i / 4 / a.width);
      n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { same: a.width === b.width && a.height === b.height, n, box: n ? (x1 - x0 + 1) * (y1 - y0 + 1) : 0 };
  }, [withIt, without]);
  expect(seen.same, 'the two pictures are one size').toBe(true);
  expect(seen.n, 'pixels the tick paints').toBeGreaterThan(8);
  expect(seen.n / seen.box, 'a stroke, not a block').toBeLessThan(0.6);
}

async function expectTheTick(page, el) {
  const drawn = (await marks(el)).filter((m) => m.mask !== 'none');
  expect(drawn.length, 'one masked mark').toBe(1);
  expect(drawn[0].width, 'it has a width').toBeGreaterThan(0);
  const sys = await system(page);
  expect(drawn[0].ink).toBe(sys.CanvasText);
  expect(drawn[0].ink).not.toBe(sys.Canvas);
  await tickShows(page, el);
}

async function open(page, forcedColors) {
  await page.emulateMedia({ forcedColors });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, SEEDS.cancun);
  await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
}

for (const forcedColors of ['none', 'active']) {
  test('a chosen chip with no mark of its own: forced colors ' + forcedColors, async ({ page }) => {
    await open(page, forcedColors);
    await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
    const group = page.locator('[data-traveler="0"] [data-option-group="allergies"]');
    await group.getByRole('button', { name: /^Add\b/ }).click();
    const chip = group.locator('.co-chip').first();
    expect(await check(chip), 'unchosen').toBe(false);
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await check(chip)).toBe(forcedColors === 'active');
    if (forcedColors === 'active') await expectTheTick(page, chip);
    expect(await check(group.locator('.co-chip').nth(1)), 'the unchosen neighbour').toBe(false);
  });
  test('a chosen button that is not a chip: forced colors ' + forcedColors, async ({ page }) => {
    await open(page, forcedColors);
    await openSectionByName(page, 'Calendar'); await page.waitForTimeout(800);
    const key = page.locator('button[data-cal-grid]:not(.chip)');
    await expect(key).toHaveAttribute('aria-pressed', 'false');
    expect(await check(key), 'unchosen').toBe(false);
    await key.click();
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    expect(await check(key)).toBe(forcedColors === 'active');
    if (forcedColors === 'active') await expectTheTick(page, key);
  });
}
