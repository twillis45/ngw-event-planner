// ─── THE INVITE PREVIEW SHOWS HER PHOTO (owner report, 12/1/2026, iPad) ──────
// The owner set her photo on a plan, and the invite preview showed her initial
// in a circle instead. The preview in the Guests kit (?parts=new, Design this
// page) frames the guest's own page at ?invite-preview=PLAN_ID, which mounted
// the invite in preview mode with no photo at all, so it always fell back to
// the initial. It now reads the same photo the row shows: the version on her
// profile (profile.hostPhoto), fetched as her own photo. The guest's ?rsvp=
// page reads that same version from the server (rsvp._resolve_event), pinned
// in theHostChoosesTheInvite.spec.mjs.
//
// On the signed-in 5277 harness; every request is answered here. The photo is
// a flat color drawn in the page, never a person. Made-up plan and names.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const SYNC_API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const VERSION = 'abc123def456';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = {
  id: 'photo-preview', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'photo-preview-code-0001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  // Her own words, so the Classic page signs them beside her photo.
  deckLine: 'Come hungry, leave happy',
  vendors: [], budget: [], timeline: [], guests: [],
};

// With ?parts=new The moment is its own page (Wave 2 group C3, owner-approved
// 12/2/2026); the old sheet, and its "Invite page message" row, is one tap down:
// More, then All five on one page (as theInviteDesignDoorOpensTheKit reaches it).
const openInvitePageMessage = async (page) => {
  await openSectionByName(page, PART_NAME.meaning, { settle: 700 });
  await page.locator('[data-parts-kit="meaning"]').getByRole('button', { name: 'More' }).click();
  await page.locator('[data-more] [data-row="all"]').click();
  await expect(page.locator('#sheet-title')).toHaveText(PART_NAME.meaning);
  await page.getByRole('button', { name: /^Design your invite/ }).first().click();
};

const boot = async (page, [w, h], ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  let stored = null;
  await page.route(`${PROJECT}/**`, (route) => {
    const url = route.request().url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events') && route.request().method() === 'GET') return json([]);
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${SYNC_API}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/api/host-photo') {
      if (req.method() === 'POST') { stored = req.postDataBuffer(); return route.fulfill({ status: 200, json: { ok: true, version: VERSION } }); }
      if (req.method() === 'GET') return stored ? route.fulfill({ status: 200, contentType: 'image/jpeg', body: stored }) : route.fulfill({ status: 404, json: { detail: 'not found' } });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([sess, ev]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), ev]);
  await page.goto(BASE + '?elegant=1&parts=new');
  await settled(page);
  await openInvitePageMessage(page);
  const kit = page.locator('[data-guests-kit="invite-design"]');
  await expect(kit).toBeVisible({ timeout: 10_000 });
  return kit;
};

const addPhoto = async (page, kit) => {
  const row = kit.locator('[data-photo-row] [data-host-photo-row]');
  await expect(row).toBeVisible();
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400;
    const x = c.getContext('2d'); x.fillStyle = '#7aa0c8'; x.fillRect(0, 0, 600, 400);
    return c.toDataURL('image/png').split(',')[1];
  });
  await row.locator('input[type=file]').setInputFiles({ name: 'plain.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
  await page.locator('[data-photo-crop]').getByRole('button', { name: 'Use this photo' }).click();
  await expect(row.locator('img[data-host-avatar]')).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-profile')) || {}).hostPhoto)).toBe(VERSION);
};

// The avatar in the framed preview: an image that loaded, never the initial.
const expectPhotoInPreview = async (page, where) => {
  const frame = page.frameLocator('[data-invite-preview]').first();
  await expect(frame.locator(where + ' [data-host-avatar]').first()).toBeAttached({ timeout: 15_000 });
  const img = frame.locator(where + ' img[data-host-avatar]').first();
  await expect(img).toBeVisible({ timeout: 15_000 });
  await expect(frame.locator('[data-host-avatar].ini')).toHaveCount(0);
  await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`after she adds her photo, the invite preview shows it, not her initial — ${vp[0]}`, async ({ page }) => {
    const kit = await boot(page, vp);
    await addPhoto(page, kit);
    await expectPhotoInPreview(page, '[data-invite-sig]');
  });
}

// The "Hosted by" row (At a glance) wears the same photo, from the same source.
test('At a glance: the Hosted by row in the preview shows her photo', async ({ page }) => {
  const kit = await boot(page, [390, 844], { ...EV, inviteLayout: 'glance' });
  await addPhoto(page, kit);
  await expectPhotoInPreview(page, '[data-fact="host"]');
});

test('a plan with a photo already set opens its preview with the photo', async ({ page }) => {
  const kit = await boot(page, [390, 844]);
  await addPhoto(page, kit);
  // Reopen: a fresh load of the page reads the saved version.
  await page.reload();
  await settled(page);
  await openInvitePageMessage(page);
  await expectPhotoInPreview(page, '[data-invite-sig]');
});
