// Supabase sign-in redirect check (12/2). NOTHING IS SENT: every non-GET is aborted; the /auth/v1/otp POST is read (URL + body
// redirect fields only) and aborted. Made-up @example.com address. Turnstile is never touched. 390.
const { chromium } = require('playwright');
const STARTS = { https: 'https://events.noguessworksystems.com/hostv2/', old: 'https://twillis45.github.io/ngw-event-planner/hostv2/' };
(async () => { const b = await chromium.launch();
  for (const [k, u] of Object.entries(STARTS)) { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const seen = [];
    await c.route('**/*', (rt) => { const q = rt.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return rt.continue();
      const url = new URL(q.url()); if (/\/auth\/v1\/otp/.test(url.pathname)) { let body = {}; try { body = JSON.parse(q.postData() || '{}'); } catch (e) {}
        seen.push({ host: url.host, path: url.pathname, redirect_to_query: url.searchParams.get('redirect_to'), body_redirect: body.redirect_to || body.emailRedirectTo || (body.options && body.options.emailRedirectTo) || null, create_user: body.create_user, email_is_example: /@example\.com$/.test(body.email || ''), captcha: !!(body.gotrue_meta_security && body.gotrue_meta_security.captcha_token) }); }
      else seen.push({ aborted: q.method() + ' ' + url.host + url.pathname.slice(0, 40) });
      return rt.abort(); });
    await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      if (!localStorage.getItem('ngw-hostv2-custom-events')) { const ev = { id: 'E2E_TEST_otp', name: 'E2E_TEST_ Supper', type: 'Dinner Party', createdAt: '2026-11-25', date: '2027-01-20', guestMode: 'count', guestEstimate: 8, guests: [], vendors: [], budget: [], timeline: [] }; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id); } });
    const p = await c.newPage(); const r = { via: k };
    try { await p.goto(u + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(2000); r.final = p.url();
      await p.getByRole('button', { name: 'Sign in to save' }).first().click(); await p.waitForTimeout(800);
      await p.getByLabel('Email for sign-in link').fill('e2e.redirect.check@example.com');
      const btn = p.getByRole('button', { name: 'Email me a sign-in link' }); r.btnEnabled = await btn.isEnabled();
      r.turnstile = await p.locator('iframe[src*="challenges.cloudflare.com"], .cf-turnstile').count();
      if (r.btnEnabled) { await btn.click(); await p.waitForTimeout(4000); }
      r.after = (await p.locator('.sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.seen = seen; console.log(JSON.stringify(r)); await c.close(); }
  await b.close(); })();
