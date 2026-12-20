// ─── THE LOGO SLOT (owner 12/13/2026: logos "in color", real files the owner supplies, bundled, no third party) ───
// A code with a file in hostv2/public/airline-logos/ (listed in its manifest.json) draws that file as an <img> from the app's own
// origin, in full color, inside the 32px-tall tile. A code with none (Spirit NK) keeps the neutral two-letter tile.
// A wide wordmark (JetBlue B6, Alaska AS) gets a wider tile and must stay legible: measured, not looked at.
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
// A tile's width is a layout value, not an integer: WebKit lays the 64px wide tile out at 64.0000076. One named tolerance, in px.
const WIDE_TILE_MAX = 64, SUBPIXEL = 0.01;
const OPTIONS = [
  { airline: 'American', total: 400 }, { airline: 'Spirit', total: 300 }, { airline: 'JetBlue', total: 420 }, { airline: 'Alaska', total: 450 },
];
const TRIP = { id: 'c-lg', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: OPTIONS } };

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`a code with a logo draws it in color from the app's own origin; one without keeps the neutral tile at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const outside = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && !/^(data|blob):/.test(r.url()) && u.hostname !== 'e2e-mock.invalid') outside.push(r.url()); });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
    outside.length = 0;   // fonts load at start-up; what is counted is what the tiles ask for
    const fl = page.locator('[data-neu-flights]');
    await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    const card = (name) => fl.locator('[data-fare-row]').filter({ hasText: name }).first();
    // WITH a logo (American, AA): an <img> from this origin, loaded, in color, 32px tall
    const aa = card('American').locator('[data-mark="AA"]');
    await expect(aa).toHaveAttribute('data-mark-logo', 'american-airlines');
    const img = aa.locator('img');
    await expect(img).toHaveCount(1);
    const facts = await img.evaluate((i) => ({ same: new URL(i.src).origin === location.origin, path: new URL(i.src).pathname, ok: i.complete && i.naturalWidth > 0,
      filter: getComputedStyle(i).filter, opacity: getComputedStyle(i).opacity, alt: i.getAttribute('alt'), tileH: i.closest('[data-mark]').getBoundingClientRect().height,
      tileHidden: !!i.closest('[aria-hidden="true"]') }));
    expect(facts.same).toBe(true);
    expect(facts.path).toMatch(/\/airline-logos\/american-airlines\.svg$/);   // under whatever base the build is served from
    expect(facts.ok).toBe(true);                                               // the file resolved and decoded (a wrong base would 404 here)
    expect(facts.filter).toBe('none'); expect(facts.opacity).toBe('1');        // full color, nothing grayed
    expect(facts.alt).toBe(''); expect(facts.tileHidden).toBe(true);           // the name is beside it
    expect(Math.round(facts.tileH)).toBe(32);
    // WITHOUT one (Spirit, NK): the neutral two-letter tile, no image
    const nk = card('Spirit').locator('[data-mark="NK"]');
    await expect(nk).toHaveText('NK'); await expect(nk.locator('img')).toHaveCount(0);
    // WIDE wordmarks: a wider tile, never cropped, and the drawn mark is big enough to read
    for (const [name, code] of [['JetBlue', 'B6'], ['Alaska', 'AS']]) {
      const t = card(name).locator(`[data-mark="${code}"]`);
      await expect(t).toHaveAttribute('data-logo-variant', 'logo');
      const m = await t.evaluate((e) => { const i = e.querySelector('img'), r = e.getBoundingClientRect(), ir = i.getBoundingClientRect();
        const ar = i.naturalWidth / i.naturalHeight; return { w: r.width, h: r.height, drawnH: Math.min(ir.height, ir.width / ar), drawnW: Math.min(ir.width, ir.height * ar), ok: i.complete && i.naturalWidth > 0 }; });
      expect(m.ok).toBe(true); expect(m.w).toBeGreaterThan(32); expect(m.w).toBeLessThanOrEqual(WIDE_TILE_MAX + SUBPIXEL); expect(m.h).toBe(32);
      expect(m.drawnH).toBeGreaterThanOrEqual(12);    // ASSUMPTION: 12px of drawn height is the floor for a wordmark to be legible beside 15px text
    }
    expect(outside).toEqual([]);                      // zero third-party requests, with or without a logo
    expect(await fl.locator('img').evaluateAll((els) => els.every((i) => new URL(i.src).origin === location.origin))).toBe(true);
  });
}
