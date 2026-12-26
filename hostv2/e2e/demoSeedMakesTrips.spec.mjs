// ─── ONE TAP OF SEED SHOWS LODGING AND TRIPS (owner 12/15/2026: "inject a sample that will show lodging and trips") ───
// ?demo=1 → Seed / reset makes three samples: the Retirement Party, a Couples Trip (stay at "Go look") and a Group Trip
// (stay booked, typed share and deposit). The host lands on the Couples Trip. Samples only: ids start demoqa-, nothing
// is looked up, and Seed, re-Seed and Remove never touch a real event.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';

const LS = 'ngw-hostv2-custom-events';
const LAST = 'ngw-hostv2-last-event';
const SHOTS = 'review-artifacts/demo-trips';
const REAL = { id: 'cust-real-e2e', name: 'Dana’s 50th', type: 'Birthday', date: '2027-09-18', guestMode: 'count', guestEstimate: 20, guestCount: 20, guestCountSource: 'host',
  guests: [], vendors: [{ id: 'rv1', name: 'Real Caterer', category: 'Catering', status: 'Booked' }], budget: [], timeline: [], createdAt: '2026-11-01T00:00:00.000Z' };

const stored = (page) => page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } }, LS);
const realRow = async (page) => JSON.stringify((await stored(page)).find((e) => e.id === REAL.id));
const demoRows = async (page) => (await stored(page)).filter((e) => String(e.id).startsWith('demoqa-'));
const bar = (page) => page.locator('button', { hasText: /^Seed \/ reset$/ });
const openBar = async (page) => { const tab = page.locator('[data-demo-bar="closed"]'); if (await tab.count()) await tab.click(); };
const calm = async (page) => { if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); } };

for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`Seed makes the retirement party and two trips, lands on the couples trip, and never touches a real event, ${w}x${h}`, async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop');
    test.setTimeout(150_000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/e2e-mock\.invalid|ERR_NAME_NOT_RESOLVED|Failed to load resource|navigator\.vibrate/.test(m.text())) errors.push(m.text()); });
    const outbound = [];
    page.on('request', (r) => { const u = r.url(); if (!/^(data:|blob:)/.test(u) && !new URL(u).hostname.match(/^(localhost|127\.0\.0\.1|e2e-mock\.invalid|fonts\.googleapis\.com|fonts\.gstatic\.com)$/)) outbound.push(u); });
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((real) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([real])); localStorage.setItem('ngw-hostv2-last-event', real.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, REAL);
    await page.goto('./?demo=1&neu=1&noanalytics=1'); await settled(page); await calm(page);

    // PREMISE: the real event is there, and nothing demo-shaped yet.
    const realBefore = await realRow(page);
    expect(realBefore).toBeTruthy();
    expect(await demoRows(page)).toEqual([]);

    // SEED: three samples, every id a demoqa- sample, the real event byte for byte.
    await openBar(page); await bar(page).click();
    await expect.poll(async () => (await demoRows(page)).length).toBe(3);
    const first = await demoRows(page);
    expect(first.map((e) => e.type).sort()).toEqual(['Couples Trip', 'Group Trip', 'Retirement Party']);
    expect(await realRow(page)).toBe(realBefore);

    // Lands on the Couples Trip.
    await settled(page); await calm(page);
    await expect(page.locator('body')).toContainText('Anniversary in Charleston', { timeout: 20000 });
    await page.screenshot({ path: `${SHOTS}/couples-your-plan-${w}.png` });

    // Each sample opens, and its lodging door and flights door carry data.
    const open = async (id) => { await page.evaluate(([k, v]) => localStorage.setItem(k, v), [LAST, id]); await page.goto('./?neu=1&noanalytics=1'); await settled(page); await calm(page); };
    const couples = first.find((e) => e.type === 'Couples Trip');
    const group = first.find((e) => e.type === 'Group Trip');
    const party = first.find((e) => e.type === 'Retirement Party');
    const door = async (name, shot) => { await openSectionByName(page, name); await page.waitForTimeout(900); if (shot) await page.screenshot({ path: `${SHOTS}/${shot}-${w}.png`, fullPage: true }); return page.locator('body').innerText(); };

    await open(couples.id);
    let t = await door('Bookings', 'couples-bookings');
    expect(t).toMatch(/Delta/); expect(t).toMatch(/Hertz/); expect(t).toMatch(/Allianz/);
    const cc = page.locator('[data-company-contacts]');
    await expect(cc.locator('[data-company="Delta"] a[data-contact="call"]')).toHaveAttribute('href', /tel:/);
    await expect(cc.locator('[data-company="Hertz"] [data-add="phone"]')).toBeVisible();       // not verified: "Add a phone", never invented
    await open(couples.id);
    t = await door('Travel & where you are staying', 'couples-lodging');
    expect(t).toMatch(/Charleston/);

    await open(group.id);
    t = await door('Bookings', 'group-bookings');
    expect(t).toMatch(/Frontier/); expect(t).toMatch(/Amtrak/); expect(t).toMatch(/Lakeside House/);
    await expect(page.locator('[data-company-contacts] [data-company="Amtrak"] a[data-contact="call"]')).toHaveAttribute('href', /tel:\+?1?8008727245/);
    await open(group.id);
    t = await door('Travel & stays', 'group-lodging');
    expect(t).toMatch(/Lakeside House|Nashville/);

    await open(party.id);
    await page.screenshot({ path: `${SHOTS}/party-your-plan-${w}.png` });
    await expect(page.locator('body')).toContainText(/Retirement|VFW/);

    // RE-SEED: fresh ids, still exactly three, the real event untouched, the old three tombstoned.
    await openBar(page); await bar(page).click();
    await expect.poll(async () => (await demoRows(page)).length).toBe(3);
    const second = await demoRows(page);
    expect(second.filter((e) => first.some((f) => f.id === e.id))).toEqual([]);
    expect(await realRow(page)).toBe(realBefore);

    // REMOVE: exactly the three demo events go; the real event is what is left.
    await openBar(page); await page.locator('button', { hasText: /^Remove$/ }).click();
    await expect.poll(async () => (await demoRows(page)).length).toBe(0);
    expect((await stored(page)).map((e) => e.id)).toEqual([REAL.id]);
    expect(await realRow(page)).toBe(realBefore);
    const deleted = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-deleted-events') || '[]'));
    expect(deleted).not.toContain(REAL.id);
    for (const e of [...first, ...second]) expect(deleted).toContain(e.id);

    expect(errors, 'console errors').toEqual([]);
    expect(outbound, 'no outside calls (the shell\u2019s own web fonts aside)').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
