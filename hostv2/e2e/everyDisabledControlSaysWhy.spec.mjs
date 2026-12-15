// ─── A DISABLED CONTROL SAYS WHY (dead-ends audit F5, 12/14/2026) ────────
// One pattern (src/whyOff.jsx): while a control is off it carries a title and an aria-describedby that points at a line saying what is
// missing. Measured on the controls that pattern covers, on the screens where each is reachable with no input: Ask's "Ask". Every disabled button there must name a reason that exists in the page.
import { test, expect, settled } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const boot = async (page) => {
  await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, EV);
  await page.goto('?elegant=1&theme=dark');
  await settled(page);
};
const unexplained = (page, scope) => page.locator(scope + ' button:disabled').evaluateAll((els) => els.filter((b) => {
  const id = b.getAttribute('aria-describedby'); const d = id && document.getElementById(id);
  return !(d && (d.textContent || '').trim().length > 3 && b.getAttribute('title'));
}).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()));

test('the Ask sheet: "Ask" with an empty question says what it needs', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('Control+k');
  await expect(page.locator('.palette .palette-input')).toBeFocused();
  await page.keyboard.type('ask');
  await page.keyboard.press('Enter');
  await expect(page.locator('#sheet-title')).toHaveText('Ask No Guesswork', { timeout: 8000 });
  const ask = page.getByRole('button', { name: /^Ask$/ }).first();
  await expect(ask).toBeDisabled();
  expect(await ask.getAttribute('aria-describedby'), 'it points at a reason').toBeTruthy();
  await expect(page.locator('#why-ask')).toBeVisible();
  expect(await unexplained(page, '[role="dialog"]'), 'no disabled button in the sheet lacks a reason').toEqual([]);
  await page.locator('.sheet input.field').first().fill('Is there parking?');
  await expect(page.locator('#why-ask'), 'the reason goes when the question is typed').toHaveCount(0);
});
