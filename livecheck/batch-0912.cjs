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
  for (const w of W) { const h = w < 600 ? 844 : 834; const r = {}; out.runs['@' + w] = r;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => out.errs.push(`${w} ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (rt) => { const q = rt.request(); if (/posthog/.test(q.url())) return rt.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) out.sends++; return rt.abort(); }
      if (/^(sms|tel|mailto):/.test(q.url())) { out.caught.push(q.url().slice(0, 40)); return rt.abort(); } return rt.continue(); });
    await p.addInitScript((evs) => { window.open = (u) => { (window.__opened = window.__opened || []).push(String(u)); return null; };
      document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (a && /^(sms|tel|mailto):/.test(a.getAttribute('href'))) { (window.__caught = window.__caught || []).push(a.getAttribute('href').slice(0, 20)); e.preventDefault(); } }, true);
      try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(evs)); localStorage.setItem('ngw-hostv2-last-event', evs[0].id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVS);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(3000);
    await p.screenshot({ path: `${OUT}/home-${w}.png` });
    // RUNWAY
    r.runway = await p.evaluate(() => { const e = document.querySelector('[data-plan-runway]'); if (!e) return null; const q = e.getBoundingClientRect();
      return { line: (e.querySelector('[data-plan-runway-line]') || {}).innerText, aria: e.getAttribute('aria-label'), w: Math.round(q.width), h: Math.round(q.height), vis: !!e.offsetParent, hScroll: document.documentElement.scrollWidth > innerWidth }; });
    // section crawl
    const keys = w < 600 ? await (async () => { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500);
      return p.evaluate(() => [...document.querySelectorAll('[data-yp-section]')].map((x) => x.dataset.ypSection)); })()
      : await p.evaluate(() => [...document.querySelectorAll('[data-side-section]')].map((x) => x.dataset.sideSection));
    r.keys = keys; r.sections = {};
    for (const k of keys) {
      if (!/^(venue|guests|vendors|space)$/.test(k)) continue;
      try {
        await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1500);
        if (w < 600) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300); await p.locator(`[data-yp-section="${k}"]`).first().click({ timeout: 5000 }); }
        else await p.locator(`[data-side-section="${k}"]`).first().click({ timeout: 5000 });
        await p.waitForTimeout(1200);
        r.sections[k] = await p.evaluate(() => [...document.querySelectorAll('[data-contact]')]
          .filter((a) => a.offsetParent).map((a) => { const q = a.getBoundingClientRect(); return { kind: a.dataset.contact, href: (a.getAttribute('href') || '').replace(/(\d{3})\d+/g, '$1…').slice(0, 30), text: a.innerText.replace(/\s+/g, ' ').trim(), aria: a.getAttribute('aria-label'), w: Math.round(q.width), h: Math.round(q.height) }; }));
        await p.screenshot({ path: `${OUT}/sec-${k}-${w}.png` });
        const FOLLOW = { guests: 'Sam Example', vendors: 'Deposit paid', venue: 'Venue contact' };
        if (FOLLOW[k]) { if (k === 'guests') { await p.getByText('Coming', { exact: true }).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1000); await p.screenshot({ path: `${OUT}/guests-list-${w}.png` }); } await p.getByText(FOLLOW[k]).first().click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1200);
          r.sections[k + '+open'] = await p.evaluate(() => [...document.querySelectorAll('[data-contact]')].filter((a) => a.offsetParent).map((a) => { const q = a.getBoundingClientRect(); return { kind: a.dataset.contact, tag: a.tagName, href: (a.getAttribute('href') || '').replace(/(\d{3})\d+/g, '$1…').slice(0, 40), text: a.innerText.replace(/\s+/g, ' ').trim(), aria: a.getAttribute('aria-label'), w: Math.round(q.width), h: Math.round(q.height) }; }));
          await p.screenshot({ path: `${OUT}/sec-${k}-open-${w}.png` }); }
      } catch (e) { r.sections[k] = 'ERR ' + String(e.message).slice(0, 80); }
    }

    // ADD GUEST: one box for email + phone (local only; every network write aborted)
    try {
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1500);
      if (w < 600) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 5000 }); await p.waitForTimeout(300); await p.locator('[data-yp-section="guests"]').first().click({ timeout: 5000 }); }
      else await p.locator('[data-side-section="guests"]').first().click({ timeout: 5000 });
      await p.waitForTimeout(1200);
      await p.getByRole('button', { name: 'Add names' }).first().click({ timeout: 5000 });
      await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/addguest-open-${w}.png` });
      r.addForm = await p.evaluate(() => [...document.querySelectorAll('input, select, textarea')].filter((x) => x.offsetParent).map((x) => ({ ph: x.placeholder || null, aria: x.getAttribute('aria-label'), type: x.type, name: x.name || null })));
      await p.locator('#addname').fill('E2E_TEST_ Pat Example', { timeout: 4000 });
      await p.locator('#addcontact').fill('pat@example.com 555-010-0177', { timeout: 4000 });
      await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/addguest-typed-${w}.png` });
      await p.locator('#addcontact').press('Enter');
      await p.waitForTimeout(1200);
      r.saved = await p.evaluate(() => { try { const evs = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]'); const g = (evs[0] && evs[0].guests || []).find((x) => /Pat Example/.test(x.name || '')); return g ? { email: g.email || null, phone: g.phone ? String(g.phone).replace(/\d(?=\d{3})/g, 'x') : null } : null; } catch (e) { return 'ERR'; } });
      await p.screenshot({ path: `${OUT}/addguest-after-${w}.png` });
    } catch (e) { r.addErr = String(e.message).slice(0, 160); }
    r.opened = await p.evaluate(() => ({ opened: window.__opened || [], caught: window.__caught || [] }));
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1).slice(0, 9000)); console.log('sends', out.sends, 'errs', out.errs.length, 'caught', out.caught.length);
})();
