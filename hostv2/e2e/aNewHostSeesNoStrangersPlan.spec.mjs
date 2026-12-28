// ─── A NEW HOST NEVER SEES A STRANGER'S PLAN AS HERS ───────────────────────
//
// Measured 12/26/2026 on neu-preview bcad1d010, storage empty: "Start my event",
// then one tap on Next step, showed "Pay your caterer. / Margaret Adeyemi's
// Retirement Celebration"; on a wide screen the sidebar carried her name and
// plan tiles beside the empty Create page without any tap. The shell always
// mounts a sample under the welcome, and "Start my event" lifts the cover
// without choosing it.
//
// THE RULE: until she has a plan of her own or chooses the sample, no surface
// draws one. A place with nothing to show is the welcome. The sample, chosen,
// says "Sample". No seed: the empty device is the point.
import { test, expect, settled, openShellMenu, sheetSettled } from './fixtures.mjs';

// What a leak says. The chosen-sample test below asserts the sample really says
// it, so a renamed sample fails there instead of passing everything here.
const STRANGER = /Margaret Adeyemi|Pay your caterer|Hearthstone/;
const PLACES = ['next', 'plan', 'day', 'after'];
const start = (page) => page.getByRole('button', { name: 'Start my event' });
const explore = (page) => page.getByRole('button', { name: 'Explore a sample first' });

const arrive = async (page, query = '') => {
  await page.goto(query);
  await expect(start(page)).toBeVisible({ timeout: 20000 });
  await start(page).click();
  await expect(page.getByRole('heading', { name: 'What are we planning?' })).toBeVisible();
};

const goPlace = async (page, id) => {
  const place = page.locator(`[data-shell-tab="${id}"]:visible, [data-shell-place="${id}"]:visible`).first();
  if (!(await place.count())) await openShellMenu(page);
  await place.click();
};

// Everything she can read or hear: the page, its names, and the tab title.
const everythingSaid = (page) => page.evaluate(() => [
  document.title,
  document.body.innerText,
  ...[...document.querySelectorAll('[aria-label], [title]')].map((e) => (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('title') || '')),
].join('\n'));

const namesNoSample = async (page, where) => {
  expect(await everythingSaid(page), `${where} says the sample's plan`).not.toMatch(STRANGER);
};

test('Create, for a new host, shows no sample plan around it', async ({ page }) => {
  await arrive(page);
  await page.waitForTimeout(1500);
  await namesNoSample(page, 'Create');
  await expect(page.locator('[data-side-section], [data-shell-plan]')).toHaveCount(0);
});

// The upright iPad's top bar, menu dot and "Then, in order" rows (depth look, 12/26/2026) read the open plan too; elsewhere this is the same rule on that look.
test('Create in the depth look says nothing of the sample, and its slide-in menu still closes', async ({ page }) => {
  await arrive(page, '?neu=1');
  await page.waitForTimeout(1500);
  await namesNoSample(page, 'Create in the depth look');
  await expect(page.locator('[data-side-section], [data-shell-plan], [data-side-now], [data-shell-dot], .shell-pane-plan')).toHaveCount(0);
  if (!(await page.locator('[data-shell-menu]').count())) return;   // only the one-pane iPad has the slide-in menu
  await openShellMenu(page);
  await page.locator('[data-shell-close]').click();
  await expect(page.locator('[data-shell-menu]')).toHaveAttribute('aria-expanded', 'false');
});

for (const id of PLACES) {
  test(`a new host who opens "${id}" before making a plan gets the welcome, not a stranger’s plan`, async ({ page }) => {
    await arrive(page);
    await goPlace(page, id);
    await expect(start(page)).toBeVisible();
    await expect(explore(page)).toBeVisible();
    await namesNoSample(page, id);
    // Nothing was recorded about a plan she never opened.
    expect(await page.evaluate(() => Object.keys(localStorage)
      .filter((k) => /^ngw-hostv2-patch-|^ngw-return-snap-|^ngw-hostv2-last-event$|^ngw-v2-welcomed$/.test(k)))).toEqual([]);
  });
}

test('the words she typed are still there when she comes back from the welcome', async ({ page }) => {
  await arrive(page);
  const box = page.locator('[role="main"] textarea, [role="main"] input[type="text"]').first();
  await box.fill('crab feast for 20');
  await goPlace(page, 'plan');
  await start(page).click();
  await expect(box).toHaveValue('crab feast for 20');
  // …and a reload mid-sentence does not hand her the sample either.
  await page.reload();
  await expect(box).toHaveValue('crab feast for 20', { timeout: 20000 });
  await page.waitForTimeout(1500);
  await namesNoSample(page, 'Create after a reload');
});

// The sidebar's Settings stays on Create: it opens, and it names no sample.
test('Settings, opened from the sidebar on Create, names no sample', async ({ page }) => {
  await arrive(page);
  await openShellMenu(page);   // the one-pane iPad keeps the same sidebar behind its menu key
  const settings = page.locator('.srail [data-settings-key]');
  const hasSide = await page.locator('[data-shell-side]').count() > 0;
  await expect(settings).toHaveCount(hasSide ? 1 : 0);
  if (!hasSide) return;
  await settings.click();
  await sheetSettled(page);
  await namesNoSample(page, 'Settings');
});

test('the sample is still there when she chooses it, and it says Sample', async ({ page }) => {
  await arrive(page);
  await goPlace(page, 'plan');
  await explore(page).click();
  await settled(page);
  await expect(page.locator('[data-sample-event]').first()).toBeVisible();
  expect(await everythingSaid(page)).toMatch(STRANGER);
  // Chosen once, it stays chosen.
  await page.reload();
  await settled(page);
  await expect(start(page)).toHaveCount(0);
  await expect(page.locator('[data-sample-event]').first()).toBeVisible();
});
