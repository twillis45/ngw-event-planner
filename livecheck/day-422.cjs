// #422 smoke (flag-only, quiet): The Day with and without ?parts=new on the bundled "Dinner T-1, vendors" sample and a made-up plan
// whose own timeline rows carry times. Signed out, non-GET aborted. Records the spine labels, path steps and page markers.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'day422'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1';
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const OWN = { id: 'E2E_TEST_day422', name: 'E2E_TEST_ Supper tomorrow', type: 'Dinner Party', createdAt: day(-20), date: day(1), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Home', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [{ id: 'o1', task: 'Set the table', time: '16:30' }, { id: 'o2', task: 'Light the candles', time: '17:45' }, { id: 'o3', task: 'Serve dinner', time: '18:45' }, { id: 'o4', task: 'Coffee and cake', time: '20:00' }] };
(async () => { const b = await chromium.launch(); let n = 0;
  for (const [lbl, ev] of [['sample', 'test-day-before-vendors'], ['own', OWN]]) for (const [W, H] of [[390, 844], [1194, 834]]) for (const qs of ['', '&parts=new']) {
    const c = await b.newContext({ viewport: { width: W, height: H } }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); if (typeof e === 'string') localStorage.setItem('ngw-hostv2-last-event', e); else { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); const r = { lbl, W, qs };
    try { await p.goto(ROOT + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500);
      const bar = p.locator('[data-tt-bar]').getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }); const rs = p.locator('.srail [data-rail-stage]').filter({ hasText: 'The Day', visible: true });
      if (await bar.count()) await bar.first().click(); else if (await rs.count()) await rs.first().click(); else await p.getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }).first().click();
      await p.waitForTimeout(1800); const t = (await p.locator('body').innerText()).replace(/\s+/g, ' ');
      r.spine = (t.match(/(Setup|Doors|The event|Wrap|Before)[^.]{0,0}/g) || []).slice(0, 8); r.beforeGuests = /Before guests arrive/.test(t); r.moreToday = /More for today/.test(t);
      r.dayPage = await p.locator('[data-parts-kit="day"], [data-day-path], [data-path]').count(); r.spineEl = await p.evaluate(() => { const s = document.querySelector('[data-day-spine], .day-spine, .spine'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 120) : null; });
      r.head = t.slice(0, 120); await p.screenshot({ path: path.join(OUT, `${lbl}-${W}${qs ? '-parts' : ''}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.errs = errs; n++; console.log(JSON.stringify(r)); await c.close(); }
  await b.close(); })();
