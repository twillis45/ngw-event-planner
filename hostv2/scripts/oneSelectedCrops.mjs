// BEFORE vs AFTER crops of the worst selected controls (owner 12/16/2026). Run through the slot queue:
//   PWSLOTS=1 ./scripts/pwslot.sh node scripts/oneSelectedCrops.mjs <before|after> <distDir> <measure-before.json> [maxControls=3]
// Serves <distDir> with its own `vite preview` on a private port (killed by exact PID), reads the controls to crop from the BEFORE
// measure file (the worst = dead first, then differs, then lone; one per distinct class so the three are three different looks),
// walks to the screen each was found on, and crops the control with its unselected sibling beside it at 390 and 1440, dark and light.
// Crops go to review-artifacts/one-selected/crops/<tag>-<w>-<theme>-<n>.png. Delete the PNGs after reading them.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { HOSTV2_BASE } from '../deployBase.mjs';

const [tag, dist, measureFile, max = '3'] = process.argv.slice(2);
const OUT = new URL('../review-artifacts/one-selected/crops/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const port = 5900 + Math.floor(Math.random() * 90);
const srv = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--host', '127.0.0.1', '--strictPort'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
const stop = () => { try { srv.kill('SIGTERM'); } catch (_) {} };
process.on('exit', stop);
const base = `http://127.0.0.1:${port}${HOSTV2_BASE}`;
for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break; } catch (_) {} await new Promise((r) => setTimeout(r, 500)); }

const { AHEAD } = await import('../e2e/phoneSweepKit.mjs');
const rank = { dead: 0, differs: 1, lone: 2 };
const m1 = JSON.parse(fs.readFileSync(measureFile, 'utf8')).all.filter((r) => rank[r.verdict] !== undefined && r.hasSibling);
const picks = []; for (const r of m1.sort((a, b) => rank[a.verdict] - rank[b.verdict])) { if (!picks.find((p) => p.sig === r.sig)) picks.push(r); if (picks.length >= +max) break; }
const browser = await chromium.launch();
for (const vp of [{ w: 390, h: 844 }, { w: 1440, h: 900 }]) for (const theme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 2 }); const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [AHEAD(), theme]);
  await page.goto(base + '?elegant=1&neu=1&noanalytics=1&theme=' + theme); await page.waitForTimeout(1500);
  if (await page.locator('[data-neu-calm-go]').count()) { await page.locator('[data-neu-calm-go]').click(); await page.waitForTimeout(700); }
  const go = async (n) => { const t = page.locator(`[data-shell-tab="${n}"], [data-shell-place="${n}"]`).first(); if (await t.count()) { await t.click().catch(() => {}); await page.waitForTimeout(700); } };
  let n = 0;
  for (const p of picks) {
    n++;
    await go('plan');
    if (p.screen.startsWith('part-')) { const k = p.screen.slice(5); const row = page.locator(`[data-yp-section="${k}"], [data-yp-part="${k}"]`).first(); if (await row.count()) { await row.click().catch(() => {}); await page.waitForTimeout(900); } }
    else if (p.screen !== 'your-plan') await go({ 'next-step': 'next', 'the-day': 'day', after: 'after' }[p.screen] || 'next');
    // the control again, by what the crawl recorded: tag/classes, selected state, label
    const box = await page.evaluate(([sig, lab]) => {
      const tag = sig.split(/[.\[]/)[0]; const cls = (sig.match(/\.[\w-]+/g) || []).join('');
      const sel = tag + cls; const all = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
      const isSel = (e) => e.matches('[aria-pressed="true"],[aria-selected="true"],[aria-checked="true"],[aria-current]:not([aria-current="false"]),.on,.is-on,.sel,.selected,.chosen,.is-selected,.is-active,.picked,[data-selected],[data-picked],[data-yp-sel]');
      const el = all.find((e) => isSel(e) && (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').startsWith(lab.slice(0, 12))) || all.find(isSel); if (!el) return null;
      el.scrollIntoView({ block: 'center' }); const par = el.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { x: Math.max(0, Math.min(par.left, r.left) - 12), y: Math.max(0, Math.min(par.top, r.top) - 12), w: Math.min(innerWidth, Math.max(par.width, r.width) + 24), h: Math.min(260, Math.max(par.height, r.height) + 24) };
    }, [p.sig, p.lab]);
    if (!box) { console.log('CROP missed', p.sig, p.screen); continue; }
    await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}${tag}-${vp.w}-${theme}-${n}.png`, clip: { x: box.x, y: box.y, width: Math.min(box.w, vp.w - box.x), height: box.h } });
    console.log('CROP', `${tag}-${vp.w}-${theme}-${n}`, p.sig, p.verdict, p.screen);
  }
  await ctx.close();
}
await browser.close(); stop();
