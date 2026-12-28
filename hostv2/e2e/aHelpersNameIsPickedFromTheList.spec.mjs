// ─── SPACE, SEATS & HELPERS: ONE PICKER, ONE SELECTED LOOK, A LABEL THAT STACKS (owner 12/28/2026) ───
// "No dropdown single source" on "helper brings?"; "wrong blue" on the selected Indoors key; its label squeezed to a word a line.
// The picker is BringerPicker; the selected key draws no outline (the recipe is neu-selected.css); a label beside keys stacks.
import { test, expect } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, stored, PLAN } from './spaceSheetFixture.mjs';

const GUESTS = ['Tasha Example', 'Jordan Example'].map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes' }));
const listed = () => PLAN({ guestMode: 'list', guests: GUESTS });

const openSupply = async (page) => {
  const sheet = await openSpaceSheet(page);
  const door = sheet.locator('[data-supplies-toggle]');
  if (await door.isVisible()) await door.click();
  await sheet.locator('[data-space-supplies] .fstat').first().click();
  return sheet;
};

test('what a helper brings, and whom it was borrowed from, are picked from the list', async ({ page }) => {
  await bootSpace(page, { plan: listed() });
  const sheet = await openSupply(page);
  const brings = sheet.getByLabel('Helper supplying this');
  await expect(brings).toHaveJSProperty('tagName', 'SELECT');
  // The arrow is drawn inside the right padding: the words and both paddings must fit, and that padding must clear the arrow.
  const fit = await brings.evaluate((e) => { const s = getComputedStyle(e); const c = document.createElement('canvas').getContext('2d'); c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    return { room: e.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), words: c.measureText(e.options[e.selectedIndex].text).width, arrow: parseFloat(s.paddingRight) }; });
  expect(fit.arrow, 'room kept for the arrow').toBeGreaterThanOrEqual(32);
  expect(fit.words, 'the words are not cut').toBeLessThanOrEqual(fit.room);
  await brings.selectOption('Jordan Example');
  await expect.poll(async () => Object.values((await stored(page)).capacityHelpers || {})).toEqual(['Jordan Example']);
  await sheet.locator('[data-borrowed-add]').click();
  const from = sheet.getByLabel('Borrowed from whom');
  await expect(from).toHaveJSProperty('tagName', 'SELECT');
  await from.selectOption('Tasha Example');
  await sheet.getByLabel('What was borrowed').fill('Coffee urn');
  await sheet.getByRole('button', { name: 'Add it' }).click();
  await expect.poll(async () => ((await stored(page)).borrowed || []).map((b) => b.from)).toEqual(['Tasha Example']);
});

test('with no guest list, a typed helper name stays in the text field while it is typed', async ({ page }) => {
  await bootSpace(page);
  const sheet = await openSupply(page);
  const brings = sheet.getByLabel('Helper supplying this');
  await brings.click();
  await page.keyboard.type('Rose Example');
  await expect(brings).toHaveJSProperty('tagName', 'INPUT');
  await expect(brings).toHaveValue('Rose Example');
});

for (const theme of ['dark', 'light']) {
  test('indoors or outside at 360, ' + theme + ': the label stacks and the selected key has no outline', async ({ page }) => {
    await bootSpace(page, { vp: { width: 360, height: 780 }, theme });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-about-toggle]').click();
    const key = sheet.locator('[data-indoor-outdoor="indoor"]');
    await key.click();
    await expect(key).toHaveAttribute('aria-pressed', 'true');
    const outline = await key.evaluate((e) => { e.blur(); const s = getComputedStyle(e); return ['Top', 'Right', 'Bottom', 'Left'].filter((d) => parseFloat(s['border' + d + 'Width']) && !/, 0\)$|^transparent$/.test(s['border' + d + 'Color'])).map((d) => d + ' ' + s['border' + d + 'Color']); });
    expect(outline, 'the selected key draws no outline').toEqual([]);
    const lines = await sheet.locator('.nsp-seg-row .nsp-name').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
    expect(lines, '"Indoors or outside" stands on one line').toBe(1);
  });
}
