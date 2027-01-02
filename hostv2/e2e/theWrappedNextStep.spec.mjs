// ─── NEXT STEP ONCE THE PLAN IS DONE, IN THE DEPTH LOOK (?neu=1; owner 12/12/2026: "needs redesign") ─────────────
// It was ~560px of editorial type and hairlines that lit "Save what worked" while its own line said something was owed. Now one status
// line, the title, the owed thing as one tappable row, two carved readouts and ONE lit key: what needs the host now. Measured at every
// viewport; every screen is saved to review-shots/wrapped/. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/wrapped/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 }, { name: '375x667', width: 375, height: 667 }, { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 }, { name: '1024x768', width: 1024, height: 768 }, { name: '1194x834', width: 1194, height: 834 }, { name: '1440x900', width: 1440, height: 900 },
];
const guest = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const DONE = { id: 'e2e-wrapped', name: 'Maya Restrepo’s Graduation Open House', type: 'Graduation Party', honoree: 'Maya Restrepo', createdAt: '2026-10-01', date: dateIn(-20), startTime: '14:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: [guest(1, 'Yes'), guest(2, 'Yes'), guest(3, 'Yes'), guest(4, 'Yes'), guest(5, 'Yes'), guest(6, 'No'), guest(7, 'No'), guest(8, 'Maybe')], vendors: [], budget: [], timeline: [] };

const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, DONE);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  // a phone has four tabs; a tablet or laptop has a sidebar with the same four places
  const tab = page.locator('[data-shell-tab="next"]');
  const side = page.getByRole('button', { name: 'Next step', exact: true });
  if (await tab.count()) await tab.first().click();
  else if (await side.count()) await side.first().click();
  else { await page.getByRole('button', { name: /^(Show places|Menu)$/ }).first().click(); await page.getByRole('button', { name: 'Next step', exact: true }).first().click(); }   // a portrait iPad keeps its places in a menu
  await expect(page.locator('[data-wrapped]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(400);
};

for (const vp of VIEWPORTS) {
  test('Next step, once the plan is done, in the depth look, at ' + vp.name, async ({ page }) => {
    await boot(page, vp);
    const w = page.locator('[data-wrapped]');
    await expect(w.locator('.neu-wr-title')).toHaveText('Maya’s day, done.');
    await expect(w.locator('[data-wrapped-guests] .neu-wr-value')).toHaveText('5 said yes');
    await expect(w.locator('[data-wrapped-guests] .neu-wr-sub')).toContainText('turnout itself wasn’t tracked');   // the honest line, unchanged
    expect(await w.locator('.neu-wr-read').count()).toBe(2);
    // minimal: it was ~560px; now a status line, a title, two readouts and a key
    const h = await w.evaluate((el) => el.getBoundingClientRect().height);
    expect(h, 'height of the wrapped block').toBeLessThan(vp.width <= 430 ? 420 : 460);
    // ONE lit key, and it is whatever needs the host now
    await expect(w.locator('.neu-af-cta')).toHaveCount(1);
    const owedRow = await w.locator('[data-wrapped-owed]').count();
    if (owedRow) {
      await expect(w.locator('.neu-af-cta')).toHaveText(/Settle up|See what’s due/);
      await expect(w.locator('[data-wrapped-save]')).not.toHaveClass(/neu-af-cta/);                   // saving what worked is raised, not lit, while something is owed
    } else {
      await expect(w.locator('.neu-af-cta')).toHaveText('Save what worked');
    }
    expect(await w.locator('.neu-af-cta').evaluate((el) => getComputedStyle(el).height)).toBe(TOK.size.cta + 'px');
    expect(await w.locator('.neu-wr-read').first().evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(TOK.radius.keyBig + 'px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // every control is at least 44px; the neumorphism standards hold (spacing, one light, contrast, one lit key)
    const small = await w.evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return { who: (el.textContent || '').trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
    expect(small, 'controls under 44px').toEqual([]);
    expect.soft(await neuAudit(page, '[data-wrapped]'), 'neumorphism standards on the wrapped Next step').toEqual([]);
    await page.screenshot({ path: SHOTS + 'wrapped-' + vp.name + '.png' });
    test.info().annotations.push({ type: 'state', description: owedRow ? 'something owed: the owed action is lit' : 'nothing owed: Save what worked is lit' });
  });
}

test('the lit key does what it says: owed goes to it, otherwise Save what worked goes to After', async ({ page }) => {
  await boot(page, VIEWPORTS[0]);
  const w = page.locator('[data-wrapped]');
  const owed = await w.locator('[data-wrapped-owed]').count();
  await w.locator('.neu-af-cta').click({ timeout: 8000 });
  await page.waitForTimeout(600);
  const seen = await page.evaluate(() => ({ sheets: [...document.querySelectorAll('[role=\"dialog\"], .sheet, [data-sheet], .sheetwrap')].map((e) => e.className.toString().slice(0, 30) + '|' + (e.getAttribute('role') || '') + '|' + Math.round(e.getBoundingClientRect().height)), after: !!document.querySelector('[data-after-page]'), owedRow: !!document.querySelector('[data-wrapped-owed]'), title: (document.querySelector('#sheet-title') || {}).textContent
    // On a phone "See what's due" opens the checklist as its own page, a dialog named by its label (an after step is owed here since W23, approved 12/31/2026).
    || (document.querySelector('.gk-part[role="dialog"]:not([aria-hidden="true"])') || document.body).getAttribute('aria-label') }));
  console.log('LITKEY ' + JSON.stringify({ owed, seen }));
  if (owed) expect(seen.title, 'the owed action opens its sheet').toBeTruthy();
  else expect(seen.after, 'Save what worked goes to After').toBe(true);
});
