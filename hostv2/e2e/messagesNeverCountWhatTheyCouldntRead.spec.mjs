// ─── MESSAGES NEVER COUNT WHAT THEY COULDN'T READ (Wave 2 group D; owner-approved
// renders 12/1/2026, https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// The spec's rule for the Messages sheet: when email history is unavailable it
// says so, never 0. Behind ?parts=new, an unreachable history shows only the
// "Email history" note, not "Nothing yet" above it, because nothing is known
// to be empty. A real empty answer still says "Nothing yet". Made-up plan; the
// history is a mocked GET, every non-GET request is aborted.
// Under ?parts=new Messages is now Updates and questions' "Everything that
// went out", Everyone on (Guests path audit F-06; owner 12/3/2026), so the
// rule is held there; the Messages sheet keeps it without the flag.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName } from './fixtures.mjs';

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
  // "Without the flag" boots ?parts=old: the new part pages are the default
  // since 12/1/2026 (flip triage, rule 3).
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
  await openSectionByName(page, 'Messages');
  if (flag) {
    const went = page.locator('[data-guests-kit="updates"] [data-went-out]');
    await expect(went.getByRole('button', { name: 'Everyone' })).toHaveAttribute('aria-pressed', 'true');
    return went;
  }
  await sheetSettled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Messages');
  return page.locator('[data-messages]');
};

test('with ?parts=new, an unreachable history is the note alone — never "Nothing yet"', async ({ page }) => {
  const went = await boot(page, 503);
  await expect(went.locator('[data-went-note]')).toContainText('Couldn’t reach it just now.');
  await expect(went.locator('[data-went-empty]')).toHaveCount(0);
  await expect(went).not.toContainText('Nothing has gone');
});

test('with ?parts=new, a history that answered empty still says nothing has gone out', async ({ page }) => {
  const went = await boot(page, 200);
  await expect(went.locator('[data-went-empty]')).toContainText('Nothing has gone out yet.');
  await expect(went.locator('[data-went-note]')).toHaveCount(0);
});

test('without the flag the sheet is unchanged', async ({ page }) => {
  const sheet = await boot(page, 503, false);
  await expect(sheet.locator('[data-messages-note]')).toContainText('Couldn’t reach it just now.');
  await expect(sheet.locator('[data-messages-empty]')).toContainText('Nothing yet');
});
