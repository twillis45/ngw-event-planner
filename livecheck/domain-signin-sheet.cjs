// Opens the sign-in sheet signed out and checks Turnstile's widget loads. Never types an email, never presses send. Non-GET aborted.
const { chromium } = require('playwright'); const OUT = process.argv[2] || 'domain';
(async () => { const b = await chromium.launch();
  for (const app of ['hostv2', 'hostv4']) for (const [W, H] of [[390, 844], [1194, 834]]) {
    const c = await b.newContext({ viewport: { width: W, height: H } }); const ts = [], posts = [], cons = [];
    await c.route('**/*', (rt) => { const q = rt.request(); if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { posts.push(q.method() + ' ' + q.url().slice(0, 80)); return rt.abort(); } rt.continue(); });
    await c.addInitScript(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
    const p = await c.newPage(); p.on('response', (r) => { if (/challenges\.cloudflare\.com/.test(r.url())) ts.push(r.status()); }); p.on('console', (m) => { if (m.type() === 'error') cons.push(m.text().slice(0, 140)); });
    const r = { app, W };
    try { const U = `https://events.noguessworksystems.com/${app}/?noanalytics=1`; await p.goto(U); await p.evaluate(() => { const e = { id: 'E2E_TEST_domain', name: 'E2E_TEST_ Dinner (domain check)', type: 'Dinner Party', date: '2027-01-16', startTime: '18:00', venue: 'Our place', venueKind: 'home', guestMode: 'list', guests: [] }; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }); await p.goto(U + '&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2000);
      const btn = p.getByRole('button', { name: /^Sign in/ }).first(); r.btn = await btn.count() ? (await btn.innerText()).trim().slice(0, 40) : null;
      if (r.btn) { await btn.click(); await p.waitForTimeout(7000);
        r.sheet = await p.evaluate(() => { const t = document.body.innerText; return { emailField: !!document.querySelector('input[type=email]'), sendBtn: /Email me a sign-in link/.test(t), tsFrame: !!document.querySelector('iframe[src*="challenges.cloudflare.com"]') || !!document.querySelector('.cf-turnstile, [data-turnstile], [name="cf-turnstile-response"]') }; });
        await p.screenshot({ path: `${OUT}/signin-${app}-${W}.jpg`, type: 'jpeg', quality: 50 }); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.turnstileResponses = [...new Set(ts)]; r.posts = posts.filter((x) => !/cdn-cgi\/rum/.test(x)); r.rumAborted = posts.some((x) => /cdn-cgi\/rum/.test(x)); r.consoleErrs = [...new Set(cons)].filter((x) => !/ERR_FAILED|vibrate/.test(x)).slice(0, 4);
    console.log(JSON.stringify(r)); await c.close(); }
  await b.close(); })();
