// ─── THE SMALL SLICE RULE, SIDE BY SIDE (owner rule: BOARD | BUILT before | BUILT after) ───
// Not a gate: skipped unless SS_TAG is "before" or "after". Run it once on the build before the fix (SS_TAG=before) and once
// on the build after (SS_TAG=after): "before" saves the card's crop, "after" saves its own and joins the board (canvas MN7,
// dark, review-artifacts/money-graph-canvas/MN7.png: it draws four even bands and no small slice, so it is the nearest board,
// not a board of the small case) with both crops into review-artifacts/small-slices/composite-<width>.png, labeled.
// Delete the intermediate crops after reading the composite: they are not kept.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'small-slices');
const BOARD = path.join(process.cwd(), 'review-artifacts', 'money-graph-canvas', 'MN7.png');
const TAG = process.env.SS_TAG;
const plan = { id: 'e2e-ss', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', vendors: [],
  totalBudget: 12000,   // two guests and no food choices: the plan adds no lines of its own, so the four below are the whole well and the $25 tip is not folded away
  budget: [['Catering', 9000], ['Music', 2000], ['Photography', 975], ['Tip', 25]].map(([c, n], i) => ({ id: 'b' + i, category: c, budgeted: n, actual: 0 })) };
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`small slices composite ${TAG || 'off'} at ${w}`, async ({ page, browser }) => {
    test.skip(!TAG, 'set SS_TAG=before or after');
    await page.setViewportSize({ width: w, height: h });
    await bootNeu(page, plan, { section: 'Your money', query: '&neu=1&theme=dark' });
    const card = page.locator('[data-money-card]').first();
    await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    fs.mkdirSync(OUT, { recursive: true });
    const mine = path.join(OUT, `${TAG}-${w}.png`);
    await card.screenshot({ path: mine });
    if (TAG !== 'after') return;
    const before = path.join(OUT, `before-${w}.png`);
    expect(fs.existsSync(before), 'run SS_TAG=before first').toBe(true);
    const ctx = await browser.newContext({ viewport: { width: 1800, height: 1100 } });
    const p = await ctx.newPage();
    const cell = (label, f) => `<figure><figcaption>${label}</figcaption><img src="${b64(f)}"></figure>`;
    await p.setContent(`<style>body{margin:0;padding:20px;background:#fff;font:600 18px system-ui;display:flex;gap:20px;align-items:flex-start}figure{margin:0}figcaption{padding:6px 0}img{display:block;max-height:900px;max-width:560px;object-fit:contain;background:#111}</style>${cell('BOARD (MN7, dark: four even bands, no small slice)', BOARD)}${cell('BUILT before ($25 of $12,000)', before)}${cell('BUILT after (small slice rule)', mine)}`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `composite-${w}.png`), fullPage: true });
    await ctx.close();
  });
}
