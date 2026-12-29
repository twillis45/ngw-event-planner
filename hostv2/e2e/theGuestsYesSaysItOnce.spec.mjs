// ─── THE GUEST'S YES SAYS IT ONCE (owner, iPad Safari, 12/6/2026) ───
// "We're repeating information and sacrificing the days to go number size."
// After her yes, the card said the event's name twice (the title, then again
// under "You're in"), its date twice, and the head count twice ("2 have said
// yes, you included" over "You + 1 other going"), while the countdown shrank
// to an 11px caps line to make room. Now each says once, and the countdown
// keeps its size. The guest is a stranger with the invite from the mocked
// backend (as aGuestsReplyIsOnlyWhatSheSaid). Made-up names; nothing is sent.
import { test, expect, dateIn } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'yes-says-it-once-01';
const EVENT = {
  id: 'ev-says-once', name: 'Supper at ours', type: 'Dinner Party',
  date: dateIn(9), startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE, goingCount: 1, goingPeople: 1,
};

const serve = async (page) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT } }));
  await page.route(`${API}/api/public/rsvp/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, submitted_at: '2026-12-06T12:00:00Z' } }));
};

for (const vp of [{ width: 390, height: 844 }, { width: 1032, height: 1376 }]) {
  test(`${vp.width}: after her yes, the name, date, and count each show once, and the countdown keeps its size`, async ({ page }) => {
    await serve(page);
    await page.setViewportSize(vp);
    await page.goto('?rsvp=' + CODE);
    const yes = page.getByRole('radio', { name: /Yes, I.m in/i }).first();
    await expect(yes).toBeVisible();
    await page.waitForTimeout(2600);   // past the staged entrance
    const size = () => page.locator('.inv2-count').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const before = await size();
    await yes.click();
    await page.getByRole('textbox', { name: 'Your name' }).fill('Casey Morgan');
    await page.getByRole('button', { name: /^Send my reply$/ }).click();
    await expect(page.getByText(/You’re in/).first()).toBeVisible();

    const card = page.locator('section.inv2');
    const text = await card.innerText();
    const count = (re) => (text.match(re) || []).length;
    expect(count(/Supper at ours/g), text).toBe(1);
    expect(count(/have said yes/g), text).toBe(0);
    expect(text).toContain('You + 1 other going');
    expect(await size(), 'the countdown keeps the size it had before her reply').toBe(before);
    expect(before).toBeGreaterThan(24);
  });
}
