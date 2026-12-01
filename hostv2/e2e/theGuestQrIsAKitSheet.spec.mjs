// ─── THE GUEST QR IS A KIT SHEET (Wave 2 group D; owner-approved renders
// 12/1/2026, https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ─────────────
// Behind ?parts=new, Guests → ⋯ More → Show QR code opens the kit's own Scan to
// RSVP sheet over the Guests page: the code for the checked reply link, the
// hashtag inside the white card, Save image (a download) and Share the link
// instead. Neither sends anything. Done or Escape returns to Guests. Without
// the flag the old QR sheet opens. The reply-link check is a mocked GET; every
// non-GET request is aborted. Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const CODE = 'w2dqrcode00000001';
const NAMES = ['Rosa Lane', 'Marcus Bell'];
const EV = {
  id: 'w2d-qr', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', rsvpCode: CODE, hashtag: '#LaneThanksgiving',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, email: name.split(' ')[0].toLowerCase() + '@example.com' })),
};
const boot = async (page, [w, h], flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`https://e2e-mock.invalid/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: { id: EV.id, rsvpCode: CODE, name: EV.name } } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit="guests"]');
  await expect(kit).toBeVisible();
  await kit.getByRole('button', { name: 'More' }).click();
  await kit.locator('[data-show-qr]').click();
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`with ?parts=new the guest QR is the kit's sheet over Guests — ${vp[0]}`, async ({ page }) => {
    await boot(page, vp);
    const qr = page.locator('[data-guests-kit] [data-qr-sheet]');
    await expect(qr).toBeVisible();
    await expect(page.locator('.sheet #sheet-title')).toHaveCount(0);
    await expect(qr.locator('h2')).toHaveText('Scan to RSVP');
    await expect(qr.locator('[data-qr-card] img')).toHaveAttribute('src', /^data:image\/png;base64,/);
    await expect(qr.locator('[data-qr-hashtag]')).toHaveText('#LaneThanksgiving');
    await expect(qr.locator('[data-qr-save]')).toHaveAttribute('download', 'thanksgiving-at-ours-rsvp-qr.png');
    await expect(qr.locator('[data-qr-save]')).toHaveAttribute('href', /^data:image\/png;base64,/);
    await expect(qr.locator('[data-qr-share]')).toHaveText('Share the link instead');
    // Done returns to the Guests page it came from.
    await qr.getByRole('button', { name: 'Done' }).click();
    await expect(qr).toHaveCount(0);
    await expect(page.locator('[data-guests-kit="guests"]')).toBeVisible();
  });
}

test('Escape closes the QR first, and keeps Guests', async ({ page }) => {
  await boot(page, [390, 844]);
  await expect(page.locator('[data-qr-sheet]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-qr-sheet]')).toHaveCount(0);
  await expect(page.locator('[data-guests-kit="guests"]')).toBeVisible();
});

test('without the flag the old QR sheet opens, unchanged', async ({ page }) => {
  await boot(page, [390, 844], false);
  await expect(page.locator('#sheet-title')).toHaveText('Scan to RSVP');
  await expect(page.locator('[data-qr-sheet]')).toHaveCount(0);
});
