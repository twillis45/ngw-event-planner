// The opened line's chain, top to bottom: the amount (the one input), the portion meter, ONE price line with its source tag.
// Depth look only (?neu=1). Measured by bounding boxes and by the stored event, not by eye.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'price-chain', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const open = async (page, name = 'Chicken wings') => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').getByRole('button', { name: new RegExp('^Open ' + name) }).first().click();
  const item = page.locator('[data-shop-item-sheet]');
  const qty = Number(((await item.locator('[data-qty-edit]').innerText()).trim().match(/^([\d.]+)/) || [])[1]);
  return { item, qty };
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {});
const changeAmount = async (item, to) => { await item.locator('[data-qty-edit]').click(); const b = item.locator('.ni-qty-edit input'); await b.fill(String(to)); await b.press('Enter'); };
const useFound = async (item, v) => { const f = item.locator('[data-store-found]'); await f.scrollIntoViewIfNeeded(); await f.locator('input[name="found"]').fill(v); await f.locator('input[name="found"]').press('Enter'); };
const payTotal = async (item, v) => { const p = item.getByLabel(/^What you paid for/); await p.scrollIntoViewIfNeeded(); await p.fill(v); await p.blur(); };

test('the chain runs amount, then meter, then ONE price line; the editable part is a 44px target', async ({ page }) => {
  const { item } = await open(page);
  const y = await item.evaluate((el) => ['[data-ni-amount]', '[data-ni-meter]', '[data-ni-price]'].map((s) => { const n = el.querySelector(s); return n ? Math.round(n.getBoundingClientRect().top + scrollY) : null; }));
  expect(y.every((v) => v !== null), 'all three are drawn: ' + y).toBe(true);
  expect(y[0]).toBeLessThan(y[1]); expect(y[1]).toBeLessThan(y[2]);
  await expect(item.locator('[data-ni-price]')).toHaveCount(1);
  await expect(item.locator('[data-ni-price]')).toHaveAttribute('data-ni-price-src', 'estimate');
  expect((await item.locator('[data-ni-price] .ni-price-edit').boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(item.locator('[data-ni-price-line]')).not.toContainText(' a lb');   // an estimate says no per-pound figure
});

test('a price found: "$4.50 a lb × N lb = $total", tagged found; changing the amount, the total follows', async ({ page }) => {
  const { item, qty } = await open(page);
  await useFound(item, '$4.50');
  const price = item.locator('[data-ni-price]');
  await expect(price).toHaveAttribute('data-ni-price-src', 'found');
  await expect(price.locator('[data-ni-price-line]')).toHaveText(`$4.50 a lb × ${qty} lb = $${Math.round(4.5 * qty)}`);
  await expect(price.locator('[data-ni-price-tag]')).toHaveText('found');
  await changeAmount(item, qty + 6);
  await expect(price.locator('[data-ni-price-line]')).toHaveText(`$4.50 a lb × ${qty + 6} lb = $${Math.round(4.5 * (qty + 6))}`);
});

test('the meter never shows money, and a price never moves it; only the amount does', async ({ page }) => {
  const { item, qty } = await open(page);
  const fill = () => item.locator('.ni-meter-fill').evaluate((el) => el.style.width);
  const before = await fill();
  expect(await item.locator('[data-ni-meter]').innerText()).not.toMatch(/\$/);
  await useFound(item, '9');
  expect(await fill(), 'a price leaves the fill alone').toBe(before);
  await payTotal(item, '80');
  expect(await fill(), 'what was paid leaves the fill alone').toBe(before);
  expect(await item.locator('[data-ni-meter]').innerText()).not.toMatch(/\$/);
  await changeAmount(item, Math.max(1, Math.floor(qty / 2)));   // above the aim the fill is capped, so a smaller amount is what visibly moves it
  expect(await fill(), 'the amount moves the fill').not.toBe(before);
});

test('once paid: the paid total is counted, the per-pound price is derived ("about"), the found price box is gone', async ({ page }) => {
  const { item, qty } = await open(page);
  await useFound(item, '4.50');
  await payTotal(item, '50');
  await expect.poll(async () => (await stored(page)).foodReal && Object.values((await stored(page)).foodLocked || {})[0]).toBe(50);
  const price = item.locator('[data-ni-price]');
  await expect(price).toHaveAttribute('data-ni-price-src', 'paid');
  // Owner 12/29/2026 ("Are these 2 the same?"): once paid the box is the figure; no price line repeats it.
  await expect(price.locator('[data-ni-price-line], [data-ni-price-tag]')).toHaveCount(0);
  await expect(price.locator('[data-ni-price-per]')).toHaveText(`about $${(50 / qty).toFixed(2)} a lb`);
  await expect(item.locator('[data-store-found]')).toHaveCount(0);        // the per-unit price is not editable once paid
  await expect(item.getByLabel(/^What you paid for/)).toBeVisible();      // the paid total is
});

test('after paying, a new amount does not rescale the paid figure, and the line says the amount no longer matches', async ({ page }) => {
  const { item, qty } = await open(page);
  await payTotal(item, '50');
  await expect.poll(async () => Object.values((await stored(page)).foodLocked || {})[0]).toBe(50);
  await changeAmount(item, qty + 6);
  await page.waitForTimeout(400);
  expect(Object.values((await stored(page)).foodLocked || {})[0]).toBe(50);
  const price = item.locator('[data-ni-price]');
  await expect(price.locator('[data-ni-price-line], [data-ni-price-per]')).toHaveCount(0);
  await expect(price.locator('[data-ni-price-note]:not([data-ni-price-per])')).toHaveText('The amount no longer matches what was paid.');
  await changeAmount(item, qty);
  await expect(price.locator('[data-ni-price-note]:not([data-ni-price-per])')).toHaveCount(0);
});

for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
  test(`the price line fits the sheet at ${w}px, found and paid, with no overflow`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const { item, qty } = await open(page);
    const fits = async (what) => {
      const r = await item.evaluate((el) => { const sheet = el.closest('.sheet') || el; const s = sheet.getBoundingClientRect(); const p = el.querySelector('[data-ni-price]'); const b = p.getBoundingClientRect(); const e = p.querySelector('.ni-price-edit') || el.querySelector('.fo-paid');   // once paid, the box is the figure
        return { l: Math.round(b.left - s.left), r: Math.round(s.right - b.right), scroll: e.scrollWidth - e.clientWidth, h: Math.round(e.getBoundingClientRect().height), page: document.documentElement.scrollWidth - innerWidth }; });
      console.log('MEASURE-PRICE ' + w + ' ' + what + ' ' + JSON.stringify(r));
      expect(r.l, what).toBeGreaterThanOrEqual(0); expect(r.r, what).toBeGreaterThanOrEqual(0); expect(r.scroll, what).toBeLessThanOrEqual(0); expect(r.h, what).toBeGreaterThanOrEqual(44); expect(r.page, what).toBeLessThanOrEqual(0);
    };
    await fits('estimate');
    await useFound(item, '4.50'); await fits('found');
    await payTotal(item, '50'); await changeAmount(item, qty + 6); await fits('paid, amount changed');
  });
}

test('a line with no weight unit says no per-pound figure, whatever the price', async ({ page }) => {
  await open(page);
  const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
  await page.locator('[data-shop-item-sheet]').getByRole('button', { name: /^Done|Close|Back/ }).first().click().catch(() => {});
  const names = await sheet.locator('[data-food-row] .f-name').allInnerTexts();
  let checked = 0;
  for (const n of names) {
    await sheet.getByRole('button', { name: new RegExp('^Open ' + n.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click();
    const item = page.locator('[data-shop-item-sheet]');
    const unit = ((await item.locator('[data-qty-edit]').count()) ? (await item.locator('[data-qty-edit]').innerText()) : '').trim().split(/\s+/)[1] || '';
    if (unit && !/^(lbs?|oz|kg|g)$/.test(unit) && (await item.locator('[data-store-found]').count())) {
      await useFound(item, '3');
      await expect(item.locator('[data-ni-price-line]')).not.toContainText(' a ');
      checked++; break;
    }
    await item.getByRole('button', { name: /^Done|Close|Back/ }).first().click().catch(() => {});
  }
  expect(checked, 'the plan has a line sold by something other than weight').toBe(1);
});

// ── Re-score 12/13: false arithmetic, a drifting found price, one per-guest figure, no zero amount ──
const lineOf = (item) => item.locator('[data-ni-price-line]');
const parse = (t) => { const m = t.match(/^\$([\d.]+) a lb × ([\d.]+) lb = \$([\d.]+)$/); return m ? { per: Number(m[1]), q: Number(m[2]), total: Number(m[3]) } : null; };
test('the line never prints a product that is not the product: $4.99 x 3 lb is $14.97, $4.50 x 7 lb is $31.50 (and 20 more pairs are true to half a cent)', async ({ page }) => {
  const { item } = await open(page);
  await changeAmount(item, 3); await useFound(item, '4.99');
  await expect(lineOf(item)).toHaveText('$4.99 a lb × 3 lb = $14.97');
  await changeAmount(item, 7); await useFound(item, '4.50');
  await expect(lineOf(item)).toHaveText('$4.50 a lb × 7 lb = $31.50');
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (let i = 0; i < 20; i++) {
    const per = (Math.round((0.5 + rnd() * 20) * 100) / 100).toFixed(2); const q = Math.round(1 + rnd() * 30);
    await changeAmount(item, q); await useFound(item, per);
    await expect(lineOf(item)).toContainText('= $');
    const p = parse((await lineOf(item).innerText()).trim());
    expect(p, 'the line parses').toBeTruthy();
    expect(Math.abs(p.per * p.q - p.total), `${per} x ${q}`).toBeLessThan(0.005 + 1e-9);
  }
});
test('a found price survives changing the amount and changing it back: the same line, the same tag', async ({ page }) => {
  const { item, qty } = await open(page);
  await useFound(item, '4.50');
  const price = item.locator('[data-ni-price]');
  const first = (await lineOf(item).innerText()).trim();
  await changeAmount(item, 7);
  await expect(lineOf(item)).toHaveText('$4.50 a lb × 7 lb = $31.50');
  await changeAmount(item, qty);
  await expect(lineOf(item)).toHaveText(first);
  await expect(price).toHaveAttribute('data-ni-price-src', 'found');
});
test('the opened line has ONE source of per-guest figures (the meter sentence) and ONE head count, the planned 12', async ({ page }) => {
  const { item } = await open(page);
  await expect(item.locator('[data-ni-of]')).toHaveCount(0);
  const t = await item.locator('[data-ni-amount], [data-ni-meter]').allInnerTexts();
  const all = t.join(' ');
  const outside = (await item.locator('[data-ni-amount]').innerText()) + ' ' + ((await item.locator('[data-ni-meter]').innerText()).replace(await item.locator('[data-ni-meter-line]').innerText(), ''));
  expect(outside, 'no per-guest figure outside the meter sentence').not.toMatch(/guest/);
  expect([...all.matchAll(/(\d+) guests/g)].map((m) => m[1]).concat([...all.matchAll(/for (\d+)/g)].map((m) => m[1]))).toEqual(['12']);
});
test('an amount of 0 is refused with a reason, and the amount stays', async ({ page }) => {
  const { item, qty } = await open(page);
  await changeAmount(item, 0);
  // the toast AND the live region (announce() fills it 60 ms after the toast) both carry these words: scope to the toast
  await expect(page.locator('.toast', { hasText: 'An amount of 0 isn’t kept. To drop this line, use Skip.' })).toBeVisible();
  await expect(item.locator('[data-qty-edit]')).toContainText(String(qty));
  expect(((await stored(page)).foodQty || {})).toEqual({});
});
