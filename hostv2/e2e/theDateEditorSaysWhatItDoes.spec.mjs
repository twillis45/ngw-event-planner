// ─── THE DATE EDITOR SAYS WHAT IT DOES (owner screenshot, iPad dark, 12/8/2026) ──
//
// A dateless event on "Add the day": the host typed one date, in "To", and left
// "From" empty. The owner's ruling: that date IS the one day. The editor said
// "One day. Set “To” if it runs longer." (To is set), offered "Move everything to these dates" (no first day, nothing to move), and
// the tap returned without a word. UX_07: a label does what it says.
//
// The line, the button and the guard all come from lib/eventDates
// dateEditorSays (pinned by test/theDateEditorSaysWhatItDoes.test.mjs). Here the
// real editor on the Date & time page: To only, From only, both. Made-up plan,
// clock pinned.
import { test, expect, settled, atRest, goToStage, pinToday, openSectionByName, openPartMore, sheetSettled, partSurface, contrastOf } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const TODAY = '2026-12-08';
const EV = { id: 'cust-date-says', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-01T12:00:00.000Z',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

for (const [w, h] of [[390, 844], [1194, 834]])
test(`a dateless event: To only, From only, both — ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await pinToday(page, TODAY);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./?elegant=1&noanalytics=1');
  await settled(page);
  if (w < 1024) {   // the phone's door is Your plan's Date & time row
    await goToStage(page, 'Your plan');
    await page.locator('[data-your-plan] [data-yp-part="datetime"]').click();
  } else await openSectionByName(page, PART_NAME.date);
  await atRest(page);
  const range = partSurface(page).locator('[data-date-range]');
  const line = partSurface(page).locator('[data-date-range] + p.grounding');
  const move = partSurface(page).getByRole('button', { name: /^Move everything to th(is date|ese dates)$/ });
  await expect(range).toBeVisible();

  // To only: her one day. Nothing is written until she confirms.
  await range.getByLabel('Last day').fill('2026-12-13');
  await expect(line).toHaveText('One day · Dec 13. Set “From” if it starts earlier.');
  await expect(move).toHaveText('Move everything to this date');
  // Its label reads in the dark theme (was --steel on its own tint: 2.65:1).
  expect((await contrastOf(move)).ratio).toBeGreaterThanOrEqual(4.5);
  expect((await saved(page)).date || '', 'nothing written before the confirm').toBe('');
  await move.click();
  await expect.poll(async () => { const e = await saved(page); return [e.date, e.endDate || '']; }).toEqual(['2026-12-13', '']);
  await expect(page.locator('.toast, [data-parts-kit] [data-done]')).toContainText('Date confirmed');
  // The page moved on to the hour. Back to the From / To editor (the part's ⋯):
  // it holds her day as From, and no last day.
  await openPartMore(page, 'date', 'Everything on one page');
  await sheetSettled(page);
  await expect(range.getByLabel('Event date')).toHaveValue('2026-12-13');
  await expect(range.getByLabel('Last day')).toHaveValue('');

  // Both, To after From.
  await range.getByLabel('Event date').fill('2026-12-12');
  await range.getByLabel('Last day').fill('2026-12-13');
  await expect(line).toHaveText('Dates · Dec 12–13 (1 night)');
  await expect(move).toHaveText('Move everything to these dates');

  // From only: clear To.
  await range.getByLabel('Last day').fill('');
  await expect(line).toHaveText('One day. Set “To” if it runs longer.');
  await expect(move).toHaveText('Move everything to this date');

  // To not after From: the tap says why (never silent).
  await range.getByLabel('Last day').fill('2026-12-12');
  await expect(line).toContainText('The last day has to come after the first day');
  await move.click();
  await expect(page.locator('.toast')).toContainText('The last day has to come after the first day (Dec 12).');

  // And the good path still lands.
  await range.getByLabel('Last day').fill('2026-12-13');
  await move.click();
  await expect.poll(async () => { const e = await saved(page); return [e.date, e.endDate]; }).toEqual(['2026-12-12', '2026-12-13']);
});
