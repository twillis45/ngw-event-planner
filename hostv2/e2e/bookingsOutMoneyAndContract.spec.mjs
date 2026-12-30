// Review round 2 (12/30/2026): the contract step had no control to finish it, and "13 bookings" ran into the
// The well / Line by line switch at 1440 and up. Made-up wedding only.
import { test, expect, settled, dateIn, openSectionByName, openVendorCards } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const W = (vendors = []) => ({ id: 'bo', name: 'Sam & Lee Wedding', type: 'Wedding', date: dateIn(200), startTime: '4:00 PM', guestMode: 'count', guestEstimate: 120, guestCount: 120, guestCountSource: 'host', venue: 'Willow Barn', location: 'Richmond, VA', totalBudget: 30000, guests: [], budget: [], timeline: [], vendors });
const boot = async (page, plan, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
};

test('Mark contract signed finishes the step', async ({ page }) => {
  await boot(page, W([{ id: 'v1', name: 'DJ Ray', category: 'DJ', status: 'Booked', cost: 2000, contractFileName: 'ray.pdf' }]), [390, 844]);
  await openVendorCards(page);
  await page.locator('.vcard[data-vid="v1"]:visible .vc-name').first().click();
  const card = page.locator('.vcard[data-vid="v1"]:visible').first();
  await expect(card.locator('[data-vnext]')).toContainText('Get DJ Ray’s contract signed.');
  // The card opens on Paperwork, where the step's own tab is.
  await card.getByRole('button', { name: 'Mark contract signed' }).click();
  // She stays where she tapped: the row she changed is still in front of her.
  await expect(card.locator('#v-contract-v1')).toBeVisible();
  await expect(card.locator('#v-contract-v1')).toContainText('signed contract');
  await expect(card).not.toContainText('Get DJ Ray’s contract signed.');
  await expect(card.getByRole('button', { name: 'Mark contract signed' })).toHaveCount(0);
});

for (const [w, h] of [[1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]) {
  test(`the bookings headline clears the view switch at ${w}`, async ({ page }) => {
    await boot(page, W(), [w, h]);
    await openSectionByName(page, 'Your money');
    await expect(page.locator('[data-money-views]')).toBeVisible();
    const gap = await page.evaluate(() => {
      const v = document.querySelector('[data-money-views]').getBoundingClientRect();
      const fig = [...document.querySelectorAll('.neu-vp-fig')].find((e) => /bookings/.test(e.textContent));
      const r = document.createRange(); r.selectNodeContents(fig); const t = r.getBoundingClientRect();
      return Math.max(v.left - t.right, t.left - v.right, v.top - t.bottom, t.top - v.bottom);
    });
    expect(gap).toBeGreaterThanOrEqual(TOK.space.gap);
  });
}

for (const [w, h] of [[360, 780], [390, 844]]) {
  test(`every label and figure on the money sheet fits its box at ${w}`, async ({ page }) => {
    await boot(page, W(), [w, h]);
    await openSectionByName(page, 'Your money');
    await page.locator('[data-how]:visible').first().click();
    await expect(page.locator('.neu-mh-cell small').first()).toBeVisible();
    await expect(page.locator('.neu-mh-cell b')).toHaveText(['$30,000', /^\$[\d,]+$/, /^\d+ bookings$/]);
    // Cut words run past their cell, whether they are clipped or not; a box pushed past its card is cut the same way.
    const cut = await page.evaluate(() => {
      const out = [...document.querySelectorAll('.neu-mh-cell small, .neu-mh-cell b')].filter((e) => {
        const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect();
        const c = e.closest('.neu-mh-cell'); const b = c.getBoundingClientRect(); const s = getComputedStyle(c);
        return t.right > b.right - parseFloat(s.paddingRight) + 0.5 || t.left < b.left + parseFloat(s.paddingLeft) - 0.5;
      }).map((e) => e.textContent);
      const card = document.querySelector('.neu-mh'); const s = getComputedStyle(card);
      const last = [...card.querySelectorAll('.neu-mh-cell')].pop().getBoundingClientRect().right;
      if (last > card.getBoundingClientRect().right - parseFloat(s.paddingRight) + 0.5) out.push('the cells pass the card');
      return out;
    });
    expect(cut).toEqual([]);
    await expect(page.locator('.neu-mh-cell small').first()).toHaveCSS('font-size', TOK.type.note + 'px');
    // A figure is one amount: it never breaks inside its digits.
    const broken = await page.locator('.neu-mh-cell b').evaluateAll((els) => els.filter((e) => e.textContent.split(/\s+/).some((word) => {
      const node = e.firstChild; const i = node.textContent.indexOf(word); const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + word.length);
      return r.getClientRects().length > 1;
    })).map((e) => e.textContent));
    expect(broken).toEqual([]);
  });
}

test('the inside-budget trim bar wears a round green dot at 360', async ({ page }) => {
  await boot(page, W(), [360, 780]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&open=trim');
  await settled(page);
  const bar = page.locator('.sheet').last().locator('[data-trim-gap="inside"]');
  await expect(bar.locator('b')).toHaveText('Your list is inside your budget');
  const dot = await bar.locator('b').evaluate((b) => {
    const s = getComputedStyle(b, '::before'); const i = document.createElement('i'); b.appendChild(i);
    const token = (name) => { i.style.color = `var(${name})`; return getComputedStyle(i).color; };
    const out = { w: s.width, h: s.height, radius: s.borderRadius, fill: s.backgroundColor, done: token('--neu-dot-done') };
    i.remove(); return out;
  });
  expect(dot.w).toBe(dot.h);
  expect(dot.radius).toBe('50%');
  expect(dot.fill).toBe(dot.done);
});

test('the over-budget trim bar keeps its round amber dot at 360', async ({ page }) => {
  await boot(page, { ...W(), totalBudget: 60 }, [360, 780]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&open=trim');
  await settled(page);
  const bar = page.locator('.sheet').last().locator('[data-trim-gap="over"]');
  const dot = await bar.locator('b').evaluate((b) => {
    const s = getComputedStyle(b, '::before'); const i = document.createElement('i'); b.appendChild(i);
    i.style.color = 'var(--neu-dot-needs)';
    const out = { w: s.width, h: s.height, fill: s.backgroundColor, needs: getComputedStyle(i).color };
    i.remove(); return out;
  });
  expect(dot.w).toBe(dot.h);
  expect(dot.fill).toBe(dot.needs);
});
