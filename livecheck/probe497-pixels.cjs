const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', deviceScaleFactor: 1 }); const p = await ctx.newPage();
  await p.route('**/*', (r) => (['GET','HEAD','OPTIONS'].includes(r.request().method()) ? r.continue() : r.abort()));
  const d = new Date(); d.setDate(d.getDate() + 20);
  const EV = { id: 'e2e-test-gray', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: d.toISOString().slice(0,10), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', hostName: 'Dana Test', vendors: [], budget: [], timeline: [], totalBudget: 300, guests: [{ id: 'g1', name: 'Casey Test', email: 'casey.test@example.com', rsvp: 'yes' }] };
  await p.addInitScript((e) => { if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen','1'); localStorage.setItem('ngw-theme','dark'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed','1'); localStorage.setItem('ngw-v2-welcomed','1'); }, EV);
  await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(3000);
  const el = p.locator('.decopt-why').first(); await el.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(500);
  const info = await el.evaluate((e) => { const chain = []; for (let a = e; a && chain.length < 6; a = a.parentElement) { const cs = getComputedStyle(a); chain.push({ cls: String(a.className).slice(0, 40), bg: cs.backgroundColor, bi: cs.backgroundImage.slice(0, 60), op: cs.opacity }); }
    const r = e.getBoundingClientRect(); return { color: getComputedStyle(e).color, text: e.innerText.slice(0, 60), box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], chain }; });
  console.log(JSON.stringify(info, null, 1));
  const bx = info.box; await p.screenshot({ path: process.argv[2], clip: { x: Math.max(0, bx[0] - 30), y: Math.max(0, bx[1] - 70), width: 360, height: bx[3] + 110 } });
  // sample a background pixel just left of the text, inside the option card
  await b.close(); })();
