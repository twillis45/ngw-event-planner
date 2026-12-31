// ─── ONE CONTENT EDGE IN EVERY PANE (owner 12/31/2026, iPad landscape, Venue: "Did we fix width") ──────────────────────
// Every page a pane can hold, at iPad and 13-inch both ways, desktop and wide: in each pane the rows and the screen's name start --neu-sp-pad
// from its left side and the widest row ends --neu-sp-pad from its right. Designs that stand off it are listed in test/paneEdgeExceptions.json.
// PANE_OUT=<dir> writes a picture and the numbers of each screen. SELF-PINNED (playwright.config.mjs).
import fs from 'node:fs';
import { test, expect, goToStage } from './fixtures.mjs';
import { boot, toPlan, openDoor } from './oneColumnRule.mjs';
import { readPanes, readUnderName } from './paneEdgesKit.mjs';
import { BRUNCH } from './plateSeeds.mjs';

const SIZES = [[834, 1194], [1194, 834], [1024, 1366], [1366, 1024], [1440, 900], [1920, 1080]];
const TILES = '[data-yp-section]:not(.srail *), [data-yp-part]:not(.srail *)';
const EXC = JSON.parse(fs.readFileSync(new URL('../test/paneEdgeExceptions.json', import.meta.url), 'utf8')).exceptions;
const OUT = process.env.PANE_OUT;
const excepted = (pane, w) => EXC.some((x) => x.pane.split(' ').every((c) => pane.split(/[.[]/).includes(c)) && (!x.below || w < x.below));

for (const [w, h] of SIZES)
  test(`one content edge in every pane — ${w}x${h}`, async ({ browser, baseURL }) => {
    test.setTimeout(900_000);
    const bad = []; let seen = 0; let named = 0;
    const run = async (name, fn) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', baseURL, hasTouch: w < 1400 });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      try {
        await boot(page, { ...BRUNCH, id: 'pe' }); await fn(page); await page.waitForTimeout(1800);
        await page.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop && !e.closest('.srail')) e.scrollTop = 0; });
        await page.waitForTimeout(600);
        const got = await page.evaluate(readPanes);
        if (OUT) { fs.appendFileSync(`${OUT}/panes.jsonl`, JSON.stringify({ name, size: `${w}x${h}`, ...got }) + '\n'); await page.screenshot({ path: `${OUT}/${name}-${w}x${h}.png` }); }
        const under = await page.evaluate(readUnderName);
        for (const n of under.names) if (n.gap != null) { named += 1; if (n.gap < under.gap - 0.5) bad.push(`${name}: "${n.what}" stands ${n.gap} under the line of the screen's name "${n.name}", not ${under.gap}`); }
        for (const p of got.panes) {
          const rows = p.rows.filter((r) => r.block); if (!rows.length || excepted(p.pane, w)) continue;
          seen += 1;
          const l = Math.min(...rows.map((r) => r.l)), r = Math.min(...rows.map((x) => x.r)); const off = (v) => Math.abs(v - got.pad) > 2;
          if (off(l) || off(r)) bad.push(`${name}: ${p.pane} content stands ${l}/${r} in, not ${got.pad}`);
          if (p.name != null && off(p.name)) bad.push(`${name}: ${p.pane} the screen's name stands ${p.name} in, not ${got.pad}`);
        }
      } finally { await ctx.close(); }
    };
    let doors = [];
    await run('next', async () => {});
    await run('your-plan', async (page) => { await toPlan(page); doors = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
      .map((e) => ({ attr: e.hasAttribute('data-yp-part') ? 'data-yp-part' : 'data-yp-section', id: e.getAttribute('data-yp-part') || e.getAttribute('data-yp-section') })), TILES); });
    expect(doors.length, 'premise: Your plan lists its doors').toBeGreaterThan(15);
    for (const d of doors) await run(d.id, (page) => openDoor(page, d));
    await run('the-day', (page) => goToStage(page, 'The Day'));
    await run('after', (page) => goToStage(page, 'After'));
    expect(seen, 'premise: panes were measured').toBeGreaterThan(20);
    if (w < 1920) expect(named, 'premise: names were measured').toBeGreaterThan(5);
    console.log(`PANE EDGES ${w}x${h}: ${seen} panes, ${bad.length} off\n  ` + bad.join('\n  '));
    expect(bad, 'one content edge in every pane').toEqual([]);
  });
