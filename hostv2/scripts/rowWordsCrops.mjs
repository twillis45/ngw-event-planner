// BEFORE (origin/neu-preview build) and AFTER (this branch) crops of the Make it yours path card, side by side, at 1440 and 390.
// usage: node scripts/rowWordsCrops.mjs <distBefore> <distAfter> <outDir>
// Serves each dist with its own `vite preview` on ports 5933/5934 (not a PW_*_PORT) and kills exactly those two PIDs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { HOSTV2_BASE } from '../deployBase.mjs';

const [, , before, after, out] = process.argv;
fs.mkdirSync(out, { recursive: true });
const dateIn = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const EV = { id: 'rw-crop', createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones',
  kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [], guests: [], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true, name: 'Dana’s send-off', type: 'Retirement Party' };
const serve = (dir, port) => { const p = spawn('npx', ['vite', 'preview', '--outDir', path.resolve(dir), '--port', String(port), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: { ...process.env, E2E_BASE: '1' } }); return p; };
const procs = [serve(before, 5933), serve(after, 5934)];
const stop = () => procs.forEach((p) => { try { process.kill(p.pid); } catch {} });
process.on('exit', stop);
await new Promise((r) => setTimeout(r, 4000));
const browser = await chromium.launch();
const shots = {};
for (const [name, port] of [['before', 5933], ['after', 5934]]) for (const w of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 1440 ? 900 : 844 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto(`http://127.0.0.1:${port}${HOSTV2_BASE}?elegant=1&parts=new${w < 1440 ? '&shell=old' : ''}`);
  await page.waitForTimeout(2500);
  if (w < 1440) await page.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click();
  await page.waitForTimeout(800);
  await (w < 1440 ? page.locator('.sheet').last().locator('[data-door]', { hasText: 'Make it yours' }).first() : page.getByText('Make it yours', { exact: true }).first()).click({ timeout: 8000 }).catch(async (e) => { await page.screenshot({ path: path.join(out, `debug-${name}-${w}.png`) }); throw e; });
  await page.waitForTimeout(1500);
  const kit = page.locator('[data-parts-kit="meaning"]');
  if (w < 1440) { const f = kit.locator('[data-path-fold] button'); if (await f.count()) await f.click(); await page.waitForTimeout(500); }
  const card = w === 1440 ? kit.locator('[data-path-aside]') : kit.locator('[data-path]');
  const file = path.join(out, `${name}-${w}.png`);
  await card.first().screenshot({ path: file });
  shots[`${name}-${w}`] = fs.readFileSync(file).toString('base64');
  await ctx.close();
}
for (const w of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width: w === 1440 ? 1100 : 860, height: 700 } });
  await page.setContent(`<body style="margin:0;background:#111;color:#ccc;font:14px sans-serif;display:flex;gap:24px;padding:16px">
    <div>BEFORE<br><img src="data:image/png;base64,${shots['before-' + w]}"></div><div>AFTER<br><img src="data:image/png;base64,${shots['after-' + w]}"></div></body>`);
  await page.screenshot({ path: path.join(out, `row-words-${w}.png`), fullPage: true });
}
await browser.close();
stop();
