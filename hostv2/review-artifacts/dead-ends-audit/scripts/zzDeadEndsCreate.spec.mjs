// Creates one plan of each type the way a host does (typed in one sentence) and keeps the saved event for the crawler. Audit setup, not a product spec.
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const OUT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/data/';
const PLANS = {
  couples: 'Couples trip to Cancun, Mexico for 2, June 10-14, we are flying',
  wedding: 'Wedding for 120 guests at a vineyard in Charlottesville on October 9, budget $40000',
  birthday: 'Birthday party for my mom turning 60, 25 guests, at my house on May 15',
  elopement: 'Elopement in Sedona for 2 on May 22',
  group: 'Girls trip to Nashville March 6-9 for 8',
  retreat: 'Team retreat for 20 people in Asheville, June 3-5',
};
for (const [k, text] of Object.entries(PLANS)) {
  test('create ' + k, async ({ browser }) => {
    test.setTimeout(150_000);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
    await page.goto('./?elegant=1&neu=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(text);
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 40_000 });
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
    writeFileSync(OUT + 'event-' + k + '.json', JSON.stringify(ev, null, 1));
    console.log('CREATED', k, ev.type, 'timeline', (ev.timeline || []).length);
    await ctx.close();
  });
}
