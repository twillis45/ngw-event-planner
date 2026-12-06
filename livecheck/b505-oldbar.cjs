// #505 R4 — the fold control vs the bottom bar on the OLD tall-iPad layout (?shell=old&parts=old), measured as
// e2e/aTallIPadGetsItsOwnBoard does it: the app's own sample "ev-x-wanda", touch + mobile, dark and light, portrait iPads.
// .escreen.on .efold bottom vs [data-tt-bar] top; also Where you stand (.bento) bottom and the fold's tap height.
// Recorded limit (KNOWN_OVER): 768x1024 may run up to 32px past the bar top; every other size 0. Over that = regression.
// Read-only, signed out, every non-GET aborted. Usage: node livecheck/b505-oldbar.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b505-oldbar';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const KNOWN_OVER = { '768x1024': 32 };
const SIZES = [[744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1194]];
const out = { rows: [], errs: [], sends: 0, writes: {} }; let bad = 0;
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const theme of ['dark', 'light']) for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, colorScheme: theme }); const p = await ctx.newPage();
    p.on('pageerror', (e) => out.errs.push(`${theme} ${w}: ` + e.message.slice(0, 140)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript((th) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-theme', th); }, theme);
    await p.goto(BASE + '?noanalytics=1&shell=old&parts=old', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.locator('[data-tt-head]').waitFor({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1800);
    const m = await p.evaluate(() => { const esc = document.querySelector('.escreen.on'); const bar = document.querySelector('[data-tt-bar]');
      if (!esc || !bar) return { missing: { esc: !!esc, bar: !!bar } };
      const B = bar.getBoundingClientRect(); const f = esc.querySelector('.efold'); const bt = esc.querySelector('.bento'); const F = f && f.getBoundingClientRect();
      const tapMin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap-min')) || 44;
      return { barTop: Math.round(B.top), foldBottom: F ? Math.round(F.bottom) : null, foldH: F ? Math.round(F.height) : null, foldText: f ? f.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : null,
        bentoBottom: bt ? Math.round(bt.getBoundingClientRect().bottom) : null, tapMin,
        ribbonText: (document.querySelector('[data-tt-ribbon]') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim().slice(0, 400) }; });
    const key = `${w}x${h}`; const limit = KNOWN_OVER[key] || 0;
    const over = m.foldBottom != null ? m.foldBottom - m.barTop : null;
    const ok = !m.missing && over !== null && over <= limit && m.foldH >= m.tapMin && m.bentoBottom !== null && m.bentoBottom <= m.barTop;
    if (!ok) bad++;
    out.rows.push({ theme, size: key, ok, foldOverBarPx: over, limit, ...m });
    console.log((ok ? 'ok   ' : 'BAD  ') + `${theme} ${key} fold ${over}px past bar (limit ${limit}) ` + JSON.stringify(m).slice(0, 300));
    await p.screenshot({ path: `${OUT}/R4-${theme}-${key}.png` });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
  console.log('errs', out.errs.length, 'sends', out.sends, JSON.stringify(out.writes)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
