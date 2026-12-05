// #468 (phone-search, v2026.12.05.9) live check, read-only on hostv2, signed out (every non-GET aborted, Sentry /
// Turnstile listed, not counted). E2E_TEST_ plans, local only. Mirrors e2e/thePhoneHasOneSearchButton.
// At 390 (dark):
//  1 on Next step, Your plan, The Day, After: one [data-phone-search] "Search", 44x44, top right (right 370, top 20), same
//    place on every tab, not lit (no .cta/.primary); it opens the Search dialog (combobox "Search places and plans"),
//    Escape closes it; Ctrl+K opens the same dialog
//  2 its own row: the button ends above the tab's title on all four tabs; a long plan name on Next step / After starts
//    below it at full width (>300px)
//  3 Your plan: no "Search your plan" field ([data-yp-search] gone), exactly one visible Search button
//  4 The Day opens with its name: [data-day-head] h2 "The Day", ≥28px, below the button; first card below the title
//  5 nothing interactive under the button on any tab; its centre hits the button
//  6 signed out, a plan not yet saved: "Not saved yet." sits in the Search row (same .phone-search-slot), left of the
//    button, on one line, its targets ≥44px
// At 1194: 7 the sidebar Search row is there and opens Search; no phone button (no regression).
//  E 0 console / page errors, 0 app sends
// Usage: node livecheck/b468.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b468';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-phone-search', name: 'E2E_TEST_ Supper at ours with the whole extended family and friends', type: 'Dinner Party', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [] };
const ASK = { ...EV, id: 'cust-e2e-test-phone-search-ask', rsvpCode: 'e2e-test-phone-ask-code', createdAt: '2026-10-01T10:00:00.000Z' };
const TABS = ['next', 'plan', 'day', 'after'];
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

async function boot(b, [w, h], ev, q = '?noanalytics=1&elegant=1') {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const rq = r.request(); const u = new URL(rq.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(rq.method())) { const k = rq.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.goto(BASE + q, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
const tab = async (p, id) => { await p.locator(`[data-shell-tab="${id}"]`).click({ timeout: 8000 }).catch(() => {}); await p.evaluate(() => { const a = document.getElementById('app'); if (a) a.scrollTop = 0; window.scrollTo(0, 0); }); await p.waitForTimeout(500); };
const btnBox = (p) => p.locator('[data-phone-search]').first().boundingBox().catch(() => null);
const under = (p) => p.evaluate(() => { const b = document.querySelector('[data-phone-search]'); if (!b) return { missing: true };
  const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  const sel = 'a[href], button, input, select, textarea, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])';
  const over = [...document.querySelectorAll(sel)].filter((el) => { if (el === b || b.contains(el) || el.contains(b)) return false; const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false; const q = el.getBoundingClientRect(); if (!q.width || !q.height) return false;
    return q.x < r.x + r.width && q.x + q.width > r.x && q.y < r.y + r.height && q.y + q.height > r.y; }).map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40));
  return { over, hitIsButton: !!hit && (hit === b || b.contains(hit)) }; });

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  { const { ctx, p } = await boot(b, [390, 844], EV);
    const per = {}; let first = null; let c1 = true, c2 = true, c5 = true;
    for (const id of TABS) {
      await tab(p, id); const btn = p.locator('[data-phone-search]');
      const n = await btn.count(); const name = n ? await btn.first().getAttribute('aria-label') : null; const box = await btnBox(p);
      const cls = n ? await btn.first().getAttribute('class') : null;
      if (box && !first) first = box;
      await p.screenshot({ path: `${OUT}/tab-${id}-390.jpg`, type: 'jpeg', quality: 70 });
      let opens = false, closes = false, ctrlK = false;
      if (n) { await btn.first().click({ timeout: 5000 }).catch(() => {}); const pal = p.getByRole('dialog', { name: 'Search' });
        opens = await pal.isVisible().catch(() => false) && await pal.getByRole('combobox', { name: 'Search places and plans' }).isVisible().catch(() => false);
        await p.keyboard.press('Escape'); await p.waitForTimeout(300); closes = (await pal.count()) === 0;
        await p.keyboard.press('Control+k'); await p.waitForTimeout(500); ctrlK = await pal.isVisible().catch(() => false); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
      const title = p.locator('[data-tt-title]:visible, [data-yp-head]:visible, [data-day-head]:visible').first(); const t = await title.boundingBox().catch(() => null);
      const u = n ? await under(p) : { missing: true };
      per[id] = { n, name, box: box && { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height), r: Math.round(box.x + box.width) }, lit: /\b(cta|primary)\b/.test(cls || ''), opens, closes, ctrlK,
        titleTop: t && Math.round(t.y), titleW: t && Math.round(t.width), aboveTitle: !!(box && t && box.y + box.height <= t.y + 0.5), under: u };
      const x = per[id];
      if (!(n === 1 && name === 'Search' && box && x.box.w === 44 && x.box.h === 44 && x.box.r === 370 && Math.abs(x.box.y - 20) <= 1 && Math.abs(box.x - first.x) < 1 && Math.abs(box.y - first.y) < 1 && !x.lit && opens && closes && ctrlK)) c1 = false;
      if (!x.aboveTitle || ((id === 'next' || id === 'after') && !(x.titleW > 300))) c2 = false;
      if (!(u.over && u.over.length === 0 && u.hitIsButton)) c5 = false;
    }
    rec('1 one Search button, same place on 4 tabs, opens Search (+Ctrl+K) @390', c1, Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { n: v.n, name: v.name, box: v.box, lit: v.lit, opens: v.opens, closes: v.closes, ctrlK: v.ctrlK }])));
    rec('2 own row above the title; long name full width @390', c2, Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { aboveTitle: v.aboveTitle, titleTop: v.titleTop, titleW: v.titleW }])));
    await tab(p, 'plan'); const yp = await p.locator('[data-yp-search]').count(); const ypText = await p.getByRole('button', { name: /Search your plan/ }).count();
    const vis = await p.getByRole('button', { name: 'Search', exact: true }).filter({ visible: true }).count();
    rec('3 Your plan: no "Search your plan" field, one Search @390', yp === 0 && ypText === 0 && vis === 1, { ypSearch: yp, searchYourPlan: ypText, visibleSearch: vis });
    await tab(p, 'day'); const h = p.locator('[data-day-head] h2'); const ht = ((await h.first().innerText().catch(() => '')) || '').trim();
    const hfs = await h.first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)).catch(() => null); const hb = await h.first().boundingBox().catch(() => null); const bb = await btnBox(p);
    const card = await p.locator('.day-sec .card').first().boundingBox().catch(() => null);
    rec('4 The Day opens with its name @390', ht === 'The Day' && hfs >= 28 && !!hb && !!bb && hb.y >= bb.y + bb.height && (!card || card.y >= hb.y + hb.height), { title: ht, fontPx: hfs, titleTop: hb && Math.round(hb.y), btnBottom: bb && Math.round(bb.y + bb.height), firstCardTop: card && Math.round(card.y) });
    rec('5 nothing under the button on any tab @390', c5, Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.under])));
    await ctx.close(); }
  { const { ctx, p } = await boot(b, [390, 844], ASK); await p.locator('[data-keep-ask]').waitFor({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(500);
    const g = await p.evaluate(() => { const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; };
      const a = document.querySelector('[data-keep-ask]'); const bt = document.querySelector('[data-phone-search]'); if (!a || !bt) return { ask: !!a, btn: !!bt };
      const t = a.querySelector('.keep-ask-t'); const lh = parseFloat(getComputedStyle(t).lineHeight);
      return { ask: true, btn: true, sameSlot: !!a.closest('.phone-search-slot') && a.closest('.phone-search-slot') === bt.closest('.phone-search-slot'), askBox: box(a), btnBox: box(bt), text: (t.innerText || '').trim(), oneLine: t.getBoundingClientRect().height < lh * 1.5, cut: t.scrollWidth > t.clientWidth + 1,
        targets: [...a.querySelectorAll('button')].map((x) => ({ n: x.getAttribute('aria-label') || x.innerText.trim(), ...box(x) })) }; });
    await p.screenshot({ path: `${OUT}/signed-out-row-390.jpg`, type: 'jpeg', quality: 70 });
    const mid = g.btnBox ? g.btnBox.y + g.btnBox.h / 2 : null;
    rec('6 "Not saved yet." shares the Search row @390', !!g.sameSlot && g.askBox.r <= g.btnBox.x && mid > g.askBox.y && mid < g.askBox.b && g.text === 'Not saved yet.' && g.oneLine && !g.cut && g.targets.every((t) => t.w >= 44 && t.h >= 44), g);
    await ctx.close(); }
  { const { ctx, p } = await boot(b, [1194, 834], EV);
    const row = p.locator('[data-shell-side] [data-shell-search]'); const rv = await row.isVisible().catch(() => false); const rt = rv ? ((await row.innerText()) || '').trim() : null;
    const phone = await p.locator('[data-phone-search]').count(); await row.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500);
    const opens = await p.getByRole('dialog', { name: 'Search' }).isVisible().catch(() => false);
    await p.screenshot({ path: `${OUT}/ipad-1194.jpg`, type: 'jpeg', quality: 70 });
    rec('7 iPad keeps its sidebar Search row, no phone button @1194', rv && /Search/.test(rt || '') && phone === 0 && opens, { sidebarRow: rv, text: rt, phoneButtons: phone, opens });
    await ctx.close(); }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
