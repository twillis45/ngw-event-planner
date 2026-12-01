// ─── MESSAGES NEVER COUNT WHAT THEY COULDN'T READ (Wave 2 group D; owner-approved
// renders 12/1/2026, https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// The spec's rule for the Messages sheet: when email history is unavailable it
// says so, never 0. Behind ?parts=new, an unreachable history shows only the
// "Email history" note, not "Nothing yet" above it, because nothing is known
// to be empty. A real empty answer still says "Nothing yet". Made-up plan; the
// history is a mocked GET, every non-GET request is aborted.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const API = 'https://e2e-mock.invalid';
const EV = {
  id: 'w2d-messages', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(20),
  guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [],
};
const boot = async (page, status, flag = true) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route(`${API}/api/events/${EV.id}/communication/sent`, (r) => r.fulfill({ status, json: status === 200 ? { emails: [], cohosts: [] } : { detail: 'down' } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Messages');
  await sheetSettled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Messages');
  return page.locator('[data-messages]');
};

test('with ?parts=new, an unreachable history is the note alone — never "Nothing yet"', async ({ page }) => {
  const sheet = await boot(page, 503);
  await expect(sheet.locator('[data-messages-note]')).toContainText('Couldn’t reach it just now.');
  await expect(sheet.locator('[data-messages-empty]')).toHaveCount(0);
  await expect(sheet).not.toContainText('Nothing yet');
});

test('with ?parts=new, a history that answered empty still says "Nothing yet"', async ({ page }) => {
  const sheet = await boot(page, 200);
  await expect(sheet.locator('[data-messages-empty]')).toContainText('Nothing yet');
  await expect(sheet.locator('[data-messages-note]')).toHaveCount(0);
});

test('without the flag the sheet is unchanged', async ({ page }) => {
  const sheet = await boot(page, 503, false);
  await expect(sheet.locator('[data-messages-note]')).toContainText('Couldn’t reach it just now.');
  await expect(sheet.locator('[data-messages-empty]')).toContainText('Nothing yet');
});
