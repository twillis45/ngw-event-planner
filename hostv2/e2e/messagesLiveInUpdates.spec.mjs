// ─── MESSAGES LIVES IN UPDATES AND QUESTIONS (Guests path audit 12/3/2026,
// F-06; owner 12/3/2026, "Do the recommended": option a; UX_12 §8a line 208)
// "Messages" was a second place for the same conversation. The kit's
// "Everything that went out" now has an Everyone view, the same timeline the
// Messages sheet reads (guests, vendors, co-hosts, helpers), with Guests as
// it was by default. Under ?parts=new, Messages in All sections opens Updates
// and questions with Everyone on; ?parts=old keeps the Messages sheet.
// The API is mocked at the e2e bundle's fake host; nothing real is contacted.
// Made-up names. Its own viewports, 390 and 1194.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'gk-messages';
const EV = {
  id: ID, name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), invitesSentAt: '2026-11-24T15:00:00.000Z',
  vendors: [{ id: 'v1', name: 'Hearth Catering', category: 'Catering', email: 'hearth@example.com' }], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes', invitedAt: '2026-11-24T15:00:00.000Z', invitedVia: 'email' }],
};
const SENT = { emails: [
  { id: 'm1', created_at: '2026-11-24T15:00:00.000Z', delivery: { intent: 'invite', subject: 'You’re invited — Thanksgiving at ours', recipient_email: 'rosa@example.com', status: 'delivered' } },
  { id: 'm2', created_at: '2026-11-25T15:00:00.000Z', delivery: { subject: 'The menu for the 23rd', recipient_email: 'hearth@example.com', status: 'delivered' } },
] };

const boot = async (page, [w, h], flag) => {
  await page.setViewportSize({ width: w, height: h });
  const writes = [];
  await page.route(`${API}/**`, (r) => {
    const req = r.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') writes.push(url.pathname);
    if (url.pathname.endsWith('/communication/sent')) return r.fulfill({ status: 200, json: SENT });
    if (url.pathname.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    if (url.pathname.endsWith('/invite-opens')) return r.fulfill({ status: 200, json: { guests: [], days: [] } });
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

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  test(`Everything that went out shows guests by default, and everyone one tap over · ${at}`, async ({ page }) => {
    const writes = await boot(page, vp, 'new');
    await openSectionByName(page, PART_NAME.guests, { settle: 700 });
    await page.locator('[data-guests-kit] [data-step="updates"]').click();
    const went = page.locator('[data-guests-kit="updates"] [data-went-out]');
    await expect(went.getByRole('button', { name: 'Guests' })).toHaveAttribute('aria-pressed', 'true');
    await expect(went).toContainText('Rosa Lane');
    await expect(went).not.toContainText('Hearth Catering');
    await went.getByRole('button', { name: 'Everyone' }).click();
    await expect(went).toContainText('Hearth Catering');
    await expect(went).toContainText('Rosa Lane');
    expect(writes).toEqual([]);
  });

  test(`parts=new · Messages opens Updates and questions, Everyone on · ${at}`, async ({ page }) => {
    await boot(page, vp, 'new');
    await openSectionByName(page, 'Messages', { settle: 700 });
    const view = page.locator('[data-guests-kit="updates"]');
    await expect(view).toBeVisible();
    await expect(page.locator('.sheet #sheet-title')).toHaveCount(0);   // not the Messages sheet
    const went = view.locator('[data-went-out]');
    await expect(went.getByRole('button', { name: 'Everyone' })).toHaveAttribute('aria-pressed', 'true');
    await expect(went).toContainText('Hearth Catering');
  });

  test(`parts=old · Messages keeps its own sheet · ${at}`, async ({ page }) => {
    await boot(page, vp, 'old');
    await openSectionByName(page, 'Messages', { settle: 700 });
    await expect(page.locator('.sheet #sheet-title')).toHaveText('Messages');
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });
}
