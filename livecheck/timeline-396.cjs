// #396 one time line: a made-up Thanksgiving at 3:00 PM as the meal (startTimeMeans serve, as creation stamps it).
// Opens Guests & invite > Your invite and its "edit the words" sheet and lists every line that names a clock time; all
// should agree on 2:00 PM arrival, dinner at 3:00 PM (no bare "15:00", no 3:00 PM arrival). Signed out, writes aborted.
//   node livecheck/timeline-396.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-timeline'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_tl', name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving Hosting', createdAt: day(-5), date: day(18), startTime: '15:00', startTimeSource: 'host', startTimeMeans: 'serve', arrivalLeadMin: 60,
  venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'list', guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', venueConfirmed: true,
  guests: [{ id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g2', name: 'Sam Ortiz', email: 'sam@example.com' }], vendors: [], budget: [], timeline: [] };
const times = () => [...new Set(document.body.innerText.split('\n').map((l) => l.trim()).filter((l) => /\b\d{1,2}:\d{2}\b/.test(l) && l.length < 220))];
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of [390, 1440]) { const r = { W };
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 }, isMobile: W === 390, hasTouch: W < 1000, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {} window.open = () => null;
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(6000); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
    try { await p.goto('https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1&guests=kit', { waitUntil: 'networkidle' }); await p.waitForTimeout(1800);
      r.home = await p.evaluate(times);
      if (await p.locator('.srail-row:visible').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click();
      else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('.sheet').last().locator('[data-door]').filter({ hasText: /Guests/ }).first().click(); }
      await p.waitForTimeout(1200); r.answered = [];
      for (let i = 0; i < 8; i++) { const q = await p.evaluate(() => { const h = [...document.querySelectorAll('.gk h1, .gk h2, [data-section-headline] h1, [data-section-headline] h2')].find((e) => e.getBoundingClientRect().height > 0 && /\?$/.test(e.innerText.trim())); return h ? h.innerText.trim() : null; });
        if (!q) break; const opt = p.locator('.gk button:visible, .gk [role=radio]:visible').filter({ hasText: /Our suggestion|Not this time|Adults only|No|Yes|Send|Email|Skip/ }).first();
        if (!(await opt.count())) break; r.answered.push(q + ' → ' + (await opt.innerText()).replace(/\s+/g, ' ').slice(0, 30)); await opt.click(); await p.waitForTimeout(900); }
      r.after = await p.evaluate(times); await p.locator('.gk [data-step="invite"]').first().click().catch(() => {}); await p.waitForTimeout(1000);
      r.invite = await p.evaluate(times); await p.screenshot({ path: path.join(OUT, `invite-${W}.jpg`), type: 'jpeg', quality: 50 });
      const ed = p.getByRole('button', { name: /edit the words|Edit the words|Change the words|Edit/ }); if (await ed.count()) { await ed.first().click(); await p.waitForTimeout(900);
        r.words = await p.evaluate(() => [...document.querySelectorAll('textarea')].map((t) => t.value).join('\n').split('\n').filter((l) => /\d{1,2}:\d{2}/.test(l))); await p.screenshot({ path: path.join(OUT, `words-${W}.jpg`), type: 'jpeg', quality: 50 }); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 120); }
    const all = [...(r.invite || []), ...(r.words || [])].join(' | '); r.errs = errs;
    r.ok = /2:00 PM/.test(all) && /dinner at 3:00 PM|3:00 PM/.test(all) && !/15:00/.test(all) && !/arrive[^|]{0,20}3:00 PM|3:00 PM arrival/i.test(all) && errs.length === 0;
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r).slice(0, 1500)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
