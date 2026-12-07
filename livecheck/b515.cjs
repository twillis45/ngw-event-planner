// #515 (kit rows: a long value wraps, never over its label) live check, read-only on hostv2, signed out (every non-GET
// aborted). The b512 fixture (made-up Thanksgiving plan; a late shellfish reply and a celiac reply, so the Dietary needs
// row carries the long "New from a reply: gluten-free, shellfish · …" value). Food → Start to finish, at 390 (and 1194 as
// a control). For each step row, measured by the TEXT boxes (Range rects), not the element boxes:
//  K1 the label's text and the value's text do not overlap
//  K2 the value's text stays inside the window (right edge ≤ innerWidth)
// Rows named in particular: "Dietary needs", "Cooking or potluck". Screenshots: path-<w>.png.
// Usage: node livecheck/b515.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b515';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-late-allergy', name: 'E2E_TEST_ Supper', type: 'Thanksgiving Hosting', createdAt: new Date().toISOString(), date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', totalBudget: 60000,
  budget: [], vendors: [], timeline: [], foodChoices: ALL_SET, dietaryNoted: true, dietCounts: { Shellfish: 0 },
  guests: [
    { id: 'g1', name: 'Casey Example', email: 'casey@example.com', rsvp: 'Yes' },
    { id: 'g2', name: 'Robin Example', email: 'robin@example.com', rsvp: 'Yes', allergens: ['Shellfish'] },
    { id: 'g3', name: 'Jamie Example', email: 'jamie@example.com', rsvp: 'Yes', needs: 'Celiac' },
    { id: 'g4', name: 'Drew Example', email: 'drew@example.com', rsvp: 'Yes' },
  ] };
const STEPS = ['Cooking or potluck', 'The menu', 'Dietary needs', 'Who brings what', 'The shopping list', 'Bought'];
const rows = []; let bad = 0; const allErrs = []; let sends = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w} ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); if (/posthog/.test(q.url())) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) sends++; return r.abort(); } return r.continue(); });
    await p.addInitScript((e) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(2500); let err = null, m = [];
    try {
      if (w >= 1024) await p.locator('[data-side-section="food"]').first().click({ timeout: 8000 });
      else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="food"]').first().click({ timeout: 8000 }); }
      await p.waitForTimeout(1200);
      const kit = p.locator('[data-parts-kit="food"]:not([data-under])');
      await kit.getByRole('button', { name: /start to finish/i }).first().click({ timeout: 6000 }); await p.waitForTimeout(900);
      await kit.getByRole('button', { name: /Dietary needs/ }).first().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(400);
      m = await p.evaluate((steps) => {
        const kit = document.querySelector('[data-parts-kit="food"]:not([data-under])');
        const textRect = (node) => { const r = document.createRange(); r.selectNodeContents(node); const rs = [...r.getClientRects()]; if (!rs.length) return null;
          return { left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)), top: Math.min(...rs.map((x) => x.top)), bottom: Math.max(...rs.map((x) => x.bottom)), lines: rs.length }; };
        const hits = (a, b2) => a && b2 && a.left < b2.right - 0.5 && b2.left < a.right - 0.5 && a.top < b2.bottom - 0.5 && b2.top < a.bottom - 0.5;
        return steps.map((label) => {
          const btn = [...kit.querySelectorAll('button, [role="button"], a')].find((e) => e.offsetParent && e.innerText.trim().replace(/^[^A-Za-z]+/, '').startsWith(label) && e.innerText.length < 300);
          if (!btn) return { label, found: false };
          const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT); const nodes = []; for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.textContent.trim()) nodes.push(n);
          const lab = nodes.find((n) => n.textContent.trim() === label || label.startsWith(n.textContent.trim())); const val = nodes.filter((n) => n !== lab && !/^[›>]$/.test(n.textContent.trim()));
          const lr = lab ? textRect(lab) : null; const vr = val.map(textRect).filter(Boolean);
          return { label, found: true, value: val.map((n) => n.textContent.trim()).join(' | ').slice(0, 90), labelLines: lr && lr.lines,
            overlap: vr.some((v) => hits(lr, v)), valueRight: vr.length ? Math.round(Math.max(...vr.map((v) => v.right))) : null, innerWidth, past: vr.some((v) => v.right > innerWidth + 0.5) };
        });
      }, STEPS);
      await p.screenshot({ path: `${OUT}/path-${w}.png` });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/ERR-${w}.png` }).catch(() => {}); }
    for (const r of m.filter((x) => x.found)) rec(`K ${r.label} @${w}`, !err && !r.overlap && !r.past, r);
    if (err || !m.length) rec(`K rows read @${w}`, false, { err });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 4), sends });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
