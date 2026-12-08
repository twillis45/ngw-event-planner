// ─── THE KIT'S INVITE PAGE FITS ITS PANE (Guests path audit, 12/3/2026) ─────
// On the audit's plan (src/lib/__tests__/fixtures/guestsAuditSeed.json):
//   F-20 at 1194x834: the late-guest sentence ("Casey Morgan, Jamie Fox and 2
//        more were added …") sat in .action, which a tablet pins into the
//        pane's top bar, so the sentence ran across the bar beside the title.
//        The bar carries the button alone; the sentence sits in the page,
//        under the title, overlapping neither.
//   F-22 at 390: the voice row (As written · Tighter · Warmer · Playful ·
//        Formal) clipped "Formal" at the right edge. Every choice is whole.
// Read from this browser only; nothing is sent.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
import { PART_NAME } from './partNames.mjs';

const SEED = JSON.parse(fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/guestsAuditSeed.json', import.meta.url), 'utf8'));

const openInvite = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, SEED.plan);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click();
  await expect(page.locator('[data-guests-kit] [data-open-send]')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('F-20 at 1194: the bar holds the button; the late-guest sentence sits under the title', async ({ page }) => {
  await openInvite(page, [1194, 834]);
  const r = await page.evaluate(() => {
    const kit = document.querySelector('[data-guests-kit]');
    const box = (el) => { const x = el.getBoundingClientRect(); return { left: x.left, right: x.right, top: x.top, bottom: x.bottom }; };
    const line = kit.querySelector('[data-late-guests]');
    const view = kit.querySelector('.view');
    const barBottom = view.getBoundingClientRect().top + parseFloat(getComputedStyle(view).borderTopWidth);
    const title = [...kit.querySelectorAll('h1, .lt, .bigtitle, [data-page-title]')].find((e) => e.offsetParent && /Your invite/.test(e.textContent));
    return { line: box(line), inAction: !!line.closest('.action'), barBottom, title: title ? box(title) : null, button: box(kit.querySelector('[data-open-send]')) };
  });
  expect(r.inAction, 'the sentence is in the page, not the bar').toBe(false);
  expect(r.line.top, JSON.stringify(r)).toBeGreaterThanOrEqual(r.barBottom - 1);
  expect(overlap(r.line, r.button), 'clear of the button').toBe(false);
  if (r.title) expect(overlap(r.line, r.title), 'clear of the title').toBe(false);
});

test('F-22 at 390: every voice choice is whole on screen', async ({ page }) => {
  await openInvite(page, [390, 844]);
  // The voices are on Message now (renders frame 4a, 12/4/2026).
  await page.locator('[data-guests-kit="invite"] [data-invite-row="message"]').click();
  // MIGRATED (renders frame r2-5, 12/4/2026): the voice row became a swipe
  // card whose tap path is "Style: As written ⌄". Every choice is still whole
  // on screen: the Style button, the arrows and each item of its open menu.
  const msg = page.locator('[data-guests-kit="invite-message"]');
  await msg.locator('[data-style-menu]').scrollIntoViewIfNeeded();
  await msg.locator('[data-style-menu]').click();
  await expect(page.getByRole('menu', { name: 'Style' })).toBeVisible();
  const r = await msg.evaluate((kit) => [...kit.querySelectorAll('[data-style-menu], .lk-arrow, [role="menuitemradio"]')].map((b) => {
    const x = b.getBoundingClientRect();
    return { t: b.textContent.replace('✓', '').trim(), item: b.getAttribute('role') === 'menuitemradio', whole: x.left >= -1 && x.right <= innerWidth + 1 && b.scrollWidth <= b.clientWidth + 1 };
  }));
  expect(r.filter((x) => x.item).map((x) => x.t)).toEqual(['As written', 'Tighter', 'Warmer', 'Playful', 'Formal']);
  expect(r.filter((x) => !x.whole).map((x) => x.t), 'clipped').toEqual([]);
});
