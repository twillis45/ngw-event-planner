// ─── WHO'S GOING ON A TRIP FOR TWO (owner 12/13/2026) ───
// Two travelers with what each needs; no guest list, invite or headcount; allergies and diets are two lists that reach the food plan.
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName, turnTo } from './fixtures.mjs';

const TRIP = { id: 'c-pair', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

for (const [tag, w, h] of [['phone', 390, 844], ['desktop', 1440, 900]]) {
  test('a trip for two: Who\'s going holds the two travelers and what each needs: ' + tag, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
    const pt = page.locator('[data-pair-travelers]');
    await expect(pt).toBeVisible();
    await expect(pt.locator('[data-traveler]')).toHaveCount(2);
    // no party wording on this page
    const text = await pt.innerText();
    expect(text).not.toMatch(/Can guests bring|Planning for|invite|RSVP|headcount/i);
    // fill the first traveler: a name, two allergies, a diet
    const first = pt.locator('[data-traveler="0"]');
    await first.getByLabel(/Name as it is on their ID/).fill('Sam Lee'); await first.getByLabel(/Name as it is on their ID/).blur();
    // allergies and diets are one row and a key each (CompactOptions); the key opens the list
    await first.getByRole('button', { name: /^Add allergies/ }).click();
    await first.getByRole('button', { name: 'Nut allergy', pressed: false }).click();
    await first.getByRole('button', { name: 'Shellfish' }).click();
    await first.getByRole('button', { name: /^Add diets/ }).click();
    await first.getByRole('button', { name: 'Vegetarian' }).click();
    await expect(first.getByRole('button', { name: 'Nut allergy' })).toHaveAttribute('aria-pressed', 'true');
    await expect(first.getByRole('button', { name: 'Shellfish' })).toHaveAttribute('aria-pressed', 'true');
    // saved, and written to the food plan's own answers, apart
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-pair'));
    expect(ev.travelers[0]).toMatchObject({ name: 'Sam Lee', allergies: ['Nut allergy', 'Shellfish'], diets: ['Vegetarian'] });
    expect(ev.foodChoices.allergies).toEqual(['Nut allergy', 'Shellfish']);
    expect(ev.foodChoices.dietary).toEqual(['Vegetarian']);
    // abroad: the second name is still missing, so the page says so, and never asks for a number
    await expect(pt.locator('[data-traveler-gaps]')).toContainText('name as it is on their passport');
    expect(await pt.innerText()).not.toMatch(/passport number|ID number/i);
    // the plates sit inside the screen, not against its edge (the walk caught them flush at 390)
    const pb = await first.boundingBox();
    expect(pb.x).toBeGreaterThanOrEqual(14);
    expect(pb.x + pb.width).toBeLessThanOrEqual(w - 14);
    // tap targets
    const box = await first.getByRole('button', { name: 'Vegan' }).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
}

// ─── THE PAGE SCROLLS TO THE SECOND TRAVELER (owner 12/14/2026: "cant scroll to 2nd name") ───
// PairTravelers sat straight inside .gk-app with no .view, so the kit's overflow:hidden layer clipped it and nothing scrolled (page
// 2068px in an 844px frame, the second traveler's last field at y=1982). Every size, both looks, a real wheel or touch scroll.
const SIZES = [['phone 390x844', 390, 844, true], ['phone 360x780', 360, 780, true], ['ipad portrait 820x1180', 820, 1180, true],
  ['ipad landscape 1180x820', 1180, 820, true], ['desktop 1440x900', 1440, 900, false]];

async function openPair(browser, w, h, touch, query) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < 600 });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, TRIP);
  await page.goto('./' + query); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
  await expect(page.locator('[data-pair-travelers]')).toBeVisible();
  return { ctx, page };
}

// Scroll the way the device does: a wheel on a desktop, a touch swipe (CDP) on a phone or iPad; until the page stops moving.
async function scrollDown(page, ctx, touch, w, h) {
  const x = Math.round(w / 2), y = Math.round(h / 2);
  const cdp = touch ? await ctx.newCDPSession(page) : null;
  const at = () => page.evaluate(() => [...document.querySelectorAll('*')].reduce((n, e) => n + e.scrollTop, 0));
  let last = -1;
  for (let i = 0; i < 6; i++) {
    if (touch) await cdp.send('Input.synthesizeScrollGesture', { x, y, yDistance: -1500, gestureSourceType: 'touch', speed: 3000 });
    else { await page.mouse.move(x, y); await page.mouse.wheel(0, 1500); }
    await page.waitForTimeout(350);
    const now = await at(); if (now === last) break; last = now;
  }
}

// What a person can see and use: the last field of traveler 2 whole inside the screen and inside the scroll area that holds it,
// and the thing a finger would hit at its center is the field itself (nothing fixed lies over it).
const lastField = (page) => page.locator('[data-traveler="1"]').getByLabel(/Emergency contact/);
async function reach(page, h) {
  return lastField(page).evaluate((el, vh) => {
    const r = el.getBoundingClientRect(); let sc = null;
    for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) { sc = p; break; } }
    const box = sc ? sc.getBoundingClientRect() : { top: 0, bottom: vh };
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh, scroller: sc ? (sc.className || sc.tagName) : null, scrollerTop: Math.round(box.top), scrollerBottom: Math.round(box.bottom), hitsItself: hit === el };
  }, h);
}
const expectReachable = (g, h) => {
  expect(g.top, 'the last field starts below the top of the screen and its scroll area, ' + JSON.stringify(g)).toBeGreaterThanOrEqual(Math.max(0, g.scrollerTop));
  expect(g.bottom, 'the last field ends inside the screen and its scroll area, ' + JSON.stringify(g)).toBeLessThanOrEqual(Math.min(h, g.scrollerBottom));
  expect(g.hitsItself, 'a finger on the field lands on the field, not on a bar over it, ' + JSON.stringify(g)).toBe(true);
};

test.describe('Who\'s going scrolls to the second traveler', () => {
  test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
  for (const [look, query] of [['new look', '?neu=1&noanalytics=1'], ['old look', '?noanalytics=1']]) {
    for (const [tag, w, h, touch] of SIZES) {
      test(`${tag}, ${look}: the last field of traveler 2 can be scrolled to and typed in`, async ({ browser }) => {
        const { ctx, page } = await openPair(browser, w, h, touch, query);
        // at the top, the page's own head is not under any bar: the back key and the title answer where a finger lands
        for (const sel of ['.backbtn', 'h1.lt']) {
          const clear = await page.locator('[data-guests-kit] ' + sel).first().evaluate((el) => {
            const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!hit && el.contains(hit);
          });
          expect(clear, sel + ' is not covered at the top').toBe(true);
        }
        await scrollDown(page, ctx, touch, w, h);
        expectReachable(await reach(page, h), h);
        const f = lastField(page);
        await f.fill('Alex Lee, 410-555-0100');
        await expect(f).toHaveValue('Alex Lee, 410-555-0100');
        await ctx.close();
      });
    }
    test(`ipad turned upright to sideways, ${look}: the typed text stays and traveler 2 is still reachable`, async ({ browser }) => {
      const { ctx, page } = await openPair(browser, 820, 1180, true, query);
      await scrollDown(page, ctx, true, 820, 1180);
      expectReachable(await reach(page, 1180), 1180);
      await lastField(page).fill('Alex Lee, 410-555-0100');
      await turnTo(page, { width: 1180, height: 820 });
      await expect(lastField(page)).toHaveValue('Alex Lee, 410-555-0100');
      await scrollDown(page, ctx, true, 1180, 820);
      expectReachable(await reach(page, 820), 820);
      await expect(lastField(page)).toHaveValue('Alex Lee, 410-555-0100');
      await ctx.close();
    });
  }
});
