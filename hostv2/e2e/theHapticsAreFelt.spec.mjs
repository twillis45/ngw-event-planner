// ─── EVERY BUZZ IS LONG ENOUGH TO FEEL, AND OFF MEANS OFF (owner 12/15/2026: "I don't feel any feedback on samsung for haptic") ───
// navigator.vibrate is spied in Chromium. Calls verified here; felt-on-device NOT verified (no Samsung in this harness).
import { test, expect } from '@playwright/test';
import { settled, wheelAt } from './fixtures.mjs';

const FLOOR = 25;
const spy = (page) => page.addInitScript(() => {
  window.__v = [];
  navigator.vibrate = (p) => { window.__v.push({ p, t: Math.round(performance.now()), vis: document.visibilityState }); return true; };
});
const pulses = (p) => (Array.isArray(p) ? p : [p]).filter((_, i) => i % 2 === 0);

const open = async (page, off = false) => {
  await page.addInitScript((o) => { try { localStorage.clear(); if (o) localStorage.setItem('ngw-haptics', '0'); } catch {} }, off);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?neu=1&elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await settled(page);
};

test('a press on a key buzzes, once per press, and every pulse clears the floor', async ({ page }) => {
  await spy(page); await open(page);
  await page.evaluate(() => { window.__v.length = 0; });
  const door = page.getByRole('button', { name: /answer a few quick questions/i });
  await door.click();
  const calls = await page.evaluate(() => window.__v);
  console.log('HAPTIC CALL TABLE (press on a button):', JSON.stringify(calls));
  expect(calls.length, 'a press on a key vibrates').toBeGreaterThanOrEqual(1);
  for (const c of calls) for (const ms of pulses(c.p)) expect(ms, JSON.stringify(c)).toBeGreaterThanOrEqual(FLOOR);
  for (const c of calls) expect(c.vis).toBe('visible');
});

test('the Haptics switch off means no vibration at all', async ({ page }) => {
  await spy(page);
  await open(page, true);
  await page.evaluate(() => { window.__v.length = 0; });
  await page.getByRole('button', { name: /answer a few quick questions/i }).click();
  expect(await page.evaluate(() => window.__v.length)).toBe(0);
});

test('reduced motion means no vibration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await spy(page); await open(page);
  await page.evaluate(() => { window.__v.length = 0; });
  await page.getByRole('button', { name: /answer a few quick questions/i }).click();
  expect(await page.evaluate(() => window.__v.length)).toBe(0);
});

test('hover and scroll never vibrate', async ({ page }) => {
  await spy(page); await open(page);
  await page.evaluate(() => { window.__v.length = 0; });
  await page.mouse.move(100, 300);
  // WEAKER IN MOBILE WEBKIT: no real wheel there; wheelAt sends a wheel event and scrolls by script, so "scroll never vibrates" is
  // checked against the page's scroll, not the browser's wheel handling.
  await wheelAt(page, 200, 400, 0, 300);
  expect(await page.evaluate(() => window.__v.length)).toBe(0);
});
