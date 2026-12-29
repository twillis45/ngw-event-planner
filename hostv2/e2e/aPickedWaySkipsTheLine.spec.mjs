// ─── PICKING A WAY BACK SKIPS THE LINE (owner 12/29 "skip it with undo") ─────────────────────────────────────
// A way that is a shopping-list line writes foodSkip (the list's own skip), stays on screen pressed, offers Undo,
// restores on a second tap, and the tally says "back under" only when the plan's expected total is. Made-up plan.
// Red-proofed: see the commit message.
import { test, expect, settled, quietDateIn, openSectionByName } from './fixtures.mjs';

const PLAN = { id: 'e2e-way', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 150,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

const seed = async (page, plan, vp) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
  await openSectionByName(page, 'Your money'); await page.waitForTimeout(800);
};
const skips = (page) => page.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].foodSkip) || {}));
const figures = async (page) => {
  const t = await page.locator('[data-money-wq]').getAttribute('aria-label');
  const n = (re) => Number(t.match(re)[1].replace(/,/g, ''));
  return { budget: n(/budget \$([\d,]+)/), expected: n(/; \$([\d,]+) expected/) };
};
const tallyIsTrue = async (page) => {
  const { budget, expected } = await figures(page);
  const text = await page.locator('[data-money-tally]').innerText();
  if (expected > budget) expect(text).toContain('still $' + (expected - budget).toLocaleString('en-US') + ' over');
  else expect(text).toContain('back under your budget');
};
const LINE = '[data-money-wayscol], [data-money-ways]';

for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test.describe('at ' + vp.width, () => {
    test('a list way skips the line, stays pressed, and Undo and a second tap both restore it', async ({ page }) => {
      await seed(page, PLAN, vp);
      const way = page.locator(LINE).first().locator('.neu-wq-way[data-way^="food-"], .neu-wq-way[data-way^="supply-"]').first();
      const id = await way.getAttribute('data-way');
      const item = id.replace(/^(food|supply)-/, '');
      const key = page.locator('.neu-wq-way[data-way="' + id + '"]');
      const before = await figures(page);
      await way.scrollIntoViewIfNeeded(); await way.click();
      await expect.poll(() => skips(page)).toEqual([item]);
      await expect(key).toHaveAttribute('aria-pressed', 'true');
      // the part page draws the shell's saved line, with its Undo (the app's one pattern)
      await expect(page.locator('[data-done][role="status"]')).toContainText('skipped and out of the total');
      expect((await figures(page)).expected).toBeLessThan(before.expected);
      await tallyIsTrue(page);
      await page.locator('[data-done][role="status"] button', { hasText: 'Undo' }).click();
      await expect.poll(() => skips(page)).toEqual([]);
      await expect(key).toHaveAttribute('aria-pressed', 'false');
      expect((await figures(page)).expected).toBe(before.expected);
      await key.click();
      await expect(key).toHaveAttribute('aria-pressed', 'true');
      await key.click();
      await expect.poll(() => skips(page)).toEqual([]);
      await expect(key).toHaveAttribute('aria-pressed', 'false');
    });

    test('a vendor way is not a pick: it skips nothing and opens the vendor', async ({ page }) => {
      await seed(page, PLAN, vp);
      const key = page.locator(LINE).first().locator('.neu-wq-way[data-way^="vendor-"]').first();
      await expect(key).not.toHaveAttribute('aria-pressed', /.*/);
      await key.scrollIntoViewIfNeeded(); await key.click();
      await expect(page.locator('[data-vaction="send-details"]')).toContainText('Sam Example Photo');
      expect(await skips(page)).toEqual([]);
    });
  });
}

test('one skip that brings the plan inside its budget says so, and only then', async ({ page }) => {
  const vp = { width: 390, height: 844 };
  await seed(page, PLAN, vp);
  const { expected } = await figures(page);
  // a budget one dollar under what is expected: any priced line clears it
  await page.evaluate((b) => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); l[0].totalBudget = b; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l)); }, expected - 1);
  await page.reload(); await settled(page); await openSectionByName(page, 'Your money'); await page.waitForTimeout(800);
  const way = page.locator(LINE).first().locator('.neu-wq-way[data-way^="food-"], .neu-wq-way[data-way^="supply-"]').first();
  const id = await way.getAttribute('data-way');
  await way.scrollIntoViewIfNeeded(); await way.click();
  await expect(page.locator('[data-money-tally]')).toContainText('back under your budget');
  await expect(page.locator('.neu-wq-way[data-way="' + id + '"]')).toHaveAttribute('aria-pressed', 'true');
  await tallyIsTrue(page);
});

test('the money sheet’s rows are the same pick: skip, pressed, back again', async ({ page }) => {
  await seed(page, PLAN, { width: 390, height: 844 });
  await page.goto('?elegant=1&parts=old&neu=1'); await settled(page); await openSectionByName(page, 'Your money'); await page.waitForTimeout(800);
  const row = page.locator('[data-neu-cuts] [data-neu-cut^="food-"], [data-neu-cuts] [data-neu-cut^="supply-"]').first();
  const id = await row.getAttribute('data-neu-cut');
  const key = page.locator('[data-neu-cut="' + id + '"] .neu-cut-pick');
  await key.scrollIntoViewIfNeeded(); await key.click();
  await expect.poll(() => skips(page)).toEqual([id.replace(/^(food|supply)-/, '')]);
  await expect(key).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-neu-cut-run]')).toContainText('Picked: −$');
  await key.click();
  await expect.poll(() => skips(page)).toEqual([]);
});
