// SO3 · Let it show (?neu=1): the host's one-photo review says "From Ana Ruiz · 1 of 2", the lit key is "Let it show" (approves), the plain key is
// "Not this one" (hides). Same routes as the old Approve/Hide, mocked at the e2e bundle's fake host. Mobile only; not red-proofed.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const EVENT_ID = 'gp-e2e';
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCaiiivGPaP/9k=', 'base64');

const EVENT = {
  id: EVENT_ID, name: 'Vida’s Friendsgiving', type: 'friendsgiving', createdAt: '2026-11-01',
  guestMode: 'list', venue: 'Pine Street Commons', startTime: '16:00', startTimeSource: 'host', hostName: 'Vida Ramos',
  rsvpCode: 'gp-e2e-code-000000001', hashtag: '#VidasFriendsgiving2026',
  guests: [{ id: 'g1', name: 'Ana Ruiz', rsvp: 'Yes' }], vendors: [], budget: [], timeline: [],
};

const boot = (page) => page.addInitScript(([ev, iso]) => {
  localStorage.setItem('ngw-events', JSON.stringify([{ ...ev, date: iso }]));
  localStorage.setItem('ngw-hostv2-last-event', ev.id);
  localStorage.setItem('ngw-v2-splash-seen', '1');
  localStorage.setItem('ngw-welcomed', '1');
  localStorage.setItem('ngw-v2-welcomed', '1');
  localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
}, [EVENT, dateIn(-2)]);

const photo = (id, status, extra = {}) => ({
  id, guest_name: 'Ana Ruiz', status, created_at: '2026-11-16T23:00:00Z', reviewed_at: null, width: 8, height: 8,
  url: `${API}/img/${id}.jpg`, uploader_private: false, share_blocked: false, shareable: status === 'approved', ...extra,
});

const mock = async (page, photos) => {
  const calls = [];
  let list = photos.map((p) => ({ ...p }));
  await page.route(`${API}/img/**`, (r) => r.fulfill({ status: 200, contentType: 'image/jpeg', body: JPEG }));
  await page.route(`${API}/api/events/${EVENT_ID}/guest-photos`, (r) => r.fulfill({ status: 200, json: { ok: true, photos: list, event_max: 300 } }));
  await page.route(`${API}/api/events/${EVENT_ID}/guest-photos/*/*`, (r) => {
    const [, id, act] = /guest-photos\/([^/]+)\/([^/?]+)/.exec(r.request().url());
    calls.push(`${act} ${id} ${r.request().postData() || ''}`.trim());
    list = list.map((p) => {
      if (p.id !== id) return p;
      if (act === 'approve') return { ...p, status: 'approved', shareable: !p.uploader_private && !p.share_blocked };
      if (act === 'hide') return { ...p, status: 'hidden', shareable: false };
      if (act === 'sharing') { const blocked = !r.request().postDataJSON().allowed; return { ...p, share_blocked: blocked, shareable: p.status === 'approved' && !p.uploader_private && !blocked }; }
      return p;
    });
    return r.fulfill({ status: 200, json: { ok: true, photo: list.find((p) => p.id === id) } });
  });
  await page.route(`${API}/api/events/${EVENT_ID}/guest-photos/*`, (r) => {
    if (r.request().method() !== 'DELETE') return r.fallback();
    const id = r.request().url().split('/').pop();
    calls.push(`delete ${id}`);
    list = list.filter((p) => p.id !== id);
    return r.fulfill({ status: 200, json: { ok: true, deleted: true } });
  });
  return calls;
};

const openFromHome = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?elegant=1&guests=old&neu=1');
  await settled(page);
  const line = page.locator('[data-after-photos]');
  await expect(line).toBeVisible();
  return line;
};


test('SO3 Let it show approves; Not this one hides', async ({ page }) => {
  await boot(page);
  const calls = await mock(page, [photo('wait1', 'pending'), photo('wait2', 'pending', { guest_name: 'Lee Park' })]);
  const line = await openFromHome(page);
  await line.click(); await sheetSettled(page);
  await page.locator('[data-host-photos] .photo-tile-btn').first().click();
  const v = page.locator('[data-photo-viewer]');
  await expect(v).toContainText('From Ana Ruiz · 1 of 2');
  const show = v.getByRole('button', { name: 'Let it show' }), no = v.getByRole('button', { name: 'Not this one' });
  await expect(show).toBeVisible(); await expect(no).toBeVisible();
  for (const k of [show, no]) expect((await k.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await show.click();
  await expect.poll(() => calls).toEqual(['approve wait1']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
