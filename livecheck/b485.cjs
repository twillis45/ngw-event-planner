// #485 (trim-pinned-card-cover, v2026.12.04.20) live check, read-only on hostv2 (every non-GET aborted, Sentry / Turnstile
// listed, not counted). Pinned bars cover the list as it scrolls. Plan: the spec's E2E_TEST_ game night at $200 for 12,
// local only. At 390 and 1194 (dark), with the spec's own probe (showThrough: scroll the bar's block past it, then sample
// elementFromPoint over the band between the scroller's top edge and the bar's bottom; anything that is not the bar is
// list content showing around it):
//  1 ?open=trim: the trim gap is pinned and nothing shows around it (the .16 nit: a button peeking out at the top right)
//  2 trim mode lands with no control half under the gap
//  3 an opened item's bar (open the first row in the trim list) is pinned and nothing shows around it
//  E 0 console / page errors; 0 app sends
// Usage: node livecheck/b485.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b485';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-pin-cover', name: 'E2E_TEST_ Game night', type: 'Watch Party', createdAt: '2026-11-20', date: dateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 200 };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
/* v2026.12.05.6 (#493): probe updated to the spec's — `above` = a bar pinned above this one in the same scroller (the trim gap);
   this bar then pins at that bar's bottom, and a point on that bar counts as covered. */
const showThrough = (locator, above) => locator.evaluate(async (bar, aboveSel) => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let sc = bar.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  sc = sc || document.scrollingElement;
  const edge = () => (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top + sc.clientTop);
  // Scroll the bar to where it pins, then on until its own block runs out
  // (keeping 40px of the block under it), capped at 300px past.
  const block = bar.parentElement.getBoundingClientRect();
  const b0 = bar.getBoundingClientRect();
  const past = Math.max(0, Math.min(300, block.bottom - b0.bottom - 40));
  sc.scrollTop += (b0.top - edge()) + past;
  await frame();
  const b = bar.getBoundingClientRect();
  const top = edge();
  const ab = aboveSel ? sc.querySelector(aboveSel) : null;
  const pinAt = ab ? ab.getBoundingClientRect().bottom - top : parseFloat(getComputedStyle(sc).paddingTop || '0');
  const pinned = past > 20 && Math.abs(b.top - top - pinAt) < 2 + (ab ? 0 : pinAt);
  const out = [];
  for (let y = Math.ceil(top) + 0.5; y < b.bottom - 0.5; y += 2) {
    for (let x = Math.ceil(b.left) + 0.5; x < b.right; x += 4) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === bar || bar.contains(hit) || hit.contains(bar) || (ab && ab.contains(hit))) continue;
      out.push(`${Math.round(x)},${Math.round(y)} ${hit.tagName.toLowerCase()}.${String(hit.className).trim().replace(/\s+/g, '.')}`);
    }
  }
  return { pinned, gapAbove: Math.round(b.top - top), count: out.length, first: out.slice(0, 6) };
}, above || null);
async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, PLAN);
  await p.goto(BASE + '?noanalytics=1&elegant=1&open=trim', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(2000);
  return { ctx, p, sheet: p.locator('.sheet').last() };
}
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    // 2 landing (before any scroll)
    { const { ctx, p, sheet } = await boot(b, vp); const gap = sheet.locator('[data-trim-gap]');
      const vis = await gap.isVisible().catch(() => false);
      const under = vis ? await gap.evaluate((g) => { let sc = g.parentElement; while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const top = sc.getBoundingClientRect().top, bottom = g.getBoundingClientRect().bottom;
        return [...sc.querySelectorAll('button, [role="button"], h2, h3, .shelf-label')].filter((e) => !g.contains(e) && e.getClientRects().length).map((e) => [e, e.getBoundingClientRect()])
          .filter(([, r]) => r.height > 0 && r.top < bottom - 0.5 && r.bottom > top + 0.5).map(([e, r]) => `${e.tagName.toLowerCase()} "${e.textContent.trim().slice(0, 20)}" ${Math.round(r.top)}-${Math.round(r.bottom)} (gap ends ${Math.round(bottom)})`); }) : ['gap not shown'];
      await p.screenshot({ path: `${OUT}/trim-landing-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`2 lands with nothing under the gap ${at}`, vis && under.length === 0, { gapShown: vis, underGap: under });
      // 1 pinned gap covers the list
      const r = vis ? await showThrough(gap) : null;
      await p.screenshot({ path: `${OUT}/trim-scrolled-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`1 trim gap covers the list ${at}`, !!r && r.pinned && r.count === 0, { probe: r });
      await ctx.close(); }
    // 3 an opened item's bar
    { const { ctx, p, sheet } = await boot(b, vp); const open = sheet.getByRole('button', { name: /^Open / }).first(); const on = await open.getAttribute('aria-label').catch(() => null);
      await open.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(800);
      const bar = p.locator('[data-food-open] .fo-bar').first(); const vis = await bar.isVisible().catch(() => false);
      const inPane = vis ? await bar.evaluate((x) => !!x.closest('.fo-pane')) : null;
      const r = vis ? await showThrough(bar, inPane ? null : '[data-trim-gap]') : null;
      const seen = vis ? await bar.evaluate((x) => { const q = x.getBoundingClientRect(); const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!hit && x.contains(hit); }) : false;
      await p.screenshot({ path: `${OUT}/item-bar-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`3 opened item's bar covers ${at}`, !!r && r.pinned && r.count === 0 && seen, { opened: on, barShown: vis, inPane, centreSeen: seen, probe: r });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
