const { chromium } = require('playwright');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const INV = { id: 'E2E_TEST_foot452', rsvpCode: 'e2etestfoot452code', name: 'E2E_TEST_ Football Watch Party', type: 'Watch Party', date: day(46), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA', hostName: 'Sam', guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [] };
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  await c.route('**/*', (rt) => ['GET','HEAD','OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
  await c.addInitScript((e) => { window.open = () => null; if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); }, INV);
  const p = await c.newPage(); const s = await c.newCDPSession(p);
  let emu = 'none'; for (const side of ['left','right']) { try { await s.send('Emulation.setSafeAreaInsetsOverride', { insets: side === 'left' ? { top: 0, left: 47, bottom: 21, right: 0 } : { top: 0, left: 0, bottom: 21, right: 47 } }); emu = 'ok'; } catch (e) { emu = String(e.message).slice(0, 80); }
    await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&rsvp=' + INV.rsvpCode, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:env(safe-area-inset-left);right:env(safe-area-inset-right);top:0;height:1px'; document.body.appendChild(probe); const pb = probe.getBoundingClientRect(); probe.remove();
      const f = [...document.querySelectorAll('.inv2-foot')].find((e) => e.getBoundingClientRect().width > 0); const txt = [...f.querySelectorAll('a,p,span')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.getBoundingClientRect()); 
      return { envL: Math.round(pb.left), envR: Math.round(innerWidth - pb.right), footL: Math.round(f.getBoundingClientRect().left), footR: Math.round(f.getBoundingClientRect().right), textMinL: Math.round(Math.min(...txt.map(t=>t.left))), textMaxR: Math.round(Math.max(...txt.map(t=>t.right))), safeR: getComputedStyle(document.documentElement).getPropertyValue('--safe-r').trim(), safeL: getComputedStyle(document.documentElement).getPropertyValue('--safe-l').trim(), W: innerWidth }; });
    await p.screenshot({ path: process.argv[2] + '/notch-' + side + '.jpg', type: 'jpeg', quality: 55 });
    console.log(side, emu, JSON.stringify(r)); }
  await b.close(); })();
