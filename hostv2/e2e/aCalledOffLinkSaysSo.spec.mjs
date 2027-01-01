// An old link to a called-off plan (audit batch 4, words approved 1/1/2027):
// it says so and asks for nothing.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const OFF = { words: 'We’ll find another day.' };
const mock = async (page, path, json) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}${path}`, (r) => r.fulfill({ status: 200, json }));
};

test('the guest sees it is off, her words, and no reply form', async ({ page }) => {
  await page.addInitScript((off) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'cust-off', guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [], createdAt: '2026-11-01', name: 'Maya’s birthday', type: 'Birthday', date: '2027-06-12',
      startTime: '15:00', startTimeSource: 'host', venue: 'Cheesman Park', hostName: 'Casey', guestCount: 10, totalBudget: 500, calledOff: off }]));
    localStorage.setItem('ngw-v2-splash-seen', '1');
  }, OFF);
  await page.goto('?invite-preview=cust-off');
  const off = page.locator('[data-called-off]');
  await expect(off).toContainText('This party is off.');
  await expect(off).toContainText('It was set for Saturday, June 12.');
  await expect(off).toContainText(OFF.words);
  await expect(off).toContainText('Casey');
  await expect(page.getByRole('button')).toHaveCount(0);
  await expect(page.getByText(/days? to go|Add to calendar/)).toHaveCount(0);
});

test('family', async ({ page }) => {
  const code = 'fam-' + 'c'.repeat(28);
  await mock(page, `/api/public/family/${code}`, { ok: true, plan: { name: 'Ada’s repast', type: 'Repast', date: '2027-06-12', hostName: 'Casey', calledOff: OFF } });
  await page.goto('?family=' + code);
  const off = page.locator('[data-surface="family-off"]');
  await expect(off).toContainText('This gathering is off.');
  await expect(off).toContainText('It was set for Saturday, June 12.');
  await expect(off).toContainText(OFF.words);
});

test('helper', async ({ page }) => {
  await mock(page, '/api/public/helper/h-off', { ok: true, helper: { helperName: 'Jordan', hostName: 'Casey', eventName: 'Maya’s birthday', type: 'Birthday',
    eventDate: '2027-06-12', calledOff: OFF, jobs: [{ kind: 'task', label: 'Bring ice' }] } });
  await page.goto('?helper=h-off');
  await expect(page.locator('[data-surface="helper-off"]')).toContainText('This party is off. You don’t need to do anything. Thank you for offering to help.'.split('. ')[0]);
  await expect(page.locator('[data-surface="helper-off"]')).toContainText('You don’t need to do anything. Thank you for offering to help.');
  await expect(page.getByRole('button')).toHaveCount(0);
});

test('vendor', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ngw-v2-splash-seen', '1'));
  await mock(page, '/api/public/vendor-brief/vb-off', { ok: true, brief: { vendorName: 'Bay Catering', eventName: 'Maya’s birthday', eventDate: '2027-06-12', hostName: 'Casey', calledOff: true } });
  await page.goto('?vendor=vb-off');
  const off = page.locator('[data-surface="vendor-off"]');
  await expect(off).toContainText('This event is off.');
  await expect(off).toContainText('Casey will be in touch about your booking.');
  await expect(page.getByRole('button')).toHaveCount(0);
});
