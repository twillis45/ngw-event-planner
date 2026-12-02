// ─── THE DAY HAS ITS PATH (Wave 3 spec §4a, frozen 12/1/2026; ?parts=new) ───
//
// The owner: "Build The Day". Behind ?parts=new The Day reads like every part
// page: "Start to finish", the day's own phases with what is left, one lit.
// The lit step is the phase of the cue the clock is on, the one the now card's
// button acts on, so the page still lights one button and the step and the
// button cannot disagree. A preview lights no step. Without the flag nothing
// changes.
import { test, expect } from './fixtures.mjs';
import { OWN, MOMENTS, openStage } from './theDayStageFixture.mjs';
import { settled } from './fixtures.mjs';

const boot = async (page, at, query = '') => {
  await page.clock.setFixedTime(new Date(at));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', 'light');
  }, OWN);
  await page.goto('?elegant=1&theme=light' + query);
  await settled(page);
  await page.waitForTimeout(500);
  await openStage(page, 'The Day');
};

const litLabels = () => {
  const probe = document.createElement('div');
  probe.style.backgroundImage = 'var(--cta-grad)';
  document.body.appendChild(probe);
  const lit = getComputedStyle(probe).backgroundImage;
  probe.remove();
  return [...document.querySelectorAll('button, a, [role="button"]')].filter((e) => {
    if (!e.getClientRects().length || e.closest('.sheet, [inert], [aria-hidden="true"]')) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && cs.backgroundImage === lit;
  }).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40));
};

test('on the day, Start to finish lights the step the now card is in, and one button', async ({ page }) => {
  await boot(page, MOMENTS.during, '&parts=new');
  const path = page.locator('[data-day-path]');
  await expect(path).toBeVisible();
  await expect(path.getByRole('heading', { name: 'Start to finish' })).toBeVisible();
  // One step lit, and it is a phase of the day, not the day-of list.
  const lit = path.locator('[aria-current="step"]');
  await expect(lit).toHaveCount(1);
  expect(await lit.getAttribute('data-step')).not.toBe('before');
  await expect(lit).toContainText('Now ·');
  // The now card is still the one button the lit step acts on.
  await expect(page.locator('#ros-now')).toBeVisible();
  expect((await page.evaluate(litLabels)).length).toBeLessThanOrEqual(1);
});

test('ticking the cue moves the count on its step', async ({ page }) => {
  await boot(page, MOMENTS.during, '&parts=new');
  const lit = page.locator('[data-day-path] [aria-current="step"]');
  const before = await lit.locator('.val').innerText();
  await page.locator('#ros-now button.cta').click();
  await settled(page);
  const step = page.locator('[data-day-path] [data-step="' + (await lit.getAttribute('data-step')) + '"]');
  await expect(step.locator('.val')).not.toHaveText(before);
});

test('the day before, the path shows and nothing is lit as now', async ({ page }) => {
  await boot(page, MOMENTS.dayBefore, '&parts=new');
  const path = page.locator('[data-day-path]');
  await expect(path).toBeVisible();
  await expect(path.locator('[data-state="now"]')).toHaveCount(0);
});

test('without ?parts=new The Day is unchanged: no path', async ({ page }) => {
  await boot(page, MOMENTS.during);
  await expect(page.locator('#ros-now')).toBeVisible();
  await expect(page.locator('[data-day-path]')).toHaveCount(0);
});
