// ─── WHAT'S NEW IN THE DEPTH LOOK (canvas SN1, SN2; ?neu=1) ──────────────────
// Measures, does not eyeball: the version line is left-aligned with a 44px target, "What's new" is underlined ink,
// text is >= 4.5:1 on the page, and the opened list is date / headline / bullets with a hairline between entries.
// Not red-proofed. Run through pwlock.sh.
import { test, expect, openMenuDoor } from './fixtures.mjs';

const boot = async (page) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await page.waitForFunction(() => {
    const s = document.querySelector('.splash');
    if (s && parseFloat(getComputedStyle(s).opacity) > 0.01) return false;
    const a = document.querySelector('.app');
    return !!a && (a.innerText || '').trim().length > 120;
  }, null, { timeout: 20000 });
  const header = page.locator('[aria-label="You and settings"]').first();
  if (await header.count() && await header.isVisible()) await header.click();
  else if (await header.count()) await header.dispatchEvent('click'); // hidden at desktop widths: the same handler
  else await openMenuDoor(page, 'You & settings');
  await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
};

const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

test('SN1: the version line is a quiet, left-aligned 44px line with an underlined What’s new', async ({ page }) => {
  await boot(page);
  const line = page.locator('[data-build-line]');
  const toggle = page.locator('[data-whats-new]');
  await toggle.scrollIntoViewIfNeeded();
  await expect(toggle).toHaveText(/^Version .+ · What’s new$/);
  expect(await line.evaluate((e) => getComputedStyle(e).textAlign)).toMatch(/^(left|start)$/);
  expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
  const link = page.locator('.whats-new-link');
  expect(await link.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
  const page_bg = await page.locator('#sheet-title').evaluate((e) => { let n = e; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; n = n.parentElement; } return 'rgb(30,32,36)'; });
  for (const el of [toggle, link]) {
    const c = await el.evaluate((e) => getComputedStyle(e).color);
    expect(ratio(rgb(c), rgb(page_bg)), 'contrast ' + c + ' on ' + page_bg).toBeGreaterThanOrEqual(4.5);
  }
});

test('SN1: a word space stands before What’s new, the same as the one after Version', async ({ page }) => {
  await boot(page);
  const toggle = page.locator('[data-whats-new]');
  await toggle.scrollIntoViewIfNeeded();
  // The toggle is a flex box, which drops the space that ends the text before the link: measured from the drawn glyphs.
  const { before, after } = await toggle.evaluate((b) => {
    const [label, sep] = b.childNodes; const r = document.createRange();  // "Version …", then " · ", then the link
    const box = (node, i) => { r.setStart(node, i); r.setEnd(node, i + 1); return r.getBoundingClientRect(); };
    const sp = label.data.indexOf(' '); const dot = sep.data.indexOf('·');
    return { before: box(label, sp + 1).left - box(label, sp - 1).right, after: b.querySelector('.whats-new-link').getBoundingClientRect().left - box(sep, dot).right };
  });
  expect(before).toBeGreaterThan(0);
  expect(after, 'gap before What’s new').toBeGreaterThanOrEqual(before - 0.5);
});

test('SN2: opened, the list is date / headline / bullets, hairlines between entries, nothing overflows', async ({ page }) => {
  await boot(page);
  const toggle = page.locator('[data-whats-new]');
  await toggle.scrollIntoViewIfNeeded();
  await toggle.click();
  const list = page.locator('[data-whats-new-list]');
  await expect(list).toBeVisible();
  const entries = list.locator('.whats-new-entry');
  expect(await entries.count()).toBeGreaterThan(1);
  await expect(entries.first().locator('.grounding')).toHaveText(/\w{3} \d{1,2}, \d{4}/);
  await expect(entries.first().locator('h3')).not.toBeEmpty();
  expect(await entries.first().locator('li').count()).toBeGreaterThan(0);
  expect(await entries.nth(1).evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth))).toBeGreaterThanOrEqual(1);
  expect(await entries.first().evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth))).toBe(0);
  const h = await entries.first().locator('h3').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(h).toBeGreaterThanOrEqual(15);
  const box = await list.boundingBox();
  const vw = page.viewportSize().width;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vw + 0.5);
  await expect(page.locator('#sheet-title')).toHaveText('You & settings');
});
