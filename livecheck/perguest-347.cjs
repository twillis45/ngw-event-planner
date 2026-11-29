// #347 per-guest reply link, guest side. The guest page is fed a made-up public payload; the reply POST is answered
// locally and recorded (nothing reaches a server). Cases: her own link (?g=), her own link with a typo'd name, the
// shared link, a malformed token, a well-formed token the server doesn't know (= before migration 036 is applied),
// and "bring a friend" forwarding the shared link. 390 and 1194.
//   [BASE=...] node livecheck/perguest-347.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-347'); fs.mkdirSync(OUT, { recursive: true });
const TOKEN = 'E2eTestRosaToken_0123456789'; const UNKNOWN = 'E2eTestNobodyToken_987654321';
const EV = { id: 'E2E_TEST_pg', rsvpCode: 'e2e-test-perguest-01', name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving', date: '2027-11-25', startTime: '15:00', startTimeSource: 'host', venue: 'Our place', plusOnePolicy: 'plus_one_ok', guestEstimate: 12, guestMode: 'list', guests: [], vendors: [], budget: [], timeline: [] };
// [label, query, typed name (null = keep what's filled), expect]
const CASES = [
  ['own link', '&g=' + TOKEN, null, { hello: 'Hi Rosa', filled: 'Rosa Lane', token: TOKEN, askedG: TOKEN }],
  ['own link, typo typed', '&g=' + TOKEN, 'Rosa Lnae', { hello: 'Hi Rosa', filled: 'Rosa Lane', token: TOKEN, askedG: TOKEN }],
  ['shared link', '', 'Sam Ortiz', { hello: null, filled: '', token: undefined, askedG: null }],
  ['malformed token', '&g=abc', 'Sam Ortiz', { hello: null, filled: '', token: undefined, askedG: null }],
  ['unknown token (pre-036)', '&g=' + UNKNOWN, 'Sam Ortiz', { hello: null, filled: '', token: undefined, askedG: UNKNOWN }],
  ['friend forward', '&g=' + TOKEN + '&reply=Yes', null, { hello: 'Hi Rosa', filled: 'Rosa Lane', token: TOKEN, askedG: TOKEN, friend: true }],
];
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of [390, 1194]) for (const [label, q, typed, want] of CASES) { const r = { W, label }; const asked = []; const sent = [];
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 834 }, hasTouch: true, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d && d.url); }; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__shared.push(t); } }, configurable: true }); } catch (e) {} window.open = () => null; });
    await c.route('**/*', (rt) => { const rq = rt.request(); const u = new URL(rq.url());
      if (/\/api\/public\/invite\/[^/]+$/.test(u.pathname) && rq.method() === 'GET') { const g = u.searchParams.get('g'); asked.push(g); return rt.fulfill({ status: 200, json: { ok: true, event: g === TOKEN ? { ...EV, guest: { name: 'Rosa Lane' } } : EV } }); }
      if (/\/api\/public\/rsvp\//.test(u.pathname) && rq.method() === 'POST') { try { sent.push(rq.postDataJSON()); } catch (e) { sent.push({}); } return rt.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } }); }
      if (/\/api\/public\/rsvp\//.test(u.pathname) && rq.method() === 'GET') return rt.fulfill({ status: 200, json: { ok: true, event: EV } });
      return ['GET', 'HEAD', 'OPTIONS'].includes(rq.method()) ? rt.continue() : rt.abort(); });
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U + '?noanalytics=1'); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
      await p.goto(U + '?rsvp=' + EV.rsvpCode + q, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2500);
      const hello = p.locator('[data-guest-hello]'); r.hello = (await hello.count()) ? (await hello.first().innerText()).trim() : null;
      if (r.hello) { const bx = await hello.first().evaluate((e) => ({ fs: parseFloat(getComputedStyle(e).fontSize), clip: e.scrollWidth > e.clientWidth + 1 })); r.helloFs = bx.fs; r.helloClip = bx.clip; }
      if (!/reply=/.test(q)) await p.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
      const nameBox = p.getByLabel(/Your name/i).first(); r.filled = await nameBox.inputValue();
      if (typed !== null) await nameBox.fill(typed);
      await p.getByRole('button', { name: /Send my reply/i }).click(); await p.waitForTimeout(2000);
      r.youreIn = /You.re in/i.test(await p.locator('body').innerText());
      r.sentName = sent[0] && sent[0].name; r.token = sent[0] && sent[0].guest_token; r.askedG = asked.length ? asked[asked.length - 1] : 'none';
      if (want.friend) { await p.getByRole('button', { name: /bring a friend/i }).first().click(); await p.waitForTimeout(800); r.shared = await p.evaluate(() => window.__shared[0] || null);
        r.friendOk = !!r.shared && r.shared.includes('rsvp=' + EV.rsvpCode) && !/[?&]g=/.test(r.shared) && !r.shared.includes(TOKEN) && !/reply=/.test(r.shared); }
      r.sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      r.ok = r.youreIn && String(r.hello || '').toLowerCase() === String(want.hello || '').toLowerCase() && r.filled === want.filled && r.token === want.token && r.askedG === want.askedG && sent.length === 1 && !r.helloClip && !r.sideways && (!want.friend || r.friendOk);
      await p.screenshot({ path: path.join(OUT, W + '-' + label.replace(/[^a-z0-9]+/gi, '-') + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', String(W).padEnd(5), label.padEnd(26), JSON.stringify({ hello: r.hello, fs: r.helloFs, filled: r.filled, sentName: r.sentName, token: r.token ? 'tok:' + r.token.slice(0, 8) : r.token, askedG: r.askedG && r.askedG !== 'none' ? 'g:' + String(r.askedG).slice(0, 8) : r.askedG, friendOk: r.friendOk, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
