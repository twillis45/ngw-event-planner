// L6 (lodging audit 2026-12-14, C1 + dead-ends F4): DO NOT ASK FOR THE TOWN THE HOST ALREADY TYPED, and the lodging
// finder's exits stay in the session. Real one-sentence creation, then the hero and the cockpit.
import { test, expect, settled } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';
import { loadRootLib } from './rootLibKit.mjs';
// The word beside a done part comes from the one copy table (planProgress.partStateWord): "Set" before the day, "Handled" after it (54f56a194, 12/17/2026).
const { partStateWord } = await loadRootLib('planProgress.js', { bundle: true });
const SET = partStateWord('done');

const create = async (page, text) => {
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(text);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
};

test('L6 "to Charleston" is heard once: the hero shows it and nothing asks for the town', async ({ page }) => {
  test.setTimeout(120000);
  await create(page, 'Anniversary trip to Charleston June 10-14 for 2');
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  expect(String(ev.cityHeard || ev.venueCity || '')).toMatch(/Charleston/);
  await page.goto('./?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(600);
  const hero = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  expect(hero).not.toMatch(/No town yet/);
  expect(hero).toMatch(new RegExp('Where you.re going\\s*' + SET + '\\b', 'i'));   // the place is settled, not asked for
  await page.goto('./?demo=lodging&neu=1');
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
  const cockpit = await page.locator('.lc-wrap').innerText();
  expect(cockpit).not.toMatch(/Name the town/i);
  await expect(page.getByRole('button', { name: /Use this town/i })).toHaveCount(0);
});

test('L6 "Change it" and "The rest of the plan" stay in the session (no reload, no splash)', async ({ page }) => {
  await bootCockpit(page, groupBooked({ venueKind: 'home' }));
  await page.evaluate(() => { window.__noReload = 'still here'; });
  const before = page.url();
  const change = page.getByRole('button', { name: /^Change it$/ });
  if (await change.count()) {
    await change.first().click();
    const field = page.locator('#lc-venue[data-venue-field]');
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('data-landed', '');
    expect(page.url()).toBe(before);
  }
  await page.getByRole('button', { name: /The rest of the plan/ }).first().click();
  await expect(page).not.toHaveURL(/demo=lodging/);
  await page.locator('.hero.elegant, [data-neu-calm-go], .srail-row, [data-vp]').filter({ visible: true }).first().waitFor({ timeout: 20000 });
  expect(await page.evaluate(() => window.__noReload)).toBe('still here');
  expect(await page.locator('.splash').count()).toBe(0);
});
