// Owner 12/6: "Crab order not loading after crab feast chosen." Read-only on hostv2, signed out, every non-GET aborted
// (Sentry / Turnstile listed). At 1194x834 and 390x844 (dark):
//  A  a NEW plan through creation: (typed) "crab feast for 20 next Saturday" → Put my plan together → Open your plan;
//     (picker) any type picker on the create screen → Crab Feast, if one exists
//  B  open The crab order from: the section list, Next step (any crab row/CTA), checklist rows mentioning crabs
//  C  the same opens on the app's own Crab Feast sample (my-crab-feast), for contrast
// Records per step: row exists, sheet opens, blank/partial (text length + key parts), page errors with stack, console
// errors (full text), failed requests (url + reason; our own aborts tagged), screenshots.
// Usage: node livecheck/crab-create.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-crab-create';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const TEXT = 'crab feast for 20 next Saturday';
const out = { runs: {} };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function boot(b, [w, h], log, seed) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  log.pageErrors = []; log.consoleErrors = []; log.failed = []; log.writes = {}; log.sends = 0; const aborted = new Set();
  p.on('pageerror', (e) => log.pageErrors.push({ message: e.message, stack: String(e.stack || '').slice(0, 2000) }));
  p.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(m.text().slice(0, 600)); });
  p.on('requestfailed', (r) => log.failed.push({ url: r.url().slice(0, 200), method: r.method(), reason: (r.failure() || {}).errorText, ours: aborted.has(r) }));
  p.on('response', (r) => { if (r.status() >= 400) log.failed.push({ url: r.url().slice(0, 200), method: r.request().method(), status: r.status() }); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host + u.pathname.slice(0, 60); log.writes[k] = (log.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) log.sends++; aborted.add(q); return r.abort(); }
    return r.continue(); });
  await p.addInitScript((sd) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    if (sd) { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-last-event', sd); } }, seed || null);
  return { ctx, p };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); };
const crabRead = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[role="dialog"]')].find((x) => /crab order/i.test((x.getAttribute('aria-label') || '') + ' ' + x.innerText.slice(0, 60)));
  const t = d ? d.innerText : '';
  return { sheetOpen: !!d, textLen: t.trim().length, head: t.replace(/\s+/g, ' ').slice(0, 220), cost: /Estimated crab cost/i.test(t), starting: /A starting order|Use this order/i.test(t),
    addForm: /Add to the order/i.test(t), sexChips: d ? [...d.querySelectorAll('[role="radiogroup"]')].filter((g) => /male or female/i.test(g.getAttribute('aria-label') || '')).flatMap((g) => [...g.querySelectorAll('[role="radio"]')].map((r) => r.innerText.trim())) : [],
    pickers: /Crabs for your pickers/i.test(t), loading: /loading|spinner/i.test(t) || !!(d && d.querySelector('[aria-busy="true"], .spinner, .skeleton')) }; });
const phone = (p) => p.locator('[data-shell-tabs]').isVisible().catch(() => false);
async function rows(p) {
  if (await phone(p)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(600);
    return p.evaluate(() => [...document.querySelectorAll('[data-your-plan] [data-yp-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-yp-section'), text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) }))); }
  return p.evaluate(() => [...document.querySelectorAll('[data-shell-side] [data-side-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-side-section'), text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) })));
}
async function openKey(p, key) {
  if (await phone(p)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 6000 }); await p.waitForTimeout(500);
    await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 8000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 8000 });
  await p.waitForTimeout(1500);
}
async function toNext(p) {
  if (await phone(p)) await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Next step', exact: true }).click({ timeout: 6000 }).catch(() => {});
  else await p.locator('[data-shell-side]').getByRole('button', { name: 'Next step', exact: true }).click({ timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(1200);
}
async function opens(p, tag, at, rec) {
  // B1 section list
  const r = await rows(p); const row = r.find((x) => /crab/i.test(x.text)); rec.sectionList = { rowExists: !!row, row: row || null, keys: r.map((x) => x.key) };
  if (row) { await openKey(p, row.key).catch((e) => { rec.sectionList.err = String(e.message).split('\n')[0]; }); rec.sectionList.read = await crabRead(p); await p.screenshot({ path: `${OUT}/${tag}-B1-sectionlist-${at}.png` });
    await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
  // B2 Next step
  await toNext(p); const ns = await p.evaluate(() => { const m = document.querySelector('main') || document.body; return [...m.querySelectorAll('button, a, [data-row], h1, h2')].filter((e) => e.offsetParent && /crab/i.test(e.innerText) && e.innerText.length < 200 && !e.closest('[data-shell-side]')).map((e) => e.tagName + ': ' + e.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)); });
  await p.screenshot({ path: `${OUT}/${tag}-B2-nextstep-${at}.png` }); rec.nextStep = { crabMentions: [...new Set(ns)].slice(0, 8) };
  const btn = p.locator('main button, main a, main [data-row]', { hasText: /crab/i }).first();
  if (await btn.count()) { await btn.click({ timeout: 5000 }).catch((e) => { rec.nextStep.err = String(e.message).split('\n')[0]; }); await p.waitForTimeout(1500); rec.nextStep.read = await crabRead(p); await p.screenshot({ path: `${OUT}/${tag}-B2-nextstep-tap-${at}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(600); }
  // B3 checklist
  try { await openKey(p, 'tasks'); } catch (e) { rec.checklist = { err: String(e.message).split('\n')[0] }; return; }
  const cl = await p.evaluate(() => { const m = document.querySelector('[data-parts-kit]') || document.querySelector('main') || document.body; return [...m.querySelectorAll('button, [data-row], li')].filter((e) => e.offsetParent && /crab/i.test(e.innerText) && e.innerText.length < 200 && !e.closest('[data-shell-side], [data-your-plan]')).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)); });
  await p.screenshot({ path: `${OUT}/${tag}-B3-checklist-${at}.png` }); rec.checklist = { crabRows: [...new Set(cl)].slice(0, 8) };
  const c = p.locator('[data-parts-kit] button, [data-parts-kit] [data-row]', { hasText: /crab/i }).first();
  if (await c.count()) { await c.click({ timeout: 5000 }).catch((e) => { rec.checklist.err = String(e.message).split('\n')[0]; }); await p.waitForTimeout(1500); rec.checklist.read = await crabRead(p); await p.screenshot({ path: `${OUT}/${tag}-B3-checklist-tap-${at}.png` }); }
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[1194, 834], [390, 844]]) {
    const at = String(vp[0]);
    // A (typed) + B
    { const log = {}; const rec = { log }; out.runs['typed@' + at] = rec; const { ctx, p } = await boot(b, vp, log, null);
      try { await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
        await p.screenshot({ path: `${OUT}/typed-A0-landing-${at}.png` });
        await p.getByRole('button', { name: 'Start my event' }).first().click({ timeout: 15000 });
        await p.getByText(/what are we planning/i).first().waitFor({ timeout: 20000 });
        rec.createButtons = await p.evaluate(() => [...document.querySelectorAll('button, [role="radio"], [role="option"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, 40));
        await p.screenshot({ path: `${OUT}/typed-A1-create-${at}.png` });
        await p.getByPlaceholder(/crab feast/i).first().fill(TEXT); await p.waitForTimeout(1500);
        rec.heard = await p.evaluate(() => [...document.querySelectorAll('[data-heard-row]')].map((e) => e.getAttribute('data-heard-row') + ': ' + e.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)));
        await p.screenshot({ path: `${OUT}/typed-A2-heard-${at}.png` });
        await p.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 10000 });
        await p.getByRole('button', { name: /^Open (your|my) plan/ }).waitFor({ timeout: 30000 }); await p.screenshot({ path: `${OUT}/typed-A3-ready-${at}.png` });
        await p.getByRole('button', { name: /^Open (your|my) plan/ }).click(); await p.waitForTimeout(2500);
        rec.saved = await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1) || {}; return { type: e.type, name: e.name, date: e.date, guests: e.guestEstimate, hasCrabPlan: !!e.crabPlan }; });
        await p.screenshot({ path: `${OUT}/typed-A4-plan-${at}.png` });
        await opens(p, 'typed', at, rec);
      } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 200); await p.screenshot({ path: `${OUT}/typed-ERR-${at}.png` }).catch(() => {}); }
      console.log('typed@' + at, JSON.stringify({ ...rec, log: { pageErrors: log.pageErrors.length, consoleErrors: log.consoleErrors.length, failed: log.failed.filter((f) => !f.ours).length, sends: log.sends } }).slice(0, 1800));
      await ctx.close(); }
    // C sample
    { const log = {}; const rec = { log }; out.runs['sample@' + at] = rec; const { ctx, p } = await boot(b, vp, log, 'my-crab-feast');
      try { await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await opens(p, 'sample', at, rec); }
      catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 200); }
      console.log('sample@' + at, JSON.stringify({ ...rec, log: { pageErrors: log.pageErrors.length, consoleErrors: log.consoleErrors.length, failed: log.failed.filter((f) => !f.ours).length, sends: log.sends } }).slice(0, 1500));
      await ctx.close(); }
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
})();
