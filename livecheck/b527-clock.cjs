// b527 with the browser clock set to 12/8/2026 (the date the script's literal dates were written for). Diagnostic only: use when plain b527 fails T5 only because Dec 12 is now in the past.
// #527 (the date editor says what it does; v2026.12.08.1) live check, read-only on hostv2, signed out (every non-GET aborted).
// A made-up DATELESS plan "E2E_TEST_ Supper"; Date & time → From / To editor ([data-date-range]). Confirms write to this
// test browser's localStorage only. At 390x844 and 1194x834 (dark):
//  T1 To only (From empty): line "One day · Dec 13. Set “From” if it starts earlier."; button "Move everything to this date";
//     nothing written before the tap; the button label reads at ≥ 4.5:1 contrast; tap writes date 2026-12-13, no end date
//  T2 From + To (Dec 12, Dec 13): line "Dates · Dec 12–13 (1 night)"; button "Move everything to these dates"
//  T3 From only: line "One day. Set “To” if it runs longer."; button "Move everything to this date"
//  T4 To not after From: line says "The last day has to come after the first day"; the tap says why (a toast), never silent
//  T5 the good path still saves [2026-12-12, 2026-12-13]
// Usage: node livecheck/b527.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b527';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const EV = { id: 'e2e-test-date-says', name: 'E2E_TEST_ Supper', type: 'Dinner Party', createdAt: '2026-11-01T12:00:00.000Z', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w;
    const ctx = await b.newContext({ viewport: { width: w, height: vp[1] }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage(); await p.clock.install({ time: new Date('2026-12-08T17:00:00Z') });
    p.on('pageerror', (e) => allErrs.push(`${w} ` + String(e.stack || e.message).slice(0, 300)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); } return r.continue(); });
    await p.addInitScript((e) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
    let err = null; const R = {};
    try {
      if (w < 1024) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-part]', { hasText: 'Date & time' }).first().click({ timeout: 8000 }); }
      else await p.locator('[data-shell-side] [data-yp-part], [data-shell-side] [data-side-section]', { hasText: 'Date & time' }).first().click({ timeout: 8000 });
      await p.waitForTimeout(1500);
      const surface = p.locator('[data-parts-kit]:not([data-under]), .sheet').last();
      const range = surface.locator('[data-date-range]').first(); await range.waitFor({ timeout: 8000 });
      const line = surface.locator('[data-date-range] + p.grounding').first(); const move = surface.getByRole('button', { name: /^Move everything to th(is date|ese dates)$/ }).first();
      const read = async () => ({ line: flat(await line.innerText().catch(() => '')), button: flat(await move.innerText().catch(() => '')) });
      // T1 To only
      await range.getByLabel('Last day').fill('2026-12-13'); await p.waitForTimeout(400); R.t1 = await read();
      R.t1.contrast = await move.evaluate((el) => { const c = (s) => { const m = s.match(/[\d.]+/g).map(Number); return m; }; const cs = getComputedStyle(el); let bg = null, n = el;
        while (n && !bg) { const b2 = getComputedStyle(n).backgroundColor; const m = b2.match(/[\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > 0.9)) bg = c(b2); n = n.parentElement; }
        const fg = c(cs.color); const L = (rgb) => { const f = rgb.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
        if (!bg) return null; const a = L(fg), b3 = L(bg); return +((Math.max(a, b3) + 0.05) / (Math.min(a, b3) + 0.05)).toFixed(2); }).catch(() => null);
      R.t1.before = (await saved()).date || ''; await p.screenshot({ path: `${OUT}/T1-to-only-${w}.png` });
      await move.click({ timeout: 5000 }); await p.waitForTimeout(1200); const s1 = await saved(); R.t1.after = [s1.date || '', s1.endDate || ''];
      // reopen the editor
      const more = p.locator('[data-parts-kit]:not([data-under])').getByRole('button', { name: 'More', exact: true }).first(); if (await more.count()) { await more.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500); await p.getByText('Everything on one page').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(900); }
      const range2 = p.locator('[data-date-range]').last(); const line2 = p.locator('[data-date-range] + p.grounding').last(); const move2 = p.getByRole('button', { name: /^Move everything to th(is date|ese dates)$/ }).last();
      const read2 = async () => ({ line: flat(await line2.innerText().catch(() => '')), button: flat(await move2.innerText().catch(() => '')) });
      // T2 both
      await range2.getByLabel('Event date').fill('2026-12-12'); await range2.getByLabel('Last day').fill('2026-12-13'); await p.waitForTimeout(400); R.t2 = await read2(); await p.screenshot({ path: `${OUT}/T2-both-${w}.png` });
      // T3 From only
      await range2.getByLabel('Last day').fill(''); await p.waitForTimeout(400); R.t3 = await read2(); await p.screenshot({ path: `${OUT}/T3-from-only-${w}.png` });
      // T4 To not after From
      await range2.getByLabel('Last day').fill('2026-12-12'); await p.waitForTimeout(400); R.t4 = await read2(); await move2.click({ timeout: 5000 }); await p.waitForTimeout(700);
      R.t4.toast = flat(await p.locator('.toast').first().innerText({ timeout: 2500 }).catch(() => '')); await p.screenshot({ path: `${OUT}/T4-not-after-${w}.png` });
      // T5 good path
      await range2.getByLabel('Last day').fill('2026-12-13'); await p.waitForTimeout(400); await move2.click({ timeout: 5000 }); await p.waitForTimeout(1200); const s5 = await saved(); R.t5 = [s5.date || '', s5.endDate || ''];
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/ERR-${w}.png` }).catch(() => {}); }
    const t1 = R.t1 || {};
    rec(`T1 To only reads and saves as one day ${at}`, !err && t1.line === 'One day · Dec 13. Set “From” if it starts earlier.' && t1.button === 'Move everything to this date' && t1.before === '' && JSON.stringify(t1.after) === JSON.stringify(['2026-12-13', '']) && (t1.contrast === null || t1.contrast >= 4.5), { err, ...t1 });
    rec(`T2 From + To ${at}`, !err && R.t2 && R.t2.line === 'Dates · Dec 12–13 (1 night)' && R.t2.button === 'Move everything to these dates', { t2: R.t2 });
    rec(`T3 From only ${at}`, !err && R.t3 && R.t3.line === 'One day. Set “To” if it runs longer.' && R.t3.button === 'Move everything to this date', { t3: R.t3 });
    rec(`T4 To not after From: says why, never silent ${at}`, !err && R.t4 && /The last day has to come after the first day/.test(R.t4.line) && /The last day has to come after the first day/.test(R.t4.toast), { t4: R.t4 });
    rec(`T5 the good path still saves ${at}`, !err && JSON.stringify(R.t5) === JSON.stringify(['2026-12-12', '2026-12-13']), { t5: R.t5 });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 4), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
