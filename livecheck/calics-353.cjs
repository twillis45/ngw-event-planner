// #353: "Add to my calendar" .ics carries 9:00 AM step alerts (TRIGGER:PT9H on all-day steps); three or more steps on
// one day ring once with the count; the Calendar says where alerts ring. Signed out, writes aborted; the download is
// read in the browser (nothing leaves). hostv2 at 390 and 1194.   [BASE=...] node livecheck/calics-353.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-calics'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
// Party in 30 days. Steps: one alone at -20, three together at -10, one alone at -5, one done (-15, should not alert).
const EV = { id: 'E2E_TEST_calics', name: 'E2E_TEST_ Pie night', type: 'Dinner Party', createdAt: day(-3), date: day(30), startTime: '18:00',
  guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [{ id: 's1', task: 'Book the room', leadDays: -20 }, { id: 's2', task: 'Order the pies', leadDays: -10 }, { id: 's3', task: 'Buy candles', leadDays: -10 },
    { id: 's4', task: 'Rent chairs', leadDays: -10 }, { id: 's5', task: 'Confirm the count', leadDays: -5 }, { id: 's6', task: 'Pick a date', leadDays: -15, done: true }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of (process.env.WIDTHS || '390,1194').split(',').map(Number)) { const r = { W };
    const c = await b.newContext({ viewport: { width: W, height: ({ 390: 844, 1194: 834, 1440: 900, 1920: 1080 })[W] || 900 }, hasTouch: true, isMobile: W === 390, acceptDownloads: true, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); window.open = () => null; }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    try { await p.goto(B, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      if (await p.locator('.srail-row:visible').count()) await p.locator('.srail-row:visible', { hasText: 'Calendar' }).first().click();
      else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.locator('.sheet').last().locator('[data-door]', { hasText: 'Calendar' }).first().click(); }
      await p.waitForTimeout(1200);
      const ics = p.locator('[data-cal-ics]'); await ics.scrollIntoViewIfNeeded();
      r.note = (await p.locator('[data-calendar]').innerText()).match(/Each step rings[^\n]*/)?.[0] || null;
      const [dl] = await Promise.all([p.waitForEvent('download'), ics.click()]); const f = path.join(OUT, W + '-' + dl.suggestedFilename()); await dl.saveAs(f);
      const txt = fs.readFileSync(f, 'utf8').replace(/\r\n[ \t]/g, ''); const evs = txt.split('BEGIN:VEVENT').slice(1).map((v) => v.split('END:VEVENT')[0]);
      const ev = (v, k) => (v.match(new RegExp('^' + k + '[^:]*:(.*)$', 'm')) || [])[1] || null;
      r.events = evs.map((v) => ({ sum: ev(v, 'SUMMARY'), start: ev(v, 'DTSTART'), alarms: (v.match(/BEGIN:VALARM/g) || []).length, trig: ev(v, 'TRIGGER'), desc: (v.split('BEGIN:VALARM')[1] || '').match(/DESCRIPTION:(.*)/)?.[1] || null }));
      const steps = r.events.filter((e) => /^\d{8}$/.test(e.start || '')); const withAl = steps.filter((e) => e.alarms);
      const days = {}; for (const e of withAl) days[e.start] = (days[e.start] || 0) + 1;
      r.stepDays = Object.keys(days).length; r.stepsWithAlarm = withAl.length; r.trig9 = withAl.every((e) => e.trig === 'PT9H'); r.maxPerDay = Math.max(0, ...Object.values(days));
      r.doneAlarmed = r.events.some((e) => /Pick a date/.test(e.sum || '') && e.alarms); r.errs = errs;
      // 4 open dated days... expect one alert per day (s2-s4 share one, with a count), none for the done step, all at 9 AM.
      // Rule: a day with 1-2 open steps alerts each step; 3+ on one day ring once, with the count.
      const byDay = {}; for (const e of steps) (byDay[e.start] = byDay[e.start] || []).push(e);
      r.dayRule = Object.entries(byDay).map(([d, v]) => { const al = v.filter((e) => e.alarms); return { d, n: v.length, al: al.length, ok: v.length >= 3 ? al.length === 1 && new RegExp('^' + v.length + ' things due').test(al[0].desc || '') : al.length === v.length }; });
      r.ok = !!r.note && r.trig9 && r.dayRule.length > 0 && r.dayRule.every((x) => x.ok) && !r.doneAlarmed && errs.length === 0;
      await p.screenshot({ path: path.join(OUT, W + '-calendar.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 160); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', W, JSON.stringify({ note: r.note, stepDays: r.stepDays, withAlarm: r.stepsWithAlarm, trig9: r.trig9, maxPerDay: r.maxPerDay, dayRule: (r.dayRule || []).map((x) => x.d.slice(4) + ':' + x.n + '/' + x.al + (x.ok ? '' : '!')).join(' '), doneAlarmed: r.doneAlarmed, errs: r.errs, err: r.error }));
    for (const e of r.events || []) console.log('     ', JSON.stringify(e).slice(0, 200)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
