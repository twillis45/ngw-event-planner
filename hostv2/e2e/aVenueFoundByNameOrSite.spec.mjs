// ─── A VENUE FOUND BY NAME OR BY ITS WEBSITE (owner 12/15/2026: "allow app to be able to find nizuc.com for venue") ──
// (A) "Nizuc" typed in the venue field finds a resort in Mexico through the address suggestions, and picking it
//     saves its country and region through the one venue writer.
// (B) A venue's website pasted into "Paste the venue's website" is read ONLY on the host's tap, the facts are shown
//     with their source, and nothing is saved until Use these.
// The geocoder and the read endpoint are MOCKED on every request (page.route); no live site, geocoder or account is
// touched. The rows and facts are hand-written (src/lib/__tests__/fixtures/nominatimNizuc.json; the facts are the
// shape backend/app/routers/venue.py returns). Viewports 390x844 and 1440x900.
import { test, expect, settled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const ROWS = JSON.parse(readFileSync(new URL('../../src/lib/__tests__/fixtures/nominatimNizuc.json', import.meta.url), 'utf8'));
const LINE = 'Nizuc Resort & Spa, Punta Brava, Quintana Roo, Mexico';
const EVENT = {
  id: 'e2e-venue-find', name: 'Anniversary dinner', type: 'Dinner Party', date: dateIn(40), time: '19:00',
  recordKind: 'host_event', venueKind: 'venue', guestMode: 'count', guestEstimate: 6, guestCountSource: 'host',
  budget: [], vendors: [], guests: [],
};
const NIZUC_FACTS = { name: 'Nizuc Resort & Spa', kind: '', street: '', city: '', region: '', postcode: '', country: '', addressText: '',
  phone: '1-855-696-4982', email: '', sourceHost: 'www.nizuc.com', found: ['name', 'phone'] };
const CASA_FACTS = { name: 'Casa Example Resort & Spa', kind: 'Hotel', street: 'Carretera Ejemplo km 12', city: 'Playa Ejemplo', region: 'Quintana Roo',
  postcode: '77500', country: 'MX', addressText: '', phone: '+52 984 555 0100', email: 'reservas@example-resort.test', sourceHost: 'www.example-resort.test',
  found: ['name', 'address', 'phone', 'email'] };

const seed = async (page, { read } = {}) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  const asked = { geocoder: [], read: [] };
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route('https://e2e-mock.invalid/api/venue/read', (route) => {
    asked.read.push(route.request().postDataJSON());
    return read ? read(route) : route.fulfill({ status: 200, json: NIZUC_FACTS });
  });
  // The US is asked first and has nothing for "Nizuc"; the world has the one resort.
  await page.route('https://nominatim.openstreetmap.org/**', (route) => {
    const u = route.request().url();
    asked.geocoder.push(u);
    return route.fulfill({ status: 200, json: /countrycodes=us/.test(u) ? [] : ROWS });
  });
  await page.goto('?elegant=1');
  await settled(page);
  return asked;
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});
const openVenueBox = async (page) => {
  await openSectionByName(page, 'Venue');
  await openPartMore(page, 'venue', 'Everything on one page');
  const box = page.locator('.sheet input[data-venue-field]:visible').first();
  await box.click();
  await box.fill('');
  return box;
};

for (const [label, size] of [['390', { width: 390, height: 844 }], ['1440', { width: 1440, height: 900 }]]) {
  test.describe(`at ${label}`, () => {
    test.use({ viewport: size });

    test(`A. typing "Nizuc" offers the resort in Mexico; picking it saves country and region (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      const asked = await seed(page);
      const box = await openVenueBox(page);
      await page.keyboard.type('Nizuc', { delay: 5 });
      await page.keyboard.press('Enter');   // Find: nothing is asked as she types (12/25/2026)
      const sug = page.locator('.sheet [data-venue-suggestion]');
      await expect(sug).toHaveCount(1);
      await expect(sug.first()).toHaveText(LINE);
      expect(asked.geocoder.some((u) => /countrycodes=us/.test(u))).toBe(true);   // the US is still asked first
      await sug.first().click();
      await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
      const ev = await stored(page);
      expect(ev.venue).toBe('Nizuc Resort & Spa');
      expect(ev.venueCity).toBe('Punta Brava');
      expect(ev.venueRegion).toBe('Quintana Roo');
      expect(ev.venueCountry).toBe('MX');
      expect(ev.venueState || '').toBe('');
      // THE SAME PLACE LINE ON EVERY SURFACE (coordinator 12/15): the app's convention is the tile and the hero say the NAME, and the
      // place line (formatVenueAddress, "name · town") is what Currently, the invite and the lodging page say. Each is asserted exactly,
      // and the tile plus the town line must compose to the line.
      const TOWN = 'Punta Brava, Quintana Roo, Mexico';
      const currently = page.locator('[data-venue-currently] b').first();
      await expect(currently).toHaveText(`Nizuc Resort & Spa · ${TOWN}`);
      // (the old masthead tile `.ev-venue` and `[data-part-hero]` are not drawn by the board layout the shell now uses; Currently and the page body carry the place)
      await expect(page.locator('body')).toContainText('Nizuc Resort & Spa');
      await expect(page.locator('body')).toContainText(TOWN);
      expect(await page.locator('body').innerText()).not.toContain('Punta Brava, Punta Brava');
    });

    test(`B. a pasted website is read on a tap and nothing is saved until Use these (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      const asked = await seed(page);
      await openVenueBox(page);
      const open = page.locator('.sheet [data-venue-site-open]');
      await expect(open).toHaveText('Paste the venue’s website');
      expect((await open.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await open.click();
      const input = page.locator('.sheet [data-venue-site-input]');
      await expect(input).toBeFocused();
      await input.fill('https://www.nizuc.com/');
      expect(asked.read).toHaveLength(0);                       // typing reads nothing
      await page.locator('.sheet [data-venue-site-read]').click();
      const card = page.locator('.sheet [data-venue-site-card]');
      await expect(card).toBeVisible();
      expect(asked.read).toEqual([{ url: 'https://www.nizuc.com/' }]);   // only the link was sent
      await expect(card.locator('[data-venue-site-name]')).toHaveText('Nizuc Resort & Spa');
      await expect(card.locator('[data-venue-site-phone]')).toContainText('1-855-696-4982');
      await expect(card.locator('[data-venue-site-phone]')).toContainText('from www.nizuc.com');
      await expect(card.locator('[data-venue-site-address]')).toContainText('No address on that page');
      expect((await stored(page)).venue || '').toBe('');         // the card alone saves nothing
      const use = card.locator('[data-venue-site-use]');
      await expect(use).toBeFocused();
      expect((await use.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await use.click();
      const ev = await stored(page);
      expect(ev.venue).toBe('Nizuc Resort & Spa');
      expect(ev.venuePhone).toBe('1-855-696-4982');
      expect(ev.venueContactFrom).toBe('www.nizuc.com');
      await expect(page.locator('.sheet [data-venue-phone]')).toContainText('from www.nizuc.com');
      await expect(page.locator('.sheet [data-venue-site-open]')).toBeFocused();   // focus returns
    });

    test(`B2. a page with an address in Mexico saves country and region too (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      await seed(page, { read: (r) => r.fulfill({ status: 200, json: CASA_FACTS }) });
      await openVenueBox(page);
      await page.locator('.sheet [data-venue-site-open]').click();
      await page.locator('.sheet [data-venue-site-input]').fill('example-resort.com');
      await page.keyboard.press('Enter');
      const card = page.locator('.sheet [data-venue-site-card]');
      await expect(card.locator('[data-venue-site-address]')).toHaveText('Carretera Ejemplo km 12, Playa Ejemplo, Quintana Roo, Mexico');
      await card.locator('[data-venue-site-use]').click();
      const ev = await stored(page);
      expect([ev.venue, ev.venueCountry, ev.venueRegion, ev.venueCity]).toEqual(['Casa Example Resort & Spa', 'MX', 'Quintana Roo', 'Playa Ejemplo']);
    });

    test(`C. Not this one puts it away and saves nothing (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      await seed(page);
      await openVenueBox(page);
      await page.locator('.sheet [data-venue-site-open]').click();
      await page.locator('.sheet [data-venue-site-input]').fill('nizuc.com');
      await page.locator('.sheet [data-venue-site-read]').click();
      await page.locator('.sheet [data-venue-site-no]').click();
      await expect(page.locator('.sheet [data-venue-site-card]')).toHaveCount(0);
      expect((await stored(page)).venue || '').toBe('');
    });

    test(`D. a page that cannot be read says so in plain words and saves nothing (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      await seed(page, { read: (r) => r.fulfill({ status: 502, json: { detail: 'That site wouldn’t let us read the page.' } }) });
      await openVenueBox(page);
      await page.locator('.sheet [data-venue-site-open]').click();
      await page.locator('.sheet [data-venue-site-input]').fill('nizuc.com');
      await page.locator('.sheet [data-venue-site-read]').click();
      const status = page.locator('.sheet [data-venue-site-status]');
      await expect(status).toHaveText('That site wouldn’t let us read the page. Type the venue instead.');
      await expect(status).toHaveAttribute('aria-live', 'polite');
      expect((await stored(page)).venue || '').toBe('');
    });

    test(`E. nothing found, and a read that never reaches the app, are each said plainly (${label})`, async ({ page }) => {
      test.setTimeout(120000);
      await seed(page, { read: (r) => r.fulfill({ status: 200, json: { ...NIZUC_FACTS, name: '', phone: '', found: [] } }) });
      await openVenueBox(page);
      await page.locator('.sheet [data-venue-site-open]').click();
      await page.locator('.sheet [data-venue-site-input]').fill('nizuc.com');
      await page.locator('.sheet [data-venue-site-read]').click();
      await expect(page.locator('.sheet [data-venue-site-status]')).toHaveText('We couldn’t read that page. Type the venue instead.');
      await page.route('https://e2e-mock.invalid/api/venue/read', (r) => r.abort());
      await page.locator('.sheet [data-venue-site-read]').click();
      await expect(page.locator('.sheet [data-venue-site-status]')).toHaveText('We couldn’t reach the app just now. Type the venue instead.');
    });
  });
}
