// #496 (crab lines remember male or female; a re-added line gets its own id; v2026.12.05.19) live check, read-only on
// hostv2, signed out (every non-GET aborted; Sentry / Turnstile listed, not counted). The app's own sample crab feast
// ("my-crab-feast"), edited in the test browser only. Mirrors e2e/crabLinesRememberSex. At 390 and 1194 (dark):
//  C1 add "large dozen ×2" via "male $72" and "large half bushel ×1" via "female $145" → labels
//     ["2× dozen large male", "1× half bushel large female"], "about 60 crabs", "about $289 from your prices"; same after reload
//  C2 the add form has a "Male or female" choice (Either checked by default); "medium bushel ×1, Female" and
//     "jumbo dozen ×1" → ["1× bushel medium female", "1× dozen jumbo"]
//  C3 add large dozen ×1, ×2, remove the first, add ×3 → two count inputs with DIFFERENT ids; first count 10 stays its
//     own (second stays 12); labels ["2× dozen large", "3× dozen large"]
//  E 0 page errors, 0 app sends
// Usage: node livecheck/b496.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b496';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const EV = 'my-crab-feast';
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((id) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark'); localStorage.setItem('ngw-hostv2-last-event', id); }, EV);
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await settle(p);
  return { ctx, p };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); };
async function openCrabs(p) {
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section]', { hasText: 'The crab order' }).first().click({ timeout: 10000 }); }
  else await p.locator('[data-shell-side] [data-side-section]', { hasText: 'The crab order' }).first().click({ timeout: 10000 });
  const sheet = p.getByRole('dialog', { name: 'The crab order' }); await sheet.waitFor({ timeout: 10000 }); await p.waitForTimeout(500); return sheet;
}
const pick = (sheet, group, option) => sheet.getByRole('radiogroup', { name: group }).getByRole('radio', { name: option, exact: true }).click({ timeout: 5000 });
async function addLine(sheet, { size, unit, qty, price, sex }) {
  await pick(sheet, 'Crab size', size); await pick(sheet, 'Crab unit', unit);
  await sheet.getByLabel('How many').fill(String(qty));
  if (price) await sheet.getByRole('button', { name: price, exact: true }).click({ timeout: 5000 });
  if (sex) await pick(sheet, 'Male or female', sex);
  await sheet.getByRole('button', { name: 'Add it', exact: true }).click({ timeout: 5000 }); await sheet.page().waitForTimeout(300);
}
const lineRows = (sheet) => sheet.locator('.line:has(input[id^="crabline-"])');
const labels = (sheet) => lineRows(sheet).locator('> div:first-child > span:first-child').allInnerTexts();
const flat = (s) => String(s || '').replace(/\s+/g, ' ');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    { const { ctx, p } = await boot(b, vp); let err = null, l1 = null, t1 = '', l2 = null, t2 = '';
      try { let sheet = await openCrabs(p);
        await addLine(sheet, { size: 'large', unit: 'dozen', qty: 2, price: 'male $72' });
        await addLine(sheet, { size: 'large', unit: 'half bushel', qty: 1, price: 'female $145' });
        l1 = await labels(sheet); t1 = flat(await sheet.innerText());
        await p.screenshot({ path: `${OUT}/C1-${vp[0]}.png` });
        await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await settle(p);
        sheet = await openCrabs(p); l2 = await labels(sheet); t2 = flat(await sheet.innerText());
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      const want = ['2× dozen large male', '1× half bushel large female'];
      rec(`C1 male/female kept, totals, after reload ${at}`, !err && same(l1, want) && same(l2, want) && /about 60 crabs/.test(t1) && /about \$289 from your prices/.test(t1) && /about 60 crabs/.test(t2) && /about \$289 from your prices/.test(t2),
        { err, labels: l1, afterReload: l2, crabs60: /about 60 crabs/.test(t1), price289: /about \$289 from your prices/.test(t1) });
      await ctx.close(); }
    { const { ctx, p } = await boot(b, vp); let err = null, l = null, either = null;
      try { const sheet = await openCrabs(p);
        either = await sheet.getByRole('radiogroup', { name: 'Male or female' }).getByRole('radio', { name: 'Either', exact: true }).getAttribute('aria-checked', { timeout: 5000 });
        await addLine(sheet, { size: 'medium', unit: 'bushel', qty: 1, sex: 'Female' }); await addLine(sheet, { size: 'jumbo', unit: 'dozen', qty: 1 });
        l = await labels(sheet); await p.screenshot({ path: `${OUT}/C2-${vp[0]}.png` });
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`C2 "Male or female" choice, Either by default ${at}`, !err && either === 'true' && same(l, ['1× bushel medium female', '1× dozen jumbo']), { err, eitherChecked: either, labels: l });
      await ctx.close(); }
    { const { ctx, p } = await boot(b, vp); let err = null, ids = null, v = null, l = null;
      try { const sheet = await openCrabs(p);
        await addLine(sheet, { size: 'large', unit: 'dozen', qty: 1 }); await addLine(sheet, { size: 'large', unit: 'dozen', qty: 2 });
        await lineRows(sheet).first().getByRole('button', { name: 'Remove line' }).click({ timeout: 5000 }); await p.waitForTimeout(300);
        await addLine(sheet, { size: 'large', unit: 'dozen', qty: 3 });
        const counts = lineRows(sheet).locator('input[id$="-count"]'); ids = await counts.evaluateAll((els) => els.map((e) => e.id));
        await counts.nth(0).fill('10'); await p.waitForTimeout(300); v = [await counts.nth(0).inputValue(), await counts.nth(1).inputValue()];
        l = await labels(sheet); await p.screenshot({ path: `${OUT}/C3-${vp[0]}.png` });
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`C3 re-added line gets its own id ${at}`, !err && !!ids && ids.length === 2 && new Set(ids).size === 2 && !!v && v[0] === '10' && v[1] === '12', { err, ids, values: v, labels: l });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
