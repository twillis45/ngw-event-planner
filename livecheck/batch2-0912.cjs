// Batch #549/#551 follow-up part 2: plan list status (#545), supplies step ('Get the supplies.', #551). Read-only, signed out. Usage: node livecheck/batch2-0912.cjs <outdir> [390|1194]
// Batch #549/#550/#551 follow-up (v2026.12.09.5): contact links, runway, plan list, addresses. Read-only on hostv2, signed out,
// every non-GET aborted, sms:/tel:/mailto:/window.open caught. Fake data only. Usage: node livecheck/batch-0912.cjs <outdir> [390|1194]
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = process.argv[2] || 'out-batch'; const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const mk = (id, name, extra) => Object.assign({ id, name, type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), date: dateIn(12), guestMode: 'list', guestModeSource: 'host', plusOnePolicy: 'yes', kidsPolicy: 'yes', kidsWelcome: true, collectAddresses: 'no', rsvpDeadline: dateIn(8), rsvpBy: dateIn(8), rsvpDate: dateIn(8), guestEstimate: 12, guestCountSource: 'host', totalBudget: 3000,
  venue: 'VFW Post 3150 — Alexandria, VA', venueKind: 'venue', venueCity: 'Alexandria', venueState: 'VA', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true,
  guests: [{ id: 'g1', name: 'E2E_TEST_ Sam Example', email: 'sam@example.com', phone: '555-010-0101', rsvp: 'Yes' }],
  budget: [], timeline: [{ id: 't1', task: 'Iron the tablecloth', leadDays: -5 }, { id: 't2', task: 'Buy the candles', leadDays: -12 }, { id: 't3', task: 'Polish the silver', leadDays: -30 }],
  vendors: [{ id: 'v1', name: 'E2E_TEST_ Fired Up', category: 'Catering', status: 'Deposit Paid', cost: 900, depositAmt: 200, contact: 'chef@example.com', email: 'chef@example.com', phone: '555-010-0102', website: 'https://example.com', contractSigned: true, depositPaid: true, balancePaid: false }] }, extra || {});
const EVS = [mk('e2e-test-batch-a', 'E2E_TEST_ Batch supper'), mk('e2e-test-batch-b', 'E2E_TEST_ Second plan', { date: dateIn(40) }), mk('e2e-test-batch-c', 'E2E_TEST_ Third plan', { date: dateIn(-3) })];
const out = { errs: [], sends: 0, caught: [], runs: {} };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  const W = process.argv[3] ? [Number(process.argv[3])] : [390, 1194];
  for (const w of W) for (const neu of [false, true]) { const h = w < 600 ? 844 : 834; const r = {}; out.runs[(neu ? 'neu' : 'plain') + '@' + w] = r;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => out.errs.push(`${w} ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (rt) => { const q = rt.request(); if (/posthog/.test(q.url())) return rt.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) out.sends++; return rt.abort(); } return rt.continue(); });
    const evs = EVS.map((e, i) => i === 0 ? Object.assign({}, e, { timeline: [{ id: 'sup', task: 'Buy plates, cups and napkins', leadDays: -8 }, { id: 't1', task: 'Iron the tablecloth', leadDays: -5 }] }) : e);
    await p.addInitScript((evs) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs)); localStorage.setItem('ngw-hostv2-last-event', evs[0].id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, evs);
    await p.goto(BASE + '?noanalytics=1&elegant=1' + (neu ? '&neu=1' : ''), { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(3000);
    const tag = (neu ? 'neu' : 'plain') + '-' + w;
    // PLAN LIST: the name button at the top opens the list of plans
    try {
      await p.locator('button, [role="button"]').filter({ hasText: /Batch supper/ }).first().click({ timeout: 5000 }); await p.waitForTimeout(1000);
      r.planList = await p.evaluate(() => { const t = document.body.innerText; const rows = [...document.querySelectorAll('[role="dialog"] *, [data-plan-list] *, .sheet *')].filter((e) => e.children.length === 0 && /Second plan|Third plan|Batch supper/.test(e.textContent)).map((e) => (e.closest('button, li, [role="option"], .row') || e).innerText.replace(/\s+/g, ' ').trim().slice(0, 140)); return [...new Set(rows)]; });
      await p.screenshot({ path: `${OUT}/planlist-${tag}.png` });
    } catch (e) { r.planListErr = String(e.message).slice(0, 100); }
    // SUPPLIES hero text (Next step) after reload
    await p.goto(BASE + '?noanalytics=1&elegant=1' + (neu ? '&neu=1' : ''), { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
    r.hero = await p.evaluate(() => { const h = document.querySelector('h1, h2'); return { heads: [...document.querySelectorAll('h1, h2')].slice(0, 3).map((x) => x.innerText.replace(/\s+/g, ' ').trim()), getSupplies: /Get the supplies/.test(document.body.innerText) }; });
    await p.screenshot({ path: `${OUT}/hero-${tag}.png` });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results2.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1).slice(0, 6000)); console.log('sends', out.sends, 'errs', out.errs.length);
})();
