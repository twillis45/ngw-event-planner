// ─── AFTER ON A WIDE SCREEN: TWO PANES (?neu=1; canvas BX-after-D 1440x900 and BX-after-IL 1180x820, owner 12/12/2026) ──
// The canvas puts "every step done" (AF6) beside "one lesson" (AF5): the steps on the left plate, the step you are on on the
// right plate. Here the left plate is every step as a well with its light and what it came to; a tap on a row changes the right
// plate in place (no navigation, no sheet). Sizes and gaps are MEASURED against neuTokens.json; every screen is saved to
// review-shots/bxa-after/ and the nothing-is-covered audit (R7) runs on each plate. Made-up plan only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/bxa-after/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ name: '1440x900', width: 1440, height: 900 }, { name: '1180x820', width: 1180, height: 820 }];
const PAST = {
  id: 'e2e-bxa-after', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g7', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '555-0107' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};
const px = (n) => n + 'px';
const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
};
const css = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const shot = async (page, vp, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + vp.name + '-' + name + '.png' }); };
// polled: the app's own saved line (Undo) floats over the board for a few seconds after a save, then goes; the audit reads the board at rest
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);

for (const vp of VIEWPORTS) test('After, two panes, at ' + vp.name, async ({ page }) => {
  await boot(page, vp);
  const here = page.locator('[data-after-neu]');
  await expect(here).toBeVisible({ timeout: 15_000 });

  await test.step('two plates side by side, on the tokens', async () => {
    await expect(page.locator('.neu-bxp')).toHaveCount(2);
    const [a, b] = await page.locator('.neu-bxp').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width }; }));
    const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests": the column rule's widths (fixtures.mjs)
    expect(Math.abs(a.t - b.t), 'the plates share a top').toBeLessThanOrEqual(1);
    expect(Math.round(b.l - a.r), 'the gap between the plates is the token').toBe(TOK.space.gapWide);
    expect(Math.abs(a.w - col.first), 'first plate width (' + a.w + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(b.w - col.second), 'second plate width (' + b.w + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.l - col.left) + Math.abs(b.r - col.right), 'the two plates fill the frame').toBeLessThanOrEqual(0.5);
    expect(await css(page, '.neu-bxp', 'borderTopLeftRadius')).toBe(px(TOK.radius.pane));
    expect(await css(page, '.neu-bxp', 'paddingLeft')).toBe(px(TOK.space.panePad));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  await test.step('the left plate lists every step, each a well with a light; the right plate is the step you are on', async () => {
    const rows = page.locator('[data-after-steps] .neu-af-row');
    await expect(rows).toHaveCount(4);
    for (const h of await rows.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(TOK.size.tap);
    await expect(here).toHaveAttribute('data-after-shown', 'turnout');
    await expect(page.locator('[data-after-detail] [data-turnout-record]')).toBeVisible();
    await audit(page, '[data-after-steps]', 'the steps plate');
    await audit(page, '[data-after-detail]', 'the step plate');
    await shot(page, vp, '1-turnout');
  });

  await test.step('one tap on a row changes the right plate in place', async () => {
    await page.locator('[data-after-steps] [data-step-row="recap"]').click();
    await expect(here).toHaveAttribute('data-after-shown', 'recap');
    await expect(page.locator('[data-after-detail] #v2-recap-note')).toBeVisible();
    await expect(page.locator('[data-after-steps] [data-step-row="recap"]')).toHaveAttribute('aria-current', 'true');
    await page.locator('[data-after-steps] [data-step-row="thanks"]').click();
    await expect(here).toHaveAttribute('data-after-shown', 'thanks');
    await expect(page.locator('[data-after-detail] .neu-af-token').first()).toBeVisible();
    await expect(page.locator('[data-after-detail] [data-thanks-all]')).toHaveText('Mark all 3 thanked');   // the whole list is still one key
    await audit(page, '[data-after-detail]', 'the thank-yous plate');
    await shot(page, vp, '2-thanks');
  });

  await test.step('one lit key on the whole screen, and nothing covers a control', async () => {
    expect(await page.locator('[data-after-neu] .neu-af-cta:visible').count()).toBe(1);
    expect.soft(await neuAudit(page, '[data-after-neu]'), 'whole screen').toEqual([]);
  });

  await test.step('all done: the all-done plate on the left, the last step on the right', async () => {
    await page.locator('[data-after-detail] [data-thanks-all]').click();
    await page.locator('[data-after-steps] [data-step-row="turnout"]').click();
    await page.locator('[data-turnout-record]').click();
    await page.locator('[data-after-steps] [data-step-row="recap"]').click();
    await page.locator('#v2-recap-note').fill('What a night. Thank you all.');
    await page.locator('[data-recap-publish]').click();
    await page.locator('[data-after-steps] [data-step-row="lesson"]').click();
    await page.locator('#v2-lesson').fill('Start the grill an hour earlier.');
    await page.locator('[data-lesson-save]').click();
    await expect(here).toHaveAttribute('data-after-all', '');
    await expect(page.locator('[data-after-steps] .neu-af-done')).toBeVisible();
    await expect(here).toHaveAttribute('data-after-shown', 'lesson');                          // AF5 beside AF6
    expect(await page.locator('[data-after-steps] .neu-light.is-done').count()).toBeGreaterThanOrEqual(4);
    await audit(page, '[data-after-steps]', 'the all-done plate');
    await shot(page, vp, '3-done');
  });
});
