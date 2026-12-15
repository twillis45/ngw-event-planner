// ─── ROUND 2: DOOR CENSUS. For one cell (plan, viewport, look, theme), list every door the shell offers, by route. ───
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { VP, newCtx, seed, snap, inject } from './zzDeadEndsKit.mjs';
test.describe.configure({ mode: 'parallel' });
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const ev = (k) => JSON.parse(readFileSync(DATA + 'event-' + k + '.json', 'utf8'));
for (const vpk of ['d1440', 't1180', 't820', 'p390', 'l844']) for (const look of ['default', 'neu']) {
  test(`door census ${vpk} ${look}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const c = await newCtx(browser, VP[vpk], { base });
    await seed(c.page, ev('couples'), {});
    await c.page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark'); await c.page.waitForTimeout(1800); await inject(c.page);
    const out = await c.page.evaluate(() => {
      const z = window.__zz; const q = (sel) => [...document.querySelectorAll(sel)].map((e) => ({ vis: z.seen(e), attr: [...e.attributes].filter((a) => /^data-/.test(a.name)).map((a) => a.name + '=' + a.value).join(' ').slice(0, 80), name: z.nameOf(e).slice(0, 50) }));
      return { tabs: q('[data-shell-tab],[data-shell-place]'), side: q('[data-side-section]'), parts: q('[data-yp-part]'), doors: q('[data-door]'), rows: q('.yp-row,.srail-row'), search: q('[data-shell-search],[aria-label*="Search"]'), menu: q('[data-shell-menu],[aria-label*="Menu"],[aria-label*="sections" i]') };
    });
    writeFileSync(DATA + `reach-doors-${vpk}-${look}.json`, JSON.stringify(out, null, 1));
    await c.page.screenshot({ path: ROOT + `shots/reach-doors-${vpk}-${look}.png` });
    await c.ctx.close();
  });
}

for (const [vpk, look] of [['p390', 'default'], ['p390', 'neu'], ['t820', 'default'], ['t820', 'neu'], ['l844', 'neu']]) {
  test(`your plan rows ${vpk} ${look}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const c = await newCtx(browser, VP[vpk], { base });
    await seed(c.page, ev('couples'), {});
    await c.page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark'); await c.page.waitForTimeout(1800); await inject(c.page);
    const listIt = () => c.page.evaluate(() => { const z = window.__zz; return [...document.querySelectorAll('button, a[href], [role=button]')].filter(z.seen).map((e) => ({ n: z.nameOf(e).slice(0, 40), d: [...e.attributes].filter((a) => /^data-(side|yp|door|shell|part|k)/.test(a.name)).map((a) => a.name + '=' + a.value).join(' ').slice(0, 50), c: String(e.className || '').split(/\s+/)[0] })); });
    const out = { first: await listIt() };
    const ham = c.page.locator('[aria-label*="places" i], [aria-label="Menu"], [data-shell-menu]').first();
    if (await ham.count()) { await ham.click().catch(() => {}); await c.page.waitForTimeout(700); out.afterMenu = await listIt(); await c.page.screenshot({ path: ROOT + `shots/reach-menu-${vpk}-${look}.png` }); await c.page.keyboard.press('Escape'); }
    const plan = c.page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first();
    if (await plan.count()) { await plan.click().catch(() => {}); await c.page.waitForTimeout(900); out.plan = await listIt(); await c.page.screenshot({ path: ROOT + `shots/reach-plan-${vpk}-${look}.png` }); }
    writeFileSync(DATA + `reach-plan-${vpk}-${look}.json`, JSON.stringify(out, null, 1));
    await c.ctx.close();
  });
}
