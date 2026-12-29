// ─── A DOUBLE-TAP ON "MARK ALL" MUST NOT PUBLISH THE RECAP; A SKIP AND A THANKS NEVER BOTH STAND (?neu=1; reviewer 12/12/2026, fix 2) ──
// Defect 1 (data-affecting): the second tap of a quick double-tap on "Mark all N thanked" landed on the NEW recap step's lit
// Publish button and put the recap on the guest invite link. Taps at 0, 60, 150 and 300 ms after Mark all are made with the mouse at
// the same point (a finger's second tap), and the recap must stay unpublished; a deliberate tap later still publishes, once.
// Defect 8: one write that thanks a guest clears "skipped", and one that skips clears "thanked". Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { boot } from './a11yKit.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const event = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

const toThanks = async (page) => {
  await boot(page);
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
  await page.waitForTimeout(600);
};

for (const gap of [0, 60, 150, 300]) {
  test('a second tap ' + gap + ' ms after "Mark all" does not publish the recap', async ({ page }) => {
    await toThanks(page);
    const b = await page.locator('[data-thanks-all]').boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.click(x, y);
    if (gap) await page.waitForTimeout(gap);
    const under = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e ? (e.closest('[data-recap-publish]') ? 'PUBLISH' : e.className.toString().slice(0, 40)) : 'none'; }, [x, y]);
    await page.mouse.click(x, y);
    await page.waitForTimeout(700);
    console.log('DOUBLE TAP gap ' + gap + ' second tap landed on: ' + under + '; recapNote: ' + JSON.stringify(((await event(page)).recapNote || '').slice(0, 20)));
    expect((await event(page)).recapNote || '', 'the recap was published by a repeat tap').toBe('');
    await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible();
  });
}

test('a deliberate tap on Publish once the step has settled still publishes, and a second one writes nothing more', async ({ page }) => {
  await toThanks(page);
  await page.locator('[data-thanks-all]').click();
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible();
  await page.waitForTimeout(TOK.motion.dur.bloom + TOK.motion.dur.settle + 200);
  await page.locator('[data-recap-publish]').click();
  await expect.poll(async () => (await event(page)).recapNote || '').not.toBe('');
  const once = JSON.stringify(await event(page));
  await page.locator('[data-recap-publish]').click({ force: true }).catch(() => {});
  await page.waitForTimeout(400);
  expect(JSON.stringify(await event(page)), 'publishing twice writes once').toBe(once);
});

test('the keyboard is not held back: Enter on Publish right after the step arrives publishes', async ({ page }) => {
  await toThanks(page);
  await page.locator('[data-thanks-all]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible();
  // the key is disabled until the draft note is filled in (an effect, a frame after the step arrives): Enter is held back by that, never by the tap guard
  await expect(page.locator('[data-recap-publish]')).toBeEnabled();
  await page.locator('[data-recap-publish]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await event(page)).recapNote || '').not.toBe('');
});

// ─── DEFECT 8: THANKED AND SKIPPED NEVER STAND TOGETHER ──────────────────────────────────────────────────────────────
test('pressing Enter on a skipped token thanks it and clears skipped; skipping a thanked one clears thanked', async ({ page }) => {
  await toThanks(page);
  const tok = page.locator('.neu-af-tray').first().getByRole('button', { name: /^Guest Number0/ });
  await tok.focus();
  await page.keyboard.press('Shift+ArrowLeft');                                                    // skip
  await expect.poll(async () => (await event(page)).guests[0].thankYouSkipped).toBe(true);
  expect((await event(page)).guests[0].thankYouSent).not.toBe(true);
  await page.keyboard.press('Enter');                                                              // thank the skipped one
  await expect.poll(async () => (await event(page)).guests[0].thankYouSent).toBe(true);
  const g = (await event(page)).guests[0];
  expect(g.thankYouSkipped === true && g.thankYouSent === true, 'thanked and skipped together: ' + JSON.stringify([g.thankYouSent, g.thankYouSkipped])).toBe(false);
  await page.keyboard.press('Shift+ArrowLeft');                                                    // skip the thanked one
  await expect.poll(async () => (await event(page)).guests[0].thankYouSkipped).toBe(true);
  expect((await event(page)).guests[0].thankYouSent).not.toBe(true);
});

// Audit DL11 (12/29/2026): this asked for the skipped guest to be thanked too. A skip now stays a skip.
test('Mark all leaves a skipped guest skipped, and nobody is both', async ({ page }) => {
  await toThanks(page);
  const tok = page.locator('.neu-af-tray').first().getByRole('button', { name: 'Guest Number1', exact: true });
  await tok.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(async () => (await event(page)).guests[1].thankYouSkipped).toBe(true);
  await page.locator('[data-thanks-all]').click();
  await expect.poll(async () => (await event(page)).guests.every((g, i) => (i === 1 ? g.thankYouSkipped === true && g.thankYouSent !== true : g.thankYouSent === true))).toBe(true);
  const both = (await event(page)).guests.filter((g) => g.thankYouSent === true && g.thankYouSkipped === true).length;
  expect(both, 'guests both thanked and skipped').toBe(0);
});
