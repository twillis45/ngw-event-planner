// #396 the phone header date opens Date & time (default shell, 390): one button, 44px+, opens the sheet. Made-up plan, signed out, writes aborted.
//   node livecheck/datedoor-396.cjs <outdir>
const { chromium } = require('playwright');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
(async () => { const b = await chromium.launch();
 for (const [shell, st] of [['default', ''], ['new', '&shell=new']]) for (const t of [null, '14:00']) {
  const ev = { id: 'E2E_TEST_dd', name: 'E2E_TEST_ Door', type: 'Dinner Party', createdAt: day(-3), date: day(30), ...(t ? { startTime: t, startTimeSource: 'host' } : {}), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
  await c.addInitScript((e) => { let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)));
  await p.goto('https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1' + st, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  const d = await p.evaluate(() => [...document.querySelectorAll('[aria-label^="Date & time"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, label: e.getAttribute('aria-label').slice(0, 60), text: e.innerText.replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top) }; }));
  let title = null; if (d.length) { await p.locator('[aria-label^="Date & time"]:visible').first().tap(); await p.waitForTimeout(800); title = await p.evaluate(() => (document.querySelector('#sheet-title') || {}).innerText || null); }
  await p.screenshot({ path: `${process.argv[2]}/door-${shell}-${t ? 'time' : 'notime'}.jpg`, type: 'jpeg', quality: 50 });
  console.log(shell, t || 'no time', JSON.stringify(d), '→', title, errs); await c.close(); }
 await b.close(); })();
