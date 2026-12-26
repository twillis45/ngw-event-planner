// ─── ONE CONTENT COLUMN, ONE TOP LINE (owner 12/25/2026: "ALL columns go into place, and EVERY plate rides the same top line") ───
// Every screen, five widths: Next step, Your plan, every door on Your plan, The Day, After, the day itself and two days after. The rule's checks
// are in oneColumnRule.mjs; every number is a token or the sidebar's own box. SELF-PINNED (playwright.config.mjs).
// The same line under a notch: aPhoneOnItsSideWearsTheShell.spec.mjs (it needs Chromium's safe-area override). ONE_COLUMN_SHOTS=<dir> writes a picture of each screen.
import { test, expect, goToStage } from './fixtures.mjs';
import { BRUNCH } from './plateSeeds.mjs';
import { TOKENS, readScreen, misses, plateLine, boot, toPlan, openDoor } from './oneColumnRule.mjs';

const SIZES = [[390, 844], [820, 1180], [1194, 834], [1440, 900], [1920, 1080]];
const TILES = '[data-yp-section]:not(.srail *), [data-yp-part]:not(.srail *)';

for (const [w, h] of SIZES)
  test(`one column, one top line, every screen — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(900_000);
    const got = [];
    // rootPx: the reader's larger text, set through CSSOM (the page's CSP refuses an added style tag)
    const run = async (name, fn, plan, rootPx) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', baseURL, hasTouch: w < 1200, isMobile: w < 600 });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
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
    await run('the day as a list', async (page) => { await goToStage(page, 'The Day'); await page.getByRole('button', { name: 'Full agenda' }).click(); });
    await run('after', (page) => goToStage(page, 'After'));
    await run('the day itself', (page) => goToStage(page, 'The Day'), { ...BRUNCH, id: 'oc-day', date: '2026-11-24' });
    await run('two days after', (page) => goToStage(page, 'After'), { ...BRUNCH, id: 'oc-after', date: '2026-11-22' });
    // without the sidebar the line holds with the reader's text a step larger (the line is rem-based) and with an event name that wraps
    if (w < 1024) {
      const LONG = { ...BRUNCH, id: 'oc-long', date: '2027-03-20', name: 'Wanda and Marcus’s combined fiftieth birthday, thirtieth anniversary and Army retirement celebration' };
      const some = [['calls', (p) => openDoor(p, doors.find((d) => d.id === 'decisions'))], ['your plan', toPlan], ['the day', (p) => goToStage(p, 'The Day')], ['after', (p) => goToStage(p, 'After')]];
      for (const [name, fn] of some) { await run(`${name}, larger text`, fn, null, 24); await run(`${name}, long name`, fn, LONG); }
    }
    const line = w < 1024 ? got.find((g) => g.name === 'decisions').title : null;
    // Next step at 390 and 820 keeps its own head (owner 12/25: "390/820 unchanged")
    const bad = got.flatMap((g) => misses(g, g.name === 'next' || g.name.includes(',') ? null : line).map((m) => `${g.name}: ${m}`));
    // without the sidebar every screen's first plate starts on one line too (with it, misses() holds each column to the sidebar's top)
    if (w < 1024) bad.push(...plateLine(got.filter((g) => g.name !== 'next' && !g.name.endsWith('larger text'))));
    console.log(`COLUMN ${w}x${h}: ${got.length - new Set(bad.map((b) => b.split(':')[0])).size} of ${got.length} screens hold\n  ` + bad.join('\n  '));
    expect(bad, 'one column, one top line').toEqual([]);
  });
