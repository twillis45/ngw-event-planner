// ─── NOTHING IS SAID OR OFFERED TWICE (PLAN-finish items 28 and 29; owner 12/28/2026, standing approval and "Sidebar only") ───
// (28) The menu button is only in the sidebar at 1280 and wider: no ☰ in a page header beside it.
// (29) One title for a screen; one "Settings" and one "Feeling stuck?" on screen and in the sidebar.
// Made-up plan only (@example.com). Its own viewports, 390 to 1440.
import { test, expect, settled, dateIn, openShellMenu, unfoldYourPlanMore } from './fixtures.mjs';

const EV = { id: 'e2e-no-repeats', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18), startTime: '15:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', totalBudget: 900,
  vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }] };

const SIZES = [[390, 844], [820, 1180], [1194, 834], [1280, 800], [1440, 900]];
const LOOKS = [['flat', ''], ['depth', '&neu=1']];

const boot = async (page, [w, h], q, ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?noanalytics=1' + q); await settled(page);
};
const go = async (page, id) => {
  await openShellMenu(page);
  await page.locator(`[data-shell-place="${id}"]:visible, [data-shell-tab="${id}"]:visible`).first().click();
  await page.waitForTimeout(700);
};
// what a host can see, by its words: headings and controls, never inside an inert or hidden tree
const seen = (page, sel, re, scope = 'body') => page.evaluate(([s, src, sc]) => {
  const rx = new RegExp(src, 'i');
  return [...document.querySelectorAll(sc + ' :is(' + s + ')')].filter((e) => {
    const r = e.getBoundingClientRect(); const c = getComputedStyle(e);
    return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('[inert]');
    // the quiet iPad's bar puts the plan's name in a <small> under the screen's name; that is not part of the title
}).map((e) => { const c = e.cloneNode(true); c.querySelectorAll('small').forEach((x) => x.remove()); return (e.getAttribute('aria-label') || c.textContent || '').replace(/\s+/g, ' ').trim(); }).filter((t) => rx.test(t));
}, [sel, re.source, scope]);
const HEADS = 'h1, h2, .shell-pane-t';

for (const [look, q] of LOOKS) for (const size of SIZES) {
  const [w] = size; const tag = `${w}, ${look}`;
  test(`Your plan is titled once, and offers Settings and help once — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await go(page, 'plan');
    await expect(page.locator('[data-your-plan]')).toBeVisible();
    await expect.poll(() => seen(page, HEADS, /^your plan$/), { message: 'one title' }).toHaveLength(1);
    if (w >= 1024) {
      expect(await seen(page, 'button', /settings/), 'one Settings').toHaveLength(1);
      expect(await seen(page, 'button', /stuck/), 'one Feeling stuck?').toHaveLength(1);
    }
  });
  test(`the Date & time row says its name once — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await go(page, 'plan');
    const row = page.locator('[data-your-plan] [data-yp-part="datetime"]');
    await expect(row).toHaveCount(1);
    expect((await row.textContent()).match(/Date & time/g), 'the name, once').toHaveLength(1);
    // and under it, the day itself, in the words the page's own header uses
    await expect(row).toContainText(new Date(EV.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
  });
  if (w < 700) test(`no Settings tile under the header gear; "Feeling stuck?" stays — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await go(page, 'plan');
    await expect(page.locator('[data-settings-key]:visible')).toHaveCount(1);
    await unfoldYourPlanMore(page);
    await expect(page.locator('[data-yp-section="help"]')).toHaveCount(1);
    await expect(page.locator('[data-yp-section="settings"]')).toHaveCount(0);
  });
  if (w >= 1024) test(`the sidebar's list has no heading that says "Your plan" again — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await go(page, 'plan');
    if (look === 'flat') { await expect(page.locator('[data-side-prog]')).toHaveText(/^(All \d+ set|\d+ of \d+ basics set)$/); return; }   // changed 1/1/2027: CHECKS-batch9.md decision 4, one count per screen (the plan's parts)
    // the depth look: no heading over the tiles at all (owner 12/29/2026); the group keeps a name for a screen reader
    const group = page.locator('.srail .srail-g:has(.srail-prog)');
    const none = async () => {
      await expect(group).toHaveAttribute('aria-label', 'Your plan');
      await expect(page.locator('[data-side-prog]')).toHaveCount(0);
      await expect(group.locator('.srail-t:not(.srail-gt):visible')).toHaveCount(0);
    };
    await none();   // on Your plan
    await go(page, 'next');
    await expect(group.locator('.srail-row:visible').first(), 'the keys are there, under no heading').toBeVisible();
    await none();
  });
  // on the event day and after it the sidebar draws no section keys, as before the heading was dropped (review round 2, 12/29/2026)
  if ((w === 1194 || w === 1440) && look === 'depth') for (const [when, days] of [['on the event day', 0], ['after the event', -3]]) {
    test(`no section keys in the sidebar ${when} — ${tag}`, async ({ page }) => {
      await boot(page, size, q, { ...EV, date: dateIn(days) });
      for (const id of ['day', 'after']) {
        await go(page, id);
        await expect(page.locator('[data-shell-side]')).toBeVisible();
        await expect(page.locator('.srail .srail-g:has(.srail-prog):visible'), `${id}: no plan group`).toHaveCount(0);
        await expect(page.locator('.srail .neu-yp-key:visible'), `${id}: no section keys`).toHaveCount(0);
      }
    });
  }
  if (w >= 1024 && look === 'depth') test(`"Your plan" heads the middle column, not the panel — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await go(page, 'plan');
    const title = page.locator('[data-your-plan] .yp-title');
    await expect(title).toBeVisible();
    // the page's one main heading, and it is this title
    await expect(page.locator('h1:visible')).toHaveText(['Your plan']);
    await expect.poll(() => page.locator('.neu-screen-name').allTextContents()).not.toContain('Your plan');
    const [t, sub, grid] = await Promise.all([title.boundingBox(), page.locator('[data-your-plan] .yp-sub').first().boundingBox(), page.locator('[data-your-plan] .yp-g').first().boundingBox()]);
    expect(t.y, 'above the name and date line').toBeLessThan(sub.y);
    expect(t.x + t.width, 'inside the column of keys').toBeLessThanOrEqual(grid.x + grid.width + 1);
  });
  if (w >= 820) test(`the sidebar has one Settings and one Feeling stuck? — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await openShellMenu(page);
    const rows = await page.locator('[data-shell-side] button').evaluateAll((bs) => bs.map((b) => (b.getAttribute('aria-label') || b.textContent || '').trim()));
    expect(rows.filter((t) => /settings/i.test(t)), 'one Settings').toHaveLength(1);
    expect(rows.filter((t) => /stuck/i.test(t)), 'one Feeling stuck?').toHaveLength(1);
  });
  if (w >= 1024) test(`no menu button beside the sidebar — ${tag}`, async ({ page }) => {
    await boot(page, size, q);
    await expect(page.locator('[data-shell-side]')).toBeVisible();
    for (const id of ['next', 'plan', 'day', 'after']) {
      await go(page, id);
      await expect(page.locator('[aria-label="Menu"]:visible, .tt-menu:visible'), id).toHaveCount(0);
    }
  });
}
