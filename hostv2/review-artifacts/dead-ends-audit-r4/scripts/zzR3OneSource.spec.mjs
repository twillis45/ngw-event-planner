import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { SEEDS, TODAY, addDays } from './zzR3Seeds.mjs';
import { VP, boot } from './zzR3Kit.mjs';
for (const v of ['D', 'IL', 'IP', 'P']) test('one-source probe ' + v, async ({ browser }) => {
  test.setTimeout(90_000);
  const ev = SEEDS['seat-unseated'].ev(); ev.date = addDays(TODAY, 60);
  const { ctx, page } = await boot(browser, { vp: VP[v], ev, today: TODAY });
  const T = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const read = () => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[inert],[aria-hidden="true"]:not(.neu-yp-key)'); };
    const keys = [...document.querySelectorAll('.neu-yp-key')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => e.textContent.trim());
    const rows = [...document.querySelectorAll('[data-yp-section],[data-side-section]')].filter(vis).map((e) => (e.getAttribute('data-yp-section') || e.getAttribute('data-side-section')) + '=' + (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40));
    const ask = (document.querySelector('h2.ask') || {}).textContent || '';
    const nextUp = [...document.querySelectorAll('[data-yp-next],[data-next-up],.yp-next,.neu-yp-next')].filter(vis).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80));
    return { keys, rows, ask, nextUp };
  });
  const out = { v, next: await read() };
  const plan = page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first();
  if (await plan.count()) { await plan.click().catch(() => {}); await page.waitForTimeout(900); out.plan = await read(); await page.screenshot({ path: `/private/tmp/claude-501/s/510490168880/scratchpad/r3shots/plan-${v}.png` }); }
  fs.writeFileSync(`/private/tmp/claude-501/s/510490168880/scratchpad/r3data-onesource-${v}.json`, JSON.stringify(out, null, 1));
  await ctx.close();
});
for (const v of ['D', 'IL', 'IP', 'P']) test('calm see-whats-below ' + v, async ({ browser }) => {
  test.setTimeout(90_000);
  const ev = SEEDS['seated-all'].ev(); ev.date = addDays(TODAY, 60);
  const { ctx, page } = await boot(browser, { vp: VP[v], ev, today: TODAY });
  const b = page.getByRole('button', { name: /see what.s below/i }).first();
  const out = { v, found: (await b.count()) > 0 };
  if (out.found) {
    const url0 = page.url(); const st = () => page.evaluate(() => ({ view: ((document.querySelector('.board') || {}).dataset || {}).shellView || '', layers: document.querySelectorAll('[role=dialog],[aria-modal=true]').length, head: (document.querySelector('h2,h1') || {}).textContent, y: Math.round(window.scrollY + ([...document.querySelectorAll('*')].find((e) => e.scrollTop > 0) || { scrollTop: 0 }).scrollTop) }));
    out.before = await st(); await b.click().catch((e) => { out.err = String(e).slice(0, 100); }); await page.waitForTimeout(900); out.after = await st(); out.urlSame = page.url() === url0;
    await page.screenshot({ path: `/private/tmp/claude-501/s/510490168880/scratchpad/r3shots/calm-below-${v}.png` });
  }
  fs.writeFileSync(`/private/tmp/claude-501/s/510490168880/scratchpad/r3data-calm-${v}.json`, JSON.stringify(out, null, 1));
  await ctx.close();
});
