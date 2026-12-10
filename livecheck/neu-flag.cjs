// ?neu=1 (#540) read-only check on hostv2, signed out, every non-GET aborted. Fake plan with a vendor balance due.
// Compares flag OFF vs ON at 390x844 and 1194x834: the hero's button, the plan lights, a partial hold that is let go (must not write).
// Usage: node livecheck/neu-flag.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = process.argv[2] || 'out-neu'; const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const EV = { id: 'e2e-test-neu', name: 'E2E_TEST_ Neu supper', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), date: dateIn(9), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], totalBudget: 3000, venue: 'E2E_TEST_ Hall', venueName: 'E2E_TEST_ Hall', location: '12 Example St, Springfield', venueAddress: '12 Example St, Springfield', venueStatus: 'booked',
  timeline: [{ id: 't1', task: 'Iron the tablecloth', leadDays: -5 }],
  vendors: [{ id: 'v1', name: 'E2E_TEST_ Fired Up', category: 'Catering', status: 'Deposit Paid', cost: 900, depositAmt: 200, contact: 'chef@example.com', contractSigned: true, depositPaid: true, balancePaid: false, payDueDate: dateIn(-1) }] };
const out = { errs: [], sends: 0, runs: {} };
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) for (const flag of ['off', 'on']) {
    const [w, h] = vp; const k = `${flag}@${w}`; const r = {}; out.runs[k] = r;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => out.errs.push(k + ' ' + String(e.message).slice(0, 160)));
    await p.route('**/*', (rt) => { const q = rt.request(); if (/posthog/.test(q.url())) return rt.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) out.sends++; return rt.abort(); } return rt.continue(); });
    await p.addInitScript((e) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await p.goto(BASE + '?noanalytics=1&elegant=1' + (flag === 'on' ? '&neu=1' : ''), { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(3000);
    r.calm = await p.evaluate(() => { const c = document.querySelector('[data-neu-calm]'); return c ? { text: c.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) } : null; });
    if (r.calm) { await p.screenshot({ path: `${OUT}/calm-${flag}-${w}.png` }); await p.getByRole('button', { name: /Open the plan/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(1500); }
    r.hero = await p.evaluate(() => ({ hold: !!document.querySelector('[data-neu-hold]'), lights: !!document.querySelector('[data-neu-lights]'),
      neuNodes: document.querySelectorAll('[class*="neu-"]').length, buttons: [...document.querySelectorAll('button.cta')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).slice(0, 4),
      markPaid: [...document.querySelectorAll('button')].filter((x) => /mark as paid/i.test(x.innerText)).length,
      lightsText: (document.querySelector('[data-neu-lights]') || {}).innerText || null,
      lightCount: document.querySelectorAll('.neu-light').length, lightClasses: [...document.querySelectorAll('.neu-light')].map((x) => x.className),
      hScroll: document.documentElement.scrollWidth > innerWidth }));
    await p.screenshot({ path: `${OUT}/${flag}-${w}.png` });
    if (flag === 'on' && r.hero.hold) {
      const hb = p.locator('[data-neu-hold]').first(); const bb = await hb.boundingBox();
      await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(600);
      r.mid = await hb.evaluate((e) => ({ fill: e.style.getPropertyValue('--neu-hold'), cls: e.className, label: e.innerText.replace(/\s+/g, ' ').trim() }));
      await p.screenshot({ path: `${OUT}/on-hold-mid-${w}.png` });
      await p.mouse.up(); await p.waitForTimeout(500);
      r.after = await hb.evaluate((e) => ({ fill: e.style.getPropertyValue('--neu-hold'), cls: e.className, label: e.innerText.replace(/\s+/g, ' ').trim() }));
      r.stillThere = (await p.locator('[data-neu-hold]').count()) > 0;
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1)); console.log('sends', out.sends, 'errs', out.errs.length);
})();
