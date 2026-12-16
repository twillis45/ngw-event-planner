// The checks every next-through surface shares (nextThrough.js). A surface passes its own `titleOf`
// (the open item's name), the names in the list's visible order, and the index it opened on.
import { expect } from './fixtures.mjs';
import { swipe } from './_swipe.mjs';

export const pos = (page) => page.locator('[data-sib-pos]').first();
export const nextKey = (page) => page.locator('[data-sib-next]').first();
export const prevKey = (page) => page.locator('[data-sib-prev]').first();

/** Click Next and Previous across the list: names follow the list's order, the count follows, the ends stop (no wrap). */
export async function walkWithKeys(page, { titleOf, names, from = 0 }) {
  const n = names.length;
  expect(await titleOf()).toBe(names[from]);
  await expect(pos(page)).toHaveText(`${from + 1} of ${n}`);
  for (let i = from + 1; i < n; i += 1) {
    await nextKey(page).click();
    await expect.poll(titleOf).toBe(names[i]);
    await expect(pos(page)).toHaveText(`${i + 1} of ${n}`);
  }
  await expect(nextKey(page)).toBeDisabled();            // last: no Next, no wrap
  for (let i = n - 2; i >= from; i -= 1) {
    await prevKey(page).click();
    await expect.poll(titleOf).toBe(names[i]);
  }
}

/** Both keys are 44px or more, and the labels name where they land. */
export async function keysAreSizedAndNamed(page, noun, n, at) {
  for (const k of [prevKey(page), nextKey(page)]) {
    const b = await k.boundingBox();
    expect(Math.round(b.width), 'key width').toBeGreaterThanOrEqual(44);
    expect(Math.round(b.height), 'key height').toBeGreaterThanOrEqual(44);
  }
  if (at < n - 1) await expect(nextKey(page)).toHaveAttribute('aria-label', `Next ${noun}, ${at + 2} of ${n}`);
  if (at > 0) await expect(prevKey(page)).toHaveAttribute('aria-label', `Previous ${noun}, ${at} of ${n}`);
}

/** Arrows move; at the first item Left stays; focus in a text field keeps the arrows for the cursor. */
export async function arrowKeys(page, { titleOf, names, from }) {
  await page.keyboard.press('ArrowRight');
  await expect.poll(titleOf).toBe(names[from + 1]);
  // A surface may put the cursor in a field after a step (the shopping line does, for the next price): there the arrows are the cursor's.
  await page.waitForTimeout(500);                                   // the next price box takes focus a frame or two after the step
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('ArrowLeft');
  await expect.poll(titleOf).toBe(names[from]);
}

/** A finger: left = next, right = previous; short, mostly vertical and edge-started moves do nothing. */
export async function touchRules(page, { stage, titleOf, names, from }) {
  const b = await stage.boundingBox();
  const y = b.y + Math.min(b.height / 2, 200); const mid = b.x + b.width / 2;
  await swipe(page, { from: { x: mid + 60, y }, to: { x: mid - 80, y } });
  await expect.poll(titleOf).toBe(names[from + 1]);
  await swipe(page, { from: { x: mid - 60, y }, to: { x: mid + 80, y } });
  await expect.poll(titleOf).toBe(names[from]);
  await swipe(page, { from: { x: mid + 10, y }, to: { x: mid - 20, y } });                       // too short
  await swipe(page, { from: { x: mid + 40, y: y - 60 }, to: { x: mid - 20, y: y + 60 } });       // mostly vertical
  await swipe(page, { from: { x: 6, y }, to: { x: 6 + 120, y } });                               // starts at the screen edge: the back gesture's
  await swipe(page, { from: { x: mid + 60, y }, to: { x: mid - 80, y } });
  await expect.poll(titleOf).toBe(names[from + 1]);                                              // exactly one step in all that
}
