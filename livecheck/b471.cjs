// #471 (ipad-review-truth, v2026.12.04.9) live check, read-only on hostv2 (every non-GET aborted, analytics answered here).
// Plan: an E2E_TEST_ watch party for 13 guests two days out (the spec's WATCH fixture), local only. At iPad 1024x768,
// 768x1024, 1194x834 and 834x1194 (dark):
//  1 each part row's status in the side list (or Your plan where there is no sidebar) matches its page's Start to
//    finish: "done" only at N of N; Venue is not Done while its page has steps open
//  1b "N of M handled" counts the rows that show a status
//  2 hiring / space / seating carry a status; tools and places (calendar, messages, cohosts, family, pass) carry none
//  3/4 Space: whole supply names ("Rent folding chairs", "Have the second screen"), "What to bring" once, no "Still to get:"
//  4 People you're hiring: "No one hired yet" once, no "No vendors on this event yet."
//  6 Food never says "unanswered"; it says "3 guests haven't picked a meal"
//  E 0 console / page errors
// Usage: node livecheck/b471.cjs <outdir>   (SIZES=1024x768,... to pick)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b471';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SIZES = (process.env.SIZES || '1024x768,768x1024,1194x834,834x1194').split(',').map((s) => s.split('x').map(Number));
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const g = (i, extra) => ({ id: 'wg' + i, name: 'Guest ' + (i + 1), email: 'wg' + i + '@example.com', rsvp: 'Yes', ...extra });
const WATCH = {
  id: 'e2e-test-ipad-watch', name: 'E2E_TEST_ Finals watch party', type: 'Watch Party', date: dateIn(2), startTime: '19:00', createdAt: dateIn(-10),
  guestMode: 'list', guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  venue: 'Riverside Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  capacityOwned: { 'second screen': true },
  guests: [g(0, { meal: 'Pescatarian', diets: ['Pescatarian'] }), ...Array.from({ length: 12 }, (_, i) => g(i + 1, i < 9 ? { meal: 'Standard' } : {}))],
};
const PAGES = [['venue', 'venue'], ['food', 'food'], ['budget', 'money'], ['vendors', 'vendors'], ['space', 'space'], ['seating', 'seating']];
const TOOLS = ['calendar', 'messages', 'cohosts', 'family', 'pass'];
const rows = []; let bad = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true }); const allErrs = [];
  for (const [w, h] of SIZES) {
    const at = `${w}x${h}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(at + ' pageerror: ' + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return r.abort();
      return r.continue(); });
    await p.addInitScript((e) => {
      navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, WATCH);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const hasSide = async () => (await p.locator('[data-side-section]').count()) > 0;
    const closeAll = async () => { for (let i = 0; i < 3 && (await p.locator('.sheet, [data-parts-kit]').count()); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
    const toIndex = async () => { await closeAll();
      const menu = p.locator('[data-shell-menu]'); if ((await menu.count()) && (await menu.first().getAttribute('aria-expanded')) !== 'true' && await menu.first().isVisible().catch(() => false)) { await menu.first().click(); await p.waitForTimeout(500); }
      if (await hasSide()) return 'side';
      const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
      if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.locator('[data-your-plan]').waitFor({ timeout: 8000 }).catch(() => {}); return 'your-plan'; }
      return 'none'; };
    const rowSel = async (k) => ((await hasSide()) ? `[data-side-section="${k}"]` : `[data-your-plan] [data-yp-section="${k}"]`);
    const statusOf = async (k) => { const st = p.locator((await rowSel(k)) + ' [data-yp-state]'); return (await st.count()) ? st.first().getAttribute('data-yp-state') : null; };
    const openPart = async (k, part) => { await toIndex(); await p.locator(await rowSel(k)).first().click({ timeout: 8000 }); const kit = p.locator(`[data-parts-kit="${part}"]`).first(); await kit.waitFor({ timeout: 10000 }); await p.waitForTimeout(600); return kit; };
    const s2f = async (kit) => { const fold = kit.locator('[data-path-fold] .val');
      if (await fold.count()) { const m = /(\d+) of (\d+) done/.exec((await fold.first().textContent()) || ''); if (m) return { done: +m[1], total: +m[2] }; }
      const st = await kit.locator('[data-path]').first().locator('[data-step]').evaluateAll((els) => els.map((el) => el.getAttribute('data-state'))).catch(() => []);
      return { done: st.filter((s) => s === 'done').length, total: st.length }; };
    const idx = await toIndex(); await p.screenshot({ path: `${OUT}/index-${at}.jpg`, type: 'jpeg', quality: 70 });
    // 1: each part row vs its page
    const per = [];
    for (const [k, part] of PAGES) {
      let kit; try { kit = await openPart(k, part); } catch (e) { per.push({ k, err: String(e.message).split('\n')[0].slice(0, 120) }); continue; }
      const asking = (await kit.locator('[data-question]').count()) > 0; const { done, total } = asking ? { done: 0, total: 1 } : await s2f(kit);
      if (k === 'space') await p.screenshot({ path: `${OUT}/space-${at}.jpg`, type: 'jpeg', quality: 60 });
      await toIndex(); const st = await statusOf(k);
      per.push({ k, page: asking ? 'question' : `${done} of ${total}`, row: st, ok: total > 0 && st !== null && (st === 'done') === (done === total) });
    }
    rec(`1 row = page @${at} (${idx})`, per.every((x) => x.ok), { per });
    const venue = per.find((x) => x.k === 'venue') || {};
    rec(`1 Venue not Done while open @${at}`, venue.ok && venue.row !== 'done' && !/^(\d+) of \1$/.test(venue.page || ''), { venue });
    // 1b handled line
    await toIndex();
    const states = await p.locator((await hasSide()) ? '[data-shell-row]' : '[data-your-plan] .yp-row').evaluateAll((els) => els.map((el) => { const t = el.querySelector('[data-yp-state]'); return t ? t.getAttribute('data-yp-state') : null; }));
    const shown = states.filter(Boolean); const d = shown.filter((s) => s === 'done').length;
    const want = d === shown.length ? `All ${shown.length} handled` : `${d} of ${shown.length} handled`;
    const line = ((await p.locator((await hasSide()) ? '[data-side-prog]' : '[data-yp-prog]').first().textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    rec(`1b handled line @${at}`, shown.length > 4 && line.includes(want), { line, want });
    // 2 tools carry no status
    const tools = {}; for (const k of TOOLS) { if (await p.locator(await rowSel(k)).count()) tools[k] = await statusOf(k); }
    const hire = {}; for (const k of ['vendors', 'space', 'seating']) hire[k] = await statusOf(k);
    rec(`2 parts have status, tools none @${at}`, Object.values(hire).every((v) => v !== null) && Object.values(tools).every((v) => v === null), { hire, tools });
    if (w === 1194 || w === 1024) {
      // 3/4 Space
      const sp = await openPart('space', 'space').catch(() => null);
      if (sp) { const names = await sp.locator('[data-part-rows="bring"] .nm').evaluateAll((els) => els.map((el) => (el.firstChild && el.firstChild.textContent) || ''));
        const fig = await sp.locator('[data-part-hero] .fig').first().textContent().catch(() => null);
        const still = await sp.getByText(/Still to get:/).count(); const wtb = await sp.locator('h2.psh', { hasText: 'What to bring' }).count();
        rec(`3/4 Space names + once @${at}`, names.includes('Rent folding chairs') && names.includes('Have the second screen') && !names.some((r) => /\b(folding|cocktail|second|extra)$/i.test(r) || /^Have these /.test(r)) && still === 0 && wtb === 1,
          { names, fig, stillToGet: still, whatToBring: wtb }); }
      else rec(`3/4 Space @${at}`, false, { err: 'Space page did not open' });
      const vd = await openPart('vendors', 'vendors').catch(() => null);
      if (vd) { const fig = await vd.locator('[data-part-hero] .fig').first().textContent().catch(() => null); const dup = await vd.getByText('No vendors on this event yet.').count();
        rec(`4 Hiring says it once @${at}`, (fig || '').trim() === 'No one hired yet' && dup === 0, { fig, dupSentence: dup }); }
      const fd = await openPart('food', 'food').catch(() => null);
      if (fd) { const fold = fd.locator('[data-path-fold] button'); if ((await fold.count()) && (await fold.first().getAttribute('aria-expanded')) === 'false') await fold.first().click();
        await p.waitForTimeout(400); const diet = ((await fd.locator('[data-step="diet"]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
        const un = /unanswered/i.test(await fd.innerText().catch(() => ''));
        rec(`6 Food never "unanswered" @${at}`, diet.includes('3 guests haven’t picked a meal') && !un, { diet: diet.slice(0, 160), unanswered: un }); }
    }
    allErrs.push(...errs); await ctx.close();
  }
  rec('E console/page errors', allErrs.length === 0, { errs: allErrs.slice(0, 8) });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
