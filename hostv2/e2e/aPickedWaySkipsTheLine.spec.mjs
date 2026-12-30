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
  if (expected > budget) expect(text).toContain('now $' + (expected - budget).toLocaleString('en-US') + ' over');
  else expect(text).toContain('back under your budget');
};
const LINE = '[data-money-wayscol], [data-money-ways]';
// inside the window as it stands, on top, and over neither Back nor the page title: nothing here scrolls (a click would)
const seenNow = (loc) => loc.evaluate((el) => {
  const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.top >= 0 && r.bottom <= innerHeight)) return 'outside the window: ' + Math.round(r.top);
  const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (at !== el && !el.contains(at)) return 'covered';
  const line = el.closest('[data-done]').getBoundingClientRect();
  for (const s of document.querySelectorAll('[data-part-back], .ltrow h1.lt')) { const b = s.getBoundingClientRect();
    if (b.height && b.bottom > 0 && b.top < innerHeight && b.left < line.right && b.right > line.left && b.top < line.bottom - 1 && b.bottom > line.top + 1) return 'the line is over ' + (s.textContent || '').trim(); }
  return 'seen';
});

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
      // the key now says what happened to the line, not what would (owner's wording, 12/29); the amount stands
      await expect(key.locator('.neu-wq-wt')).toContainText(/^Skipped ".+"\s*Off your list and out of the total\. Tap to bring it back\.$/);
      await expect(key.locator('b')).toHaveText(/^−\$[\d,]+$/);
      await expect(page.locator('[data-money-tally]')).toHaveText(/^Skipped: −\$[\d,]+ · now \$[\d,]+ over$/);
      // the part page draws the shell's saved line, with its Undo (the app's one pattern)
      await expect(page.locator('[data-done][role="status"]')).toContainText('skipped and out of the total');
      expect((await figures(page)).expected).toBeLessThan(before.expected);
      await tallyIsTrue(page);
      const undo = page.locator('[data-done][role="status"] button', { hasText: 'Undo' });
      await expect.poll(() => seenNow(undo), { message: 'the Undo is on screen where she tapped' }).toBe('seen');
      await undo.click();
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
      // a key that opens a page wears the page's arrow and no pick light; a key that picks, the light and no arrow
      const looks = await page.locator(LINE).first().locator('.neu-wq-way').evaluateAll((els) => els.map((e) => [e.hasAttribute('aria-pressed'), !!e.querySelector('.neu-wq-wled'), !!e.querySelector('.neu-wr-chev')]));
      expect(looks.filter(([picks]) => picks).length).toBeGreaterThan(0);
      for (const [picks, light, arrow] of looks) expect([picks, light, arrow]).toEqual([picks, picks, !picks]);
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
  await expect(key.locator('.neu-cut-t')).toHaveText(/^Skipped ".+"$/);
  await expect(key.locator('.neu-cut-why')).toHaveText('Off your list and out of the total. Tap to bring it back.');
  await expect(page.locator('[data-neu-cut-run]')).toHaveText(/^Skipped: −\$[\d,]+ · (now about \$[\d,]+ over|back under your budget)$/);
  await key.click();
  await expect.poll(() => skips(page)).toEqual([]);
});

// The saved line is pinned on every part page, not Money alone. Money's is real (above); here a line of the page's own shape is placed and the page scrolled to its end.
for (const [door, part] of [[/The spread|Food/, 'food'], [/Venue/, 'venue'], [/Your money/, 'money'], ['Date & time', 'date']]) {
  test('the saved line stays on screen down the ' + part + ' page (phone)', async ({ page }) => {
    await seed(page, PLAN, { width: 390, height: 640 });
    await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
    // the phone's door to the date is Your plan's own Date & time row
    if (part === 'date') { await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await page.locator('[data-your-plan] [data-yp-part="datetime"]').click(); }
    else await openSectionByName(page, door, { settle: 700 });
    const kit = page.locator('[data-parts-kit="' + part + '"]'); await expect(kit).toBeVisible();
    const moved = await kit.locator('.partpage').evaluate((p) => {
      const line = document.createElement('p'); line.className = 'done'; line.setAttribute('data-done', ''); line.innerHTML = 'Test line saved. <button class="link">Undo</button>';
      p.insertBefore(line, p.firstElementChild);
      const tail = document.createElement('div'); tail.style.cssText = 'flex:none;height:1600px;order:99'; p.appendChild(tail);   // every page long enough to carry the line off
      let s = p; while (s && !(s.scrollHeight > s.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      const sc = s || document.scrollingElement; sc.scrollTop = sc.scrollHeight; return sc.scrollTop;
    });
    expect(moved, 'the page is long enough to scroll').toBeGreaterThan(0);
    // unpinned, the line really is off the screen here: otherwise this proves nothing
    const loose = await kit.locator('.partpage > [data-done]').evaluate((el) => { el.style.position = 'static'; const b = el.getBoundingClientRect().bottom; el.style.position = ''; return b; });
    expect(loose, 'unpinned, the line is above the window').toBeLessThanOrEqual(0);
    await expect.poll(() => seenNow(kit.locator('[data-done] button'))).toBe('seen');
  });
}

test('the money sheet says what a skip does, only when a row can be skipped', async ({ page }) => {
  await seed(page, PLAN, { width: 390, height: 844 });
  await page.goto('?elegant=1&parts=old&neu=1'); await settled(page); await openSectionByName(page, 'Your money'); await page.waitForTimeout(800);
  await expect(page.locator('div[data-neu-cuts]')).toContainText('Savings are estimates from your plan. Skipping an item takes it off your list. Tap it again to bring it back.');
});
