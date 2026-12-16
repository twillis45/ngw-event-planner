// BUILT before | BUILT after, Your plan, dark, at 2560x1440 and 3440x1440 (12/15/2026). "Before" is the same build with the old
// body ground forced back (html/body -> var(--field)), which is exactly what the page painted before the fix. The board (YP1-D) is a
// 1330px frame on a #0C0C0C canvas; it implies nothing for wide screens: the rule is "the surface fills the viewport, content keeps its measure".
// Run: from hostv2, copy to e2e/ and run through scripts/pwslot.sh with --project=desktop; writes review-artifacts/wide-canvas/*.jpg.
import { test } from '@playwright/test';
import { settled, dateIn } from '../../e2e/fixtures.mjs';
import { writeFileSync } from 'node:fs';
const EV = { id: 'wc-1', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(40), startTime: '11:00', venue: 'Elm Court Hall', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [] };
for (const [w, h] of [[2560, 1440], [3440, 1440]]) {
  test(`composite ${w}x${h}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.locator('[data-shell-place="plan"]').click(); await page.waitForTimeout(800);
    const shot = async () => 'data:image/jpeg;base64,' + (await page.screenshot({ type: 'jpeg', quality: 55 })).toString('base64');
    const after = await shot();
    await page.evaluate(() => { for (const e of [document.documentElement, document.body]) e.style.setProperty('background-color', 'var(--field)', 'important'); });
    await page.waitForTimeout(200);
    const before = await shot();
    const c = await browser.newContext({ viewport: { width: 1800, height: Math.round(900 * h / w * 2 + 120) } });
    const p = await c.newPage();
    await p.setContent(`<body style="margin:0;background:#444;font:700 22px sans-serif;color:#fff"><div style="display:flex;gap:12px;padding:12px"><div style="flex:1"><div>BUILT before (body ground = --field), ${w}x${h}</div><img style="width:100%" src="${before}"></div><div style="flex:1"><div>BUILT after (surface fills the viewport), ${w}x${h}</div><img style="width:100%" src="${after}"></div></div></body>`);
    await p.waitForTimeout(400);
    writeFileSync(`review-artifacts/wide-canvas/built-before-after-${w}x${h}.jpg`, await p.screenshot({ type: 'jpeg', quality: 80 }));
    await c.close(); await ctx.close();
  });
}
