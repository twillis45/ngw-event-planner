// REMIND (DEV-12..15, owner 12/28/2026 "do the recommended"): the date moved after the invites went out. The save says so, the Guests
// page's Updates row says so, and Updates and questions lists who to text with the new details, one at a time. Server mocked at the
// e2e bundle's fake host; made-up names; nothing real is contacted. Its own viewports, 390, 820, 1194 and 1440.
import { test, expect, settled, dateIn, openSectionByName, openDateEditor } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'gk-late';
const at = '2026-11-24T15:00:00.000Z';
const EV = {
  id: ID, name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  invitesSentAt: at, calendarCode: 'c'.repeat(30), vendors: [], budget: [], timeline: [],
  ros: [{ id: 'r1', time: '14:00', segment: 'Set the tables' }],
  guests: [
    { id: 'g0', name: 'Rosa Lane', phone: '703-555-0101', rsvp: 'Yes', invitedAt: at, invitedVia: 'text' },
    { id: 'g1', name: 'Deon Park', phone: '703-555-0102', invitedAt: at, invitedVia: 'text' },
    { id: 'g2', name: 'Mei Ortiz', email: 'mei@example.com', invitedAt: at, invitedVia: 'email' },
  ],
};
const SHOTS = process.env.REMIND_SHOTS;

for (const [w, h] of [[390, 844], [820, 1180], [1194, 834], [1440, 900]]) {
  test(`a moved day is said, and the text-only guests are offered the new details · ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route(`${API}/**`, (r) => {
      const url = new URL(r.request().url());
      if (url.pathname.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 1, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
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
    await page.goto('?elegant=1'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});

    const when = await openDateEditor(page);
    await when.locator('input[aria-label="Event date"]').first().fill(dateIn(27));
    await when.getByRole('button', { name: 'Move everything to this date' }).click();   // a date change waits for her yes
    await expect(page.getByText('Your guests haven’t been told the new day.').first()).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/1-saved-${w}.png` });

    await page.goto('?elegant=1'); await settled(page);
    if (await go.count()) await go.first().click().catch(() => {});
    await openSectionByName(page, 'Guests', { settle: 700 });
    const row = page.locator('[data-guests-kit] [data-step="updates"]');
    await expect(row.locator('[data-late-row]')).toHaveText('Tell them the new day');
    await row.scrollIntoViewIfNeeded();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/2-row-${w}.png` });
    await row.click();
    const block = page.locator('[data-guests-kit="updates"] [data-late-change]');
    await expect(block.locator('[data-late-line]')).toHaveText('The day changed since your invites went out.');
    await expect(block.locator('[data-late-no-phone]')).toContainText('Mei Ortiz');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/3-block-${w}.png` });
    await block.locator('[data-late-texts]').click();
    const first = block.locator('[data-text-guest="g0"]');
    const href = await first.getByRole('link', { name: 'Text' }).getAttribute('href');
    const body = decodeURIComponent(href.split('body=')[1]);
    for (const s of ['Hi Rosa, there\'s a change to', '3:00 PM', 'Pine Street Commons', 'Can you still make it? Just text me back.', 'Vida']) expect(body).toContain(s);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/4-list-${w}.png` });
    await first.locator('.tq-name').click();
    await first.locator('[data-mark-sent]').click();
    await expect(first).toHaveAttribute('data-mark', 'sent');
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sideways).toBeLessThanOrEqual(0);
    await block.locator('[data-late-all-told]').click();
    await expect(block).toHaveCount(0);

    // The subscription's saved rows carry the day's times on the new day.
    const saved = await page.evaluate((id) => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === id), ID);
    expect(saved.date).toBe(dateIn(27));
    expect(saved.guestsToldFacts).toBeFalsy();
  });
}
