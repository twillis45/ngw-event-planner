// ─── THE SPINE READS THE PHASES THE PATH READS (orchestrator, 12/2/2026) ─────
//
// The preview's phase spine read run-of-show rows that carry no _min (the
// playbook drops its sort helper; the host's own rows never had one), so it
// bucketed by kind alone: a host's own rows all landed in "The event" and the
// spine hid. It now reads lib/partPathsDay daySpine, the path's own reader:
// minutes from each row's time, anchored on her start time. For everyone, flag
// or not (owner, 12/2/2026: "Approve the spine for everyone").
import { test, expect, settled, goToStage, dateIn } from './fixtures.mjs';

const party = { id: 'spine-host', type: 'Birthday', name: 'Spine probe', date: dateIn(10), startTime: '18:00', startTimeSource: 'host',
  guestMode: 'count', guestCount: 20, guests: [], vendors: [], budget: [], timeline: [], rosEdited: true,
  ros: [
    { id: 'p1', time: '14:00', segment: 'Set up the tables' },
    { id: 'p2', time: '18:00', segment: 'Guests arrive' },
    { id: 'p3', time: '19:00', segment: 'Dinner' },
    { id: 'p4', time: '20:30', segment: 'Cake' },
  ] };

const seed = (page) => page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  }, party);

test('without ?parts=new too: her own rows show Setup, Doors and The event', async ({ page }) => {
  await seed(page);
  await page.goto('?elegant=1');
  await settled(page);
  await goToStage(page, 'The Day');
  await settled(page);
  const spine = page.locator('[data-day-spine]');
  await expect(spine).toHaveCount(1);
  expect(await spine.locator('[data-phase]').evaluateAll((els) => els.map((e) => e.getAttribute('data-phase')))).toEqual(['setup', 'doors', 'program']);
});

test('her own rows: the spine shows Setup, Doors and The event', async ({ page }) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  }, party);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await goToStage(page, 'The Day');
  await settled(page);
  const spine = page.locator('[data-day-spine]');
  await expect(spine).toHaveCount(1);
  await expect(spine.locator('[data-phase]')).toHaveCount(3);
  expect(await spine.locator('[data-phase]').evaluateAll((els) => els.map((e) => e.getAttribute('data-phase')))).toEqual(['setup', 'doors', 'program']);
  await expect(spine).toContainText('4 beats to go');
});
