// ─── GUEST PHOTOS LIVE IN UPDATES AND QUESTIONS (Guests path audit,
// 12/3/2026, F-05; UX_12 §8a line 209) ─────────────────────────────────────
// Under ?parts=new the kit's "Photos from guests" opened the old Guest list.
// Now the photos open as a sheet over Updates and questions, holding the same
// approval panel. ?parts=old keeps the old sheet.
// The API is mocked at the e2e bundle's fake host; nothing real is contacted.
// Made-up names. Its own viewports, 390 and 1194.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'gk-photos';
const EV = {
  id: ID, name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(0), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(-5), invitesSentAt: '2026-11-24T15:00:00.000Z',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes', invitedAt: '2026-11-24T15:00:00.000Z', invitedVia: 'email' }],
};
// A plain tile stands in for each photo (no real image is fetched).
const TILE = (c) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${c}"/></svg>`);
const PHOTOS = [
  { id: 'p1', status: 'pending', url: TILE('#c9a27e'), guest_name: 'Rosa Lane' },
  { id: 'p2', status: 'pending', url: TILE('#7e9cc9'), guest_name: 'Rosa Lane' },
];

const boot = async (page, [w, h], flag) => {
  await page.setViewportSize({ width: w, height: h });
  const writes = [];
  await page.route(`${API}/**`, (r) => {
    const req = r.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') writes.push(url.pathname);
    if (url.pathname.endsWith('/guest-photos')) return r.fulfill({ status: 200, json: { photos: PHOTOS } });
    if (url.pathname.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    if (url.pathname.endsWith('/invite-opens')) return r.fulfill({ status: 200, json: { guests: [], days: [] } });
    if (url.pathname.endsWith('/communication/sent')) return r.fulfill({ status: 200, json: { emails: [] } });
    return r.fulfill({ status: 200, json: [] });
  });
  await page.addInitScript(([e, id]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, ID]);
  await page.goto('?elegant=1&parts=' + flag);
  await settled(page);
  return writes;
};

const openUpdates = async (page) => {
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit] [data-step="updates"]').click();
  const view = page.locator('[data-guests-kit="updates"]');
  await expect(view).toBeVisible();
  return view;
};

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`parts=new · "Photos from guests" opens over Updates and questions, with the approval panel · ${at}`, async ({ page }) => {
    const writes = await boot(page, vp, 'new');
    const view = await openUpdates(page);
    await view.locator('[data-photos-waiting]').click();
    const sheet = page.getByRole('dialog', { name: 'Photos from guests' });
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('[data-host-photos]')).toBeVisible();
    await expect(page.locator('.sheet #sheet-title')).toHaveCount(0);   // not the old Guest list
    await expect(view).toBeVisible();                                    // the page stays under it
    await sheet.getByRole('button', { name: 'Done' }).first().click();
    await expect(sheet).toHaveCount(0);
    await expect(view).toBeVisible();
    expect(writes).toEqual([]);
  });

  test(`parts=old · "Photos from guests" keeps the old Guest list · ${at}`, async ({ page }) => {
    await boot(page, vp, 'old');
    const view = await openUpdates(page);
    await view.locator('[data-photos-waiting]').click();
    await expect(page.locator('.sheet #sheet-title')).toHaveText('Guest list');
    await expect(page.getByRole('dialog', { name: 'Photos from guests' })).toHaveCount(0);
  });

}
