// THE STAY FORM, REACHED (12/25/2026). Typing a backup name with its note empty threw "li is not defined", and a lookup answer
// pushed Find off a phone screen. The form sits in the lodging sheet, whose one unlocked door is the bookmarklet's hand-off
// (#lodging=…), so that is the door used here. Made-up plan and listing; the geocoder is mocked. Its own viewports, 360x640,
// 390x844 and 820x1180.
import { test, expect, quietDateIn, collectConsoleErrors } from './fixtures.mjs';
import { bootNeu, noSideScroll } from './neuBoardMeasure.mjs';

const TRIP = { id: 'e2e-stay-form', name: 'Test Trip', type: 'Group Trip', isDestination: true, venueCity: 'Nashville', venueState: 'TN',
  date: quietDateIn(90), guestMode: 'count', guestEstimate: 8, guestCount: 8, guestCountSource: 'host', totalBudget: 4800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const HANDED = encodeURIComponent(JSON.stringify([{ url: 'https://www.airbnb.com/rooms/1234567', lines: ['Made-up Lake House', 'Sleeps 10', '$2,180 total'] }]));

for (const [width, height] of [[360, 640], [390, 844], [820, 1180]]) {
  test(`${width}: a backup name does not crash the form, and Find and its answer stay on screen`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    collectConsoleErrors(page, errors);
    await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, json: [] }));
    await page.setViewportSize({ width, height });
    await bootNeu(page, TRIP, { query: '&neu=1#lodging=' + HANDED });

    const place = page.getByRole('textbox', { name: 'Where guests stay' });
    const backup = page.getByRole('textbox', { name: 'Backup place 1' });
    await expect(backup).toBeVisible();
    await backup.pressSequentially('Made-up Inn');
    await expect(backup, 'the form is still there after a backup name').toHaveValue('Made-up Inn');
    await expect(page.getByRole('textbox', { name: 'Note about backup 1' })).toHaveValue('');
    expect(errors.filter((e) => /is not defined/.test(e)), 'no crash').toEqual([]);

    for (const box of [place, backup]) {
      if (!(await box.inputValue())) await box.fill('Made-up Inn');
      // the row is the field's own parent: the field, its Find key and the answer line
      const row = box.locator('..');
      const find = row.getByRole('button', { name: 'Find', exact: true });
      await find.click();
      const none = row.locator('[data-lookup-empty]');
      await expect(none).toBeVisible();
      await none.scrollIntoViewIfNeeded();
      for (const [what, el] of [['the field', box], ['Find', find], ['the no-match line', none]]) {
        const r = await el.boundingBox();
        expect(r.x, what + ' starts on the screen').toBeGreaterThanOrEqual(0);
        expect(r.x + r.width, what + ' ends on the screen').toBeLessThanOrEqual(width + 0.5);
      }
      expect((await find.boundingBox()).height, 'Find is a full tap target').toBeGreaterThanOrEqual(44);
    }
    await noSideScroll(page);
    if (process.env.LV_SHOTS) await page.screenshot({ path: `${process.env.LV_SHOTS}/stay-${width}.png` });
  });
}
