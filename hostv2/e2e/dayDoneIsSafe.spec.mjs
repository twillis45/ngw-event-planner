// ─── DONE IS SAFE ON THE DAY (owner, 12/26/2026: "Close gaps and go with recommendations") ──
// One Done writes one moment: the one the screen shows. A second tap inside the
// guard is the same tap. The toast says what was marked and offers Undo, which
// puts back the tick and the time it was tapped.
import fs from 'node:fs';
import { test, expect, settled, goToStage } from './fixtures.mjs';
import { bootDay, ROS, DONE_UP_TO, TODAY, LIVE } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const PHONE = { width: 390, height: 844 };
const AT = TODAY + 'T15:41:00';
const stored = (page) => page.evaluate(() => {
  const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
  return { done: Object.keys(e.rosDone || {}).filter((k) => e.rosDone[k]), at: e.rosDoneAt || {} };
});
const NOW_ID = ROS[DONE_UP_TO].id;            // 3:45 PM, "First plates off the grill"
const NEXT_ID = ROS[DONE_UP_TO + 1].id;
const DONE_SEED = ROS.slice(0, DONE_UP_TO).map((r) => r.id);

const openDay = async (page, neu = true) => {
  await bootDay(page, PHONE);
  if (!neu) { await page.goto('?elegant=1&theme=dark'); await settled(page); }
  const go = page.locator('[data-neu-calm-go]'); if (neu && await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await settled(page);
};
const doneKey = (page) => page.locator('[data-neu-live-done]');
// A finger, not a script: two presses at the same spot, a third of the guard apart.
const doubleTap = async (page, key) => {
  await key.scrollIntoViewIfNeeded();
  const b = await key.boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(TOK.input.repeatTapMs / 3);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const stampIsNow = (at) => expect(at).toBe(new Date(AT).toISOString());

test('Done says what it marked, saves when, and Undo puts both back', async ({ page }) => {
  await openDay(page);
  await doneKey(page).click();
  await expect(page.locator('.toast.on')).toContainText('Marked done: First plates off the grill');
  let s = await stored(page);
  expect(s.done.sort()).toEqual([...DONE_SEED, NOW_ID].sort());
  stampIsNow(s.at[NOW_ID]);
  await page.locator('.toast.on .toast-undo').click();
  await expect(page.locator('[data-neu-live-count]')).toContainText(DONE_UP_TO + ' of ' + ROS.length + ' done');
  s = await stored(page);
  expect(s.done.sort()).toEqual([...DONE_SEED].sort());
  expect(s.at).toEqual({});
});

test('a double tap marks one moment; a later tap marks the next', async ({ page }) => {
  await openDay(page);
  await doubleTap(page, doneKey(page));
  expect((await stored(page)).done).toHaveLength(DONE_UP_TO + 1);
  await page.waitForTimeout(TOK.input.repeatTapMs + 100);
  await doneKey(page).click();
  expect((await stored(page)).done.sort()).toEqual([...DONE_SEED, NOW_ID, NEXT_ID].sort());
});

test('Done marks the moment the dial shows, then returns to now; a done one cannot be marked again', async ({ page }) => {
  await openDay(page);
  const later = page.locator('[data-neu-dial] .neu-dial-turn button[aria-label="Later"]');
  await later.click(); await later.click();
  const shown = ROS[DONE_UP_TO + 2];
  await expect(page.locator('.neu-dial-t')).toContainText(shown.segment.slice(0, 12));
  await doneKey(page).click();
  const s = await stored(page);
  expect(s.done.sort()).toEqual([...DONE_SEED, shown.id].sort());
  await expect(page.locator('[data-neu-live-back]')).toHaveCount(0);
  await expect(page.locator('.neu-dial-t')).toContainText('First plates off the grill');
  const earlier = page.locator('[data-neu-dial] .neu-dial-turn button[aria-label="Earlier"]');
  await earlier.click();
  await expect(doneKey(page)).toBeDisabled();
});

test('the look without the depth flag: a double tap on the now card marks one, with Undo', async ({ page }) => {
  await openDay(page, false);
  const key = page.locator('#ros-now button.cta');
  await doubleTap(page, key);
  const s = await stored(page);
  expect(s.done).toHaveLength(DONE_UP_TO + 1);
  stampIsNow(s.at[NOW_ID]);
  await expect(page.locator('.toast-undo').first()).toBeVisible();
});
