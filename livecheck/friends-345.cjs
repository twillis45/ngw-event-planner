// #345 guest side: no "bring a friend" on a closed no-+1s list (calendar instead); kept for +1s welcome and an open
// headcount (owner ruling). Also: the guest page's When for a meal plan whose data says so (serve + lead).
// The guest page is fed a made-up public payload (as the PR's own spec does); the reply POST is answered locally.
//   [BASE=...] node livecheck/friends-345.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-345'); fs.mkdirSync(OUT, { recursive: true });
const EV = (policy, mode, extra = {}) => ({ id: 'E2E_TEST_fr-' + policy + '-' + mode, rsvpCode: 'e2e-test-' + policy + '-' + mode, name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving', date: '2027-11-25', startTime: '15:00', startTimeSource: 'host', venue: 'Our place', plusOnePolicy: policy, guestEstimate: 12, guestMode: mode, guests: [{ id: 'g1', name: 'Rosa Lane' }], vendors: [], budget: [], timeline: [], ...extra });
const CASES = [['closed list, no +1s', EV('no_plus_ones', 'list'), false], ['+1s welcome', EV('plus_one_ok', 'list'), true], ['open headcount', EV('no_plus_ones', 'count'), true], ['meal time (serve, 60 min lead)', EV('no_plus_ones', 'list', { startTimeMeans: 'serve', arrivalLeadMin: 60 }), null]];
(async () => { const b = await chromium.launch(); const res = [];
  for (const [label, ev, wantFriend] of CASES) { const r = { label };
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York' });
    await c.addInitScript(() => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (e) {} window.open = () => null; });
    await c.route('**/*', (rt) => { const q = rt.request(); const u = q.url();
      if (/\/api\/public\/invite\/[^/]+$/.test(new URL(u).pathname) && q.method() === 'GET') return rt.fulfill({ status: 200, json: { ok: true, event: ev } });
      if (/\/api\/public\/rsvp\//.test(u) && q.method() === 'POST') return rt.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } });
      if (/\/api\/public\/rsvp\//.test(u) && q.method() === 'GET') return rt.fulfill({ status: 200, json: { ok: true, event: ev } });
      return ['GET', 'HEAD', 'OPTIONS'].includes(q.method()) ? rt.continue() : rt.abort(); });
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U + '?noanalytics=1'); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
      await p.goto(U + '?rsvp=' + ev.rsvpCode, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2500);
      const t = (await p.locator('body').innerText()).replace(/\s+/g, ' '); r.when = (t.match(/WHEN (.{0,60}?) (Add to calendar|WHERE)/) || [])[1] || null;
      if (wantFriend !== null) { await p.getByRole('radio', { name: /Yes, I.m in/i }).first().click().catch(async () => { await p.getByRole('button', { name: /Yes, I.m in/i }).first().click(); });
        await p.getByLabel(/Your name/i).first().fill('Rosa Lane').catch(async () => { await p.getByPlaceholder(/Your name/).first().fill('Rosa Lane'); }); await p.getByRole('button', { name: /Send my reply/i }).click(); await p.waitForTimeout(2000);
        r.youreIn = /You.re in/i.test(await p.locator('body').innerText()); r.friend = await p.getByRole('button', { name: /bring a friend/i }).count(); r.calendar = await p.getByRole('link', { name: /Add to (Google|Apple) Calendar/ }).count(); r.forwardish = await p.getByRole('button', { name: /bring a friend|share|forward/i }).count();
        r.ok = r.youreIn && (wantFriend ? r.friend > 0 : r.friend === 0 && r.calendar > 0 && r.forwardish === 0); }
      else r.ok = /dinner at 3:00 PM/.test(r.when || '') && /2:00 PM/.test(r.when || '');
      await p.screenshot({ path: path.join(OUT, label.replace(/[^a-z0-9]+/gi, '-') + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', label.padEnd(32), JSON.stringify({ when: r.when, youreIn: r.youreIn, friend: r.friend, calendar: r.calendar, fwd: r.forwardish, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
