// ─── A LONG PICK-SEVERAL LIST IS ONE ROW (owner 12/16/2026 03:04: "wasted space with all of the options listed this way") ───
// Who's going on a trip for two drew every allergy (8) and every diet (8) as a raised key, always open, for each traveler: the card
// was about 1,100px tall at 1440 with nothing selected, and the fields used half of it. The recipe (src/CompactOptions.jsx, audit
// docs/audits/2026-12-16_COMPACT_OPTIONS.md): "Allergies: None" and one key, Add or Change, that opens the list in place. These
// specs MEASURE it at 1440, 820 and 390, dark and light, on two seeds (the empty Cancun couple, and a couple with picks saved).
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { SEEDS } from './compactOptionsSeeds.mjs';

const VIEWS = [[1440, 900], [820, 1180], [390, 844]];
// The traveler card with nothing selected, MEASURED 12/17/2026 on the inline build (origin/neu-preview 2edc61d7f, Cancun seed, dark and light alike), px.
export const BEFORE_CARD_H = { 1440: 760, 820: 760, 390: 898 };
const SHORTER_BY = 0.35;

async function open(page, ev, w, h, theme) {
  await page.setViewportSize({ width: w, height: h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
  await expect(page.locator('[data-pair-travelers]')).toBeVisible();
}
const groupBox = (page, i, key) => page.locator(`[data-traveler="${i}"] [data-option-group="${key}"]`);
const keyOf = (page, i, key) => groupBox(page, i, key).getByRole('button', { name: /^(Add|Change|Done)\b/ });

for (const [w, h] of VIEWS) for (const theme of ['dark', 'light']) {
  test(`compact options, nothing selected: one row each, "None", and a shorter card: ${w} ${theme}`, async ({ page }) => {
    await open(page, SEEDS.cancun, w, h, theme);
    for (const i of [0, 1]) for (const key of ['allergies', 'diets']) {
      const g = groupBox(page, i, key);
      await expect(g, `traveler ${i + 1} ${key} is a compact row`).toHaveCount(1);
      const r = await g.boundingBox();
      expect(r.height, `${key} of traveler ${i + 1} is one row (<= 64px)`).toBeLessThanOrEqual(64);
      await expect(g).toContainText(/None/);
      await expect(keyOf(page, i, key)).toHaveText('Add');
      expect((await keyOf(page, i, key).boundingBox()).height, 'the key is a 44px target').toBeGreaterThanOrEqual(44);
      expect(await g.locator('button').count(), 'no option is drawn until the list is opened').toBe(1);
    }
    const card = await page.locator('[data-traveler="0"]').boundingBox();
    expect(card.height, `the card is at least ${SHORTER_BY * 100}% shorter than the ${BEFORE_CARD_H[w]}px it was`).toBeLessThanOrEqual(BEFORE_CARD_H[w] * (1 - SHORTER_BY));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll').toBe(true);
  });
}

test('compact options at 1440: the short facts share a row and the card uses the page, not half of it', async ({ page }) => {
  await open(page, SEEDS.cancun, 1440, 900, 'dark');
  const t = page.locator('[data-traveler="0"]');
  const top = async (label) => Math.round((await t.getByLabel(label).boundingBox()).y);
  expect(await top(/Name as it is on their ID/)).toBe(await top(/^Birthday/));
  expect(await top(/^Birthday/)).toBe(await top(/Passport expires/));
  const card = await t.boundingBox(); const name = await t.getByLabel(/Name as it is on their ID/).boundingBox();
  expect(name.width, 'a field is a third of the card, not the whole of it').toBeLessThan(card.width * 0.4);
  const a = await groupBox(page, 0, 'allergies').boundingBox(); const d = await groupBox(page, 0, 'diets').boundingBox();
  expect(Math.round(a.y), 'Allergies and Diets share a row').toBe(Math.round(d.y));
});

test('compact options at 820 (a tablet): the plate is the same grid as the desktop, not one long column', async ({ page }) => {
  await open(page, SEEDS.cancun, 820, 1180, 'dark');
  const t = page.locator('[data-traveler="0"]');
  const top = async (label) => Math.round((await t.getByLabel(label).boundingBox()).y);
  expect(await top(/Name as it is on their ID/)).toBe(await top(/^Birthday/));
  expect(await top(/^Birthday/)).toBe(await top(/Passport expires/));
  const a = await groupBox(page, 0, 'allergies').boundingBox(); const d = await groupBox(page, 0, 'diets').boundingBox();
  expect(Math.round(a.y), 'Allergies and Diets share a row').toBe(Math.round(d.y));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll').toBe(true);
});

test('compact options at 390: one column, nothing beside anything else', async ({ page }) => {
  await open(page, SEEDS.cancun, 390, 844, 'dark');
  const t = page.locator('[data-traveler="0"]');
  const a = await t.getByLabel(/Name as it is on their ID/).boundingBox(); const b = await t.getByLabel(/^Birthday/).boundingBox();
  expect(b.y, 'Birthday sits under Name').toBeGreaterThan(a.y + a.height - 1);
});

for (const [w, h] of [[1440, 900], [390, 844]]) test(`compact options: Add opens the list once, a pick shows in the summary and survives a reload: ${w}`, async ({ page }) => {
  await open(page, SEEDS.cancun, w, h, 'dark');
  const g = groupBox(page, 0, 'allergies');
  await keyOf(page, 0, 'allergies').click();
  const list = g.getByRole('group', { name: /Allergies, traveler 1/ });
  await expect(list.getByRole('button')).toHaveCount(8);
  await expect(g.locator('p')).toContainText(/read the labels/);
  for (const b of await list.getByRole('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await list.getByRole('button', { name: 'Nut allergy' }).click();
  await list.getByRole('button', { name: 'Shellfish' }).click();
  await expect(list.getByRole('button', { name: 'Nut allergy' })).toHaveAttribute('aria-pressed', 'true');
  await expect(g.locator('.co-sum')).toHaveText(/Allergies:\s*Nut, Shellfish/);
  await expect(keyOf(page, 0, 'allergies')).toHaveText('Done');
  // the other traveler and the diets are untouched
  await expect(groupBox(page, 1, 'allergies')).toContainText(/None/);
  await expect(groupBox(page, 0, 'diets')).toContainText(/None/);
  await list.getByRole('button', { name: 'Shellfish' }).click();     // an untick behaves as before
  await expect(g.locator('.co-sum')).toHaveText(/Allergies:\s*Nut$/);
  // what is saved is exactly what the inline keys saved
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-cancun'));
  expect(ev.travelers[0].allergies).toEqual(['Nut allergy']);
  expect(ev.foodChoices.allergies).toEqual(['Nut allergy']);
  await page.reload(); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
  await expect(groupBox(page, 0, 'allergies').locator('.co-sum')).toHaveText(/Allergies:\s*Nut$/);
  await expect(keyOf(page, 0, 'allergies')).toHaveText('Change');
});

test('compact options: the keyboard opens, picks and closes, and focus comes back to the key', async ({ page }) => {
  await open(page, SEEDS.cancun, 1440, 900, 'dark');
  const key = keyOf(page, 0, 'diets');
  await key.focus(); await page.keyboard.press('Enter');
  await expect(key).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Vegetarian');
  await page.keyboard.press('Space');
  await expect(groupBox(page, 0, 'diets').locator('.co-sum')).toHaveText(/Diets:\s*Vegetarian/);
  await page.keyboard.press('Escape');
  await expect(key).toHaveAttribute('aria-expanded', 'false');
  await expect(key).toBeFocused();
  await expect(key).toHaveText('Change');
});

test('compact options: saved picks read as a summary and the key says Change', async ({ page }) => {
  await open(page, SEEDS.filled, 1440, 900, 'light');
  await expect(groupBox(page, 0, 'allergies').locator('.co-sum')).toHaveText(/Allergies:\s*Nut, Shellfish/);
  await expect(groupBox(page, 0, 'diets').locator('.co-sum')).toHaveText(/Diets:\s*Vegan/);
  await expect(keyOf(page, 0, 'allergies')).toHaveText('Change');
  await expect(groupBox(page, 1, 'allergies')).toContainText(/None/);
  await expect(keyOf(page, 1, 'allergies')).toHaveText('Add');
});
