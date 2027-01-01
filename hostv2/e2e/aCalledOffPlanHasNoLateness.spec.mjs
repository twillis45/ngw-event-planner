// Owner, 1/1/2027 ("hide them"): a called-off plan shows no late items and no risk rows, on Your plan, Calls to make, People
// you're hiring, the checklist, the money and the calendar. The records stay. Turned back on, the lateness returns.
import { test, expect, dateIn, openSectionByName } from './fixtures.mjs';

const EV = (off) => ({
  id: 'cust-off', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-10-01', date: dateIn(10), startTime: '15:00', startTimeSource: 'host',
  guestMode: 'list', guests: [{ id: 'g1', name: 'Ana', phone: '303-555-0101' }], totalBudget: 900, budget: [],
  timeline: [{ id: 't1', task: 'Order the cake', done: false, leadDays: -30 }],
  vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', cost: 400, phone: '303-555-0102', depositAmt: 100, depositDueDate: dateIn(-9), payDueDate: dateIn(-3),
    promises: [{ key: 'p1', promiseKey: 'p1', promiseText: 'send the menu', dueDate: dateIn(-6), status: 'promised' }] }],
  ...(off ? { calledOff: { at: '2027-01-01T00:00:00Z', words: '' } } : {}),
});
const LATE = /\b\d+ late\b|days? late\b|\blate \(|\bLate\b|overdue|past due|was due|Worth having a plan|What could go wrong|\bRisks\b|\bIf (guest|a guest|food|final|a vendor|bad)|Needs you|days? out\b/;
const PAGES = ['Your plan', 'Calls to make', 'People you’re hiring', 'Your checklist', 'Your money', 'Calendar'];

async function walk(page, url, width) {
  const seen = {};
  for (const name of PAGES) {
    await page.goto(url);
    await expect(page.locator('.splash')).toHaveCount(0);
    await page.waitForTimeout(1200);
    await page.keyboard.press('Escape');
    // A late plan in the depth look opens on its "One thing first" cover, which can arrive a moment later: close it too.
    const calm = page.locator('[data-neu-calm]');
    if (url.includes('neu=1')) await calm.waitFor({ timeout: 3000 }).catch(() => {});
    if (await calm.count()) { await page.keyboard.press('Escape'); await expect(calm).toHaveCount(0); }
    const places = page.getByRole('button', { name: 'Show places' });
    if (await places.isVisible()) await places.click();
    const yourPlan = page.getByRole('button', { name: 'Your plan', exact: true }).first();
    if (name === 'Your plan') await yourPlan.click();
    else if (await page.locator('.srail-row').filter({ hasText: name }).filter({ visible: true }).count() || width < 600) await openSectionByName(page, name);
    else { await yourPlan.click(); await page.getByRole('button', { name: new RegExp('^' + name) }).filter({ visible: true }).first().click(); }
    if (name !== 'Your plan') await expect(page.locator('#sheet-title, [data-parts-kit], [role="complementary"], aside').filter({ visible: true }).first()).toBeVisible();
    await page.waitForTimeout(600);
    seen[name] = await page.locator('body').innerText();
  }
  return seen;
}

for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    for (const [state, off] of [['called off', true], ['on', false]]) {
      test(`${state}, ${look}, ${width}`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ reducedMotion: 'reduce' });   // the late plan's lights pulse; a pulsing key is never "stable"
        page.setDefaultTimeout(20_000);
        await page.addInitScript((e) => {
          if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
          localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
          localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
        }, EV(off));
        const seen = await walk(page, url, width);
        if (off) {
          for (const [name, text] of Object.entries(seen)) expect(text.split('\n').filter((l) => LATE.test(l)), name).toEqual([]);
          expect(seen['People you’re hiring']).toContain('Bay Catering');   // the record stays: she still has to cancel
          return;
        }
        expect(Object.values(seen).join('\n')).toMatch(/days? late|\d+ late/);   // the control: this plan is late
        // Called off, then put back on: the same plan is late again.
        await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); l[0].calledOff = { at: '2027-01-01T00:00:00Z', words: '' }; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l)); });
        await page.goto(url); await expect(page.locator('[data-plan-off]').first()).toBeVisible();
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'It’s back on' }).first().click();
        await page.getByRole('button', { name: 'Put it back on' }).click();
        await expect(page.locator('[data-plan-off]')).toHaveCount(0);
        expect(Object.values(await walk(page, url, width)).join('\n')).toMatch(/days? late|\d+ late/);
      });
    }
  }
}
