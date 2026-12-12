// ─── THE HANDOFF (?neu=1; canvas P1, owner 12/12/2026: "do the fix batch first, then the handoff") ─────────────────────────
// When a step is done, the finished card visibly becomes progress: it flies into the step lights (bloom, 360ms), the light
// lands, and the next step rises (settle, 240ms). Measured, not looked at: the flight exists and is a decoration (aria-hidden, inert,
// never takes a tap), it ends and leaves nothing behind, the new step rises, and under reduced motion there is no flight at all.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const SHOTS = new URL('../review-shots/handoff/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const yes = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com' }));
const PAST = { id: 'e2e-handoff', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', guests: yes(12), vendors: [] };

const boot = async (page, reduced) => {
  await page.setViewportSize({ width: 390, height: 844 });
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await page.getByLabel('Number who came').fill('12');
};

test('a finished step flies into the step lights, then leaves nothing behind', async ({ page }) => {
  await boot(page, false);
  await page.locator('[data-turnout-record]').click();
  const ghost = page.locator('[data-handoff-ghost]');
  await ghost.waitFor({ state: 'attached', timeout: 2000 });                                   // the finished card is in flight
  await page.screenshot({ path: SHOTS + 'in-flight-390.png' });
  expect(await ghost.getAttribute('aria-hidden')).toBe('true');                                // a decoration: never announced
  expect(await ghost.evaluate((el) => el.inert === true && getComputedStyle(el).pointerEvents === 'none')).toBe(true);   // never takes a tap
  expect(await ghost.evaluate((el) => el.querySelectorAll('[id]').length)).toBe(0);            // a clone must not duplicate an id
  await ghost.waitFor({ state: 'detached', timeout: TOK.motion.dur.bloom + 1500 });             // it lands and is gone
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible();
  await expect(page.locator('[data-after-neu] [data-vn-kick] .neu-dt-lights .is-done')).toHaveCount(1);   // the step that flew is the light that is lit
  expect(await neuAudit(page, '[data-after-neu]')).toEqual([]);                                // at rest nothing is covered, nothing overlaps
});

test('under reduced motion a finished step simply gives way to the next: no flight', async ({ page }) => {
  await boot(page, true);
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  expect(await page.locator('[data-handoff-ghost]').count()).toBe(0);
});
