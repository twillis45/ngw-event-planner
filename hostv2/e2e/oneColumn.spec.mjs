// ─── ONE CONTENT COLUMN, ONE TOP LINE (owner 12/25/2026: "ALL columns go into place, and EVERY plate rides the same top line") ───
// Every screen, five widths: Next step, Your plan, every door on Your plan, The Day, After, the day itself and two days after. The rule's checks
// are in oneColumnRule.mjs; every number is a token or the sidebar's own box. SELF-PINNED (playwright.config.mjs).
// ONE_COLUMN_SHOTS=<dir> writes a picture of each screen.
import { test, expect, settled, openShellMenu, goToStage, unfoldYourPlanMore } from './fixtures.mjs';
import { BRUNCH } from './plateSeeds.mjs';
import { TOKENS, readScreen, misses, plateLine } from './oneColumnRule.mjs';

const SIZES = [[390, 844], [820, 1180], [1194, 834], [1440, 900], [1920, 1080]];
const NOTCH = 59;   // the top inset of a phone with a Dynamic Island, in the installed app; any height but 0 tests the rule
const TILES = '[data-yp-section]:not(.srail *), [data-yp-part]:not(.srail *)';

const boot = async (page, plan) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-neu-calm-seen', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    else localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan || null);
  await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
  await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(700);
};
const toPlan = async (page) => {
  const t = page.locator('[data-shell-tabs]');
  if (await t.count()) await t.getByRole('button', { name: 'Your plan', exact: true }).click();
  else { await openShellMenu(page); await page.locator('[data-shell-place="plan"]').first().click(); }
  await page.waitForTimeout(600);
  await unfoldYourPlanMore(page);
  await page.waitForTimeout(400);
};
const openDoor = async (page, d) => {
  await toPlan(page);
  await page.locator(`[${d.attr}="${d.id}"]:not(.srail *)`).filter({ visible: true }).first().click(); await page.waitForTimeout(900);
  const key = page.locator('[data-dp-plate]:not([inert] *) [data-dp-key]:not([inert] *)').filter({ visible: true }); if (await key.count()) await key.first().click({ timeout: 1500 }).catch(() => {});
};

for (const [w, h] of SIZES)
  test(`one column, one top line, every screen — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(900_000);
    const got = [];
    // rootPx: the reader's larger text, set through CSSOM (the page's CSP refuses an added style tag)
    const run = async (name, fn, plan, rootPx, notch) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', baseURL, hasTouch: w < 1200, isMobile: w < 600 });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      if (notch) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: notch, topMax: notch } });
      try {
        await boot(page, plan); if (rootPx) await page.evaluate((px) => { document.documentElement.style.fontSize = `${px}px`; }, rootPx); await fn(page); await page.waitForTimeout(1800);
        // the rule is about the page at rest: opening More on Your plan leaves it scrolled
        await page.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop && !e.closest('.srail')) e.scrollTop = 0; });
        got.push({ name, ...(await page.evaluate(readScreen, TOKENS)) });
        if (process.env.ONE_COLUMN_SHOTS) await page.waitForTimeout(600);   // putting a scrolled page back fades its collapsed bar out; let it finish
        if (process.env.ONE_COLUMN_SHOTS) await page.screenshot({ path: `${process.env.ONE_COLUMN_SHOTS}/${name.replace(/[^a-z0-9]+/gi, '-')}-${w}.png` });
        return page;
      } finally { await ctx.close(); }
    };
    let doors = [];
    await run('next', async () => {});
    await run('your plan', async (page) => { await toPlan(page); doors = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
      .map((e) => ({ attr: e.hasAttribute('data-yp-part') ? 'data-yp-part' : 'data-yp-section', id: e.getAttribute('data-yp-part') || e.getAttribute('data-yp-section') })), TILES); });
    expect(doors.length, 'premise: Your plan lists its doors').toBeGreaterThan(15);
    for (const d of doors) await run(d.id, (page) => openDoor(page, d));
    await run('the day', (page) => goToStage(page, 'The Day'));
    await run('after', (page) => goToStage(page, 'After'));
    await run('the day itself', (page) => goToStage(page, 'The Day'), { ...BRUNCH, id: 'oc-day', date: '2026-11-24' });
    await run('two days after', (page) => goToStage(page, 'After'), { ...BRUNCH, id: 'oc-after', date: '2026-11-22' });
    // without the sidebar the line holds with the reader's text a step larger (the line is rem-based) and with an event name that wraps
    if (w < 1024) {
      const LONG = { ...BRUNCH, id: 'oc-long', date: '2027-03-20', name: 'Wanda and Marcus’s combined fiftieth birthday, thirtieth anniversary and Army retirement celebration' };
      const some = [['calls', (p) => openDoor(p, doors.find((d) => d.id === 'decisions'))], ['your plan', toPlan], ['the day', (p) => goToStage(p, 'The Day')], ['after', (p) => goToStage(p, 'After')]];
      for (const [name, fn] of some) { await run(`${name}, larger text`, fn, null, 24); await run(`${name}, long name`, fn, LONG); }
      const calendar = (p) => openDoor(p, doors.find((d) => d.id === 'calendar')); const venue = (p) => openDoor(p, doors.find((d) => d.id === 'venue'));
      for (const [name, fn] of [...some, ['calendar', calendar], ['venue', venue]]) await run(`${name}, under a notch`, fn, null, null, NOTCH);
    }
    const line = w < 1024 ? got.find((g) => g.name === 'decisions').title : null;
    // Next step at 390 and 820 keeps its own head (owner 12/25: "390/820 unchanged")
    const bad = got.flatMap((g) => misses(g, g.name === 'next' || g.name.includes(',') ? null : line).map((m) => `${g.name}: ${m}`));
    // without the sidebar every screen's first plate starts on one line too (with it, misses() holds each column to the sidebar's top)
    if (w < 1024) bad.push(...plateLine(got.filter((g) => g.name !== 'next' && !g.name.endsWith('larger text') && !g.name.endsWith('under a notch'))));
    console.log(`COLUMN ${w}x${h}: ${got.length - new Set(bad.map((b) => b.split(':')[0])).size} of ${got.length} screens hold\n  ` + bad.join('\n  '));
    expect(bad, 'one column, one top line').toEqual([]);
  });
