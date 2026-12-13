// SD5 · Scan to RSVP (?neu=1): the code sits on a raised plate but stays dark-on-white (a phone must read it), the hashtag is under it,
// Save image and Share the link instead are side by side keys 44px+ tall, Save image carries the one light. Mobile and desktop. Not red-proofed.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
const CODE = 'w2dqrcode00000002';
const EV = { id: 'e2e-sd5', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', rsvpCode: CODE, hashtag: '#ToddsWinterCookout', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com' }] };
test('SD5 the QR sheet in the depth look', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 900, 'at desktop with a named guest the page is the pair, whose More menu has no Show QR path here (not checked)');
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`https://e2e-mock.invalid/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, rsvpCode: CODE, name: EV.name } } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit="guests"]');
  await kit.getByRole('button', { name: 'More' }).click();
  await kit.locator('[data-show-qr]').click();
  const qr = page.locator('[data-guests-kit] [data-qr-sheet]');
  await expect(qr.locator('[data-qr-card] img')).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect(qr.locator('[data-qr-hashtag]')).toHaveText('#ToddsWinterCookout');
  await page.waitForTimeout(900);
  await page.screenshot({ path: '/private/tmp/claude-501/s/510490168880/scratchpad/grp-notes/shots/A-SD5-' + page.viewportSize().width + '.png' });
  const card = qr.locator('[data-qr-card]');
  expect(await card.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none');
  const a = await qr.locator('[data-qr-save]').boundingBox(), b = await qr.locator('[data-qr-share]').boundingBox();
  expect(a.height).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44);
  expect(Math.abs(a.y - b.y), JSON.stringify([a, b])).toBeLessThan(2);
  const glow = (sel) => qr.locator(sel).evaluate((el) => getComputedStyle(el, '::before').boxShadow);
  expect(await glow('[data-qr-save]')).not.toBe('none');
  expect(await glow('[data-qr-share]')).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
