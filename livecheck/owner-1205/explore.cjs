// Owner notes 12/5 — exploration: list sections and dump their text at 1194 dark. Read-only, signed out, writes aborted.
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = 'livecheck/owner-1205/explore'; fs.mkdirSync(OUT, { recursive: true });
const EV = require('./plan.json');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, colorScheme: 'dark' }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  await p.route('**/*', (r) => { const q = r.request(); if (/posthog/.test(q.url())) return r.fulfill({ status: 200, body: '{}' }); return ['GET','HEAD','OPTIONS'].includes(q.method()) ? r.continue() : r.abort(); });
  await p.addInitScript((e) => { window.open = () => null; navigator.share = async () => {}; if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen','1'); localStorage.setItem('ngw-theme','dark'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed','1'); localStorage.setItem('ngw-v2-welcomed','1'); }, EV);
  await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(3000);
  const secs = await p.evaluate(() => [...document.querySelectorAll('[data-shell-side] [data-side-section]')].map((e) => [e.getAttribute('data-side-section'), e.innerText.replace(/\s+/g, ' ').trim()]));
  console.log('SECTIONS', JSON.stringify(secs));
  fs.writeFileSync(`${OUT}/next.txt`, await p.evaluate(() => document.querySelector('#app, main, body').innerText)); await p.screenshot({ path: `${OUT}/next.jpg`, type: 'jpeg', quality: 60 });
  for (const [k] of secs) { await p.locator(`[data-shell-side] [data-side-section="${k}"]`).first().click().catch(() => {}); await p.waitForTimeout(1200);
    fs.writeFileSync(`${OUT}/${k}.txt`, await p.evaluate(() => document.body.innerText)); await p.screenshot({ path: `${OUT}/${k}.jpg`, type: 'jpeg', quality: 60 }); }
  console.log('errs', errs.length); await b.close(); })();
