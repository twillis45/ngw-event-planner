// Batch #549 part 3: address wrapping on the host's invite screen and runway by width. Read-only, signed out. Usage: node livecheck/batch3-0912.cjs <outdir>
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

const CASE = process.env.CASE || 'A';
const CASES = { A: { venue: 'VFW Post 3150 — Alexandria, VA', venueCity: '', venueState: '', venueAddress: '' }, B: { venue: '42 Elm Ct, Springfield, VA 22150', venueCity: '', venueState: '', venueAddress: '' }, C: { venue: 'VFW Post 3150', venueCity: 'Alexandria', venueState: 'VA', venueAddress: '123 Example Boulevard, Alexandria, VA 22314' }, D: { venue: 'Mill Creek Barn Event Space and Gardens', venueCity: '', venueState: '', venueAddress: '' } };
Object.assign(EVS[0], CASES[CASE]);
const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); const tops = [...new Set([...r.getClientRects()].map((q) => Math.round(q.top)))]; return tops.length; };
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const w of [390, 1194]) { const h = w < 600 ? 844 : 834; const r = {}; out.runs['@' + w] = r;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => out.errs.push(`${w} ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (rt) => { const q = rt.request(); if (/posthog/.test(q.url())) return rt.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) out.sends++; return rt.abort(); } return rt.continue(); });
    await p.addInitScript((evs) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs)); localStorage.setItem('ngw-hostv2-last-event', evs[0].id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVS);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(3000);
    r.runwayOnHome = await p.evaluate(() => !!document.querySelector('[data-plan-runway]'));
    try {
      if (w < 600) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 5000 }); await p.waitForTimeout(300); await p.locator('[data-yp-section="guests"]').first().click({ timeout: 5000 }); }
      else await p.locator('[data-side-section="guests"]').first().click({ timeout: 5000 });
      await p.waitForTimeout(1200);
      await p.getByText('Your invite', { exact: true }).first().click({ timeout: 5000 }); await p.waitForTimeout(1800);
      await p.getByText('See the full invite').first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(2000);
      await p.screenshot({ path: `${OUT}/invite-${CASE}-${w}.png` });
      const wh = p.getByText('Where', { exact: true }).last(); await wh.scrollIntoViewIfNeeded().catch(() => {}); await p.mouse.wheel(0, 120); await p.waitForTimeout(600);
      r.whereBlock = await p.evaluate(() => { const els = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /^where$/i.test((e.textContent || '').trim())); const e = els[els.length - 1]; if (!e) return null; const box = e.parentElement; return { text: box.innerText.replace(/\n/g, ' ⏎ ').slice(0, 200), html: box.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').slice(0, 500) }; });
      await p.screenshot({ path: `${OUT}/invite-where-${CASE}-${w}.png` });
      r.invite = await p.evaluate((fn) => { const L = eval('(' + fn + ')'); const hits = [...document.querySelectorAll('*')].filter((e) => e.children.length <= 3 && /VFW Post 3150|Alexandria|42 Elm/.test(e.innerText || '') && (e.innerText || '').length < 120 && e.offsetParent);
        return hits.slice(0, 8).map((e) => ({ tag: e.tagName, text: e.innerText.replace(/\n/g, ' ⏎ ').slice(0, 100), lines: L(e), w: Math.round(e.getBoundingClientRect().width) })); }, lines.toString());
      r.hasWhere = await p.evaluate(() => /Where/i.test(document.body.innerText));
      r.hScroll = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    } catch (e) { r.err = String(e.message).slice(0, 120); }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results3.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1).slice(0, 5000)); console.log('sends', out.sends, 'errs', out.errs.length);
})();
