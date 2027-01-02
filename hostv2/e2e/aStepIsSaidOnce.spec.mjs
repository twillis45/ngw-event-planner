// A STEP IS SAID ONCE, ON THE SCREEN (owner 1/2/2027): the calm screen and Next step, on a long late step the host typed. The headline says it whole,
// the card does not say it again, the key is only the act, and at the headline's four lines nothing is cut.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const STEP = 'Call the rental company about the forty folding chairs and the two long banquet tables for the backyard';
const EV = { id: 'once', name: 'Backyard supper', type: 'Dinner Party', createdAt: new Date(Date.now() - 60 * 864e5).toISOString(), date: dateIn(8), startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', totalBudget: 900, dietaryNoted: true, allergiesNoted: true, foodChoices: { menu: 'x', format: 'Family-style', alcohol: 'BYOB', help: 'Fully DIY', seating: 'Open' }, menuLocked: true, guests: [], vendors: [], budget: [], timeline: [{ id: 'c1', task: STEP, leadDays: -30, week: 'x', done: false, owner: '', category: 'planning', phase: 'planning' }] };

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`a long step is said once: ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    const calm = page.locator('[data-neu-calm-go]');
    await expect(calm).toBeVisible({ timeout: 20000 });
    await expect(page.locator('.neu-calm-ask')).toHaveText('One thing first: call the rental company' + STEP.slice('Call the rental company'.length) + '.');
    const lead = page.locator('.neu-calm-lt');
    if (await lead.filter({ visible: true }).count()) await expect(lead).toHaveText('Call the rental company');
    await calm.click();
    await expect(page.locator('h2.ask').first()).toHaveText(STEP + '.', { timeout: 15000 });
    await expect(page.locator('.hero-card h3')).toHaveCount(0);
    await expect(page.locator('.hero-card .cta:not(.soft), .shell-cta .cta:not(.soft)').filter({ visible: true }).first()).toHaveText('Call the rental company');
    // the headline is whole on the screen: at most four lines, nothing hidden
    const m = await page.locator('h2.ask').first().evaluate((el) => ({ lines: Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)), clipped: el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'visible' }));
    expect(m.lines).toBeLessThanOrEqual(4);
    expect(m.clipped).toBe(false);
  });
}
