// Stage 9 W7: stage 4 instruments on the live build. axe-core (WCAG 2.0/2.1 A+AA) plus measure-dont-look
// (text contrast from computed colors, page overflow, tap targets under 44px) in light AND dark, at 390 and 1440.
// Screens: board, each plan part, guest list, invite, settings, public RSVP page, legal/security pages.
// Signed out, made-up E2E_TEST_ plan (example.com, 555), non-GET aborted, share/clipboard/open stubbed.
//   [ONLY=board,food,...] [THEMES=light,dark] [WIDTHS=390,1440] node livecheck/w7-axe.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'https://events.noguessworksystems.com/'; const HV2 = BASE + 'hostv2/'; const ROOT = HV2 + '?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'w7'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_w7', rsvpCode: 'e2etestw7code', name: 'E2E_TEST_ Birthday dinner', type: 'Dinner Party', createdAt: day(-6), date: day(30), startTime: '18:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA', hostName: 'Sam', guestMode: 'list', guestCountSource: 'host', totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }, { id: 'g4', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g5', name: 'Kai Moreno', rsvp: 'Maybe', email: 'kai@example.com' }],
  vendors: [], budget: [], timeline: [] };
const PARTS = [['food', /Food, drinks & supplies|Food & drinks|spread/i], ['venue', /^Venue|Where/i], ['money', /Your money|Money|Budget/i], ['checklist', /Your checklist|Checklist/i],
  ['date', /^Date & time/i], ['space', /Space, seats & helpers/i], ['seating', /Who sits where/i], ['vendors', /People you.re hiring|Vendors/i], ['calls', /Calls to make/i], ['guests', /Guest list|^Guests|Guests & invite/i]];
const SCREENS = [{ key: 'board', url: ROOT }, ...PARTS.map(([key, re]) => ({ key, url: ROOT, part: re })), { key: 'invite', url: ROOT + '&open=invite' }, { key: 'settings', url: ROOT + '&open=settings' },
  { key: 'rsvp', url: HV2 + '?noanalytics=1&rsvp=' + EV.rsvpCode }, ...['privacy', 'terms', 'refunds', 'security'].map((k) => ({ key: 'legal-' + k, url: HV2 + 'legal/' + k + '.html', bare: true }))]
  .filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s.key));
async function openPart(p, re) {
  const tries = [
    async () => { const r = p.locator('[data-plan-row]:visible, [data-shell-row]:visible, [data-shell-place]:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'row'; } },
    async () => { const r = p.locator('.srail-row:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'rail'; } },
    async () => { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500);
      const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } } },
    async () => { if (await p.locator('.sheet:visible').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); } const b = p.locator('button[aria-label]:visible'); const n = await b.count(); for (let i = 0; i < n; i++) { const l = await b.nth(i).getAttribute('aria-label'); if (re.test(l || '')) { await b.nth(i).click(); return 'aria'; } } },
    async () => { const b = p.getByRole('button', { name: re }); if (await b.count()) { await b.first().click(); return 'role'; } },
  ];
  for (const t of tries) { const how = await t().catch(() => null); if (how) return how; } return null;
}
// measure-dont-look: computed text color vs the nearest opaque ancestor background (alpha-composited), page overflow, tap targets.
(async () => { const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'reduce', timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
  await c.addInitScript(([e]) => { navigator.share = async () => {}; window.open = () => null; let ss = sessionStorage; if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, [EV]);
  const p = await c.newPage(); p.setDefaultTimeout(8000); await p.goto(ROOT, { waitUntil: 'networkidle' }); await p.waitForTimeout(1800);
  console.log('how', await openPart(p, /Calls to make/i)); await p.waitForTimeout(1400);
  const el = p.locator('.decopt-badge-wrap > span.decopt-why').first(); console.log('count', await el.count()); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  const info = await el.evaluate((t) => { const b = t.getBoundingClientRect(); const chain = []; for (let n = t; n; n = n.parentElement) for (const ps of [null, '::before', '::after']) { const s = getComputedStyle(n, ps); if (ps && (s.content === 'none' || s.content === 'normal')) continue; if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none') chain.push((n.tagName + '.' + String(n.className).slice(0, 40) + (ps || '')) + ' bg=' + s.backgroundColor + ' img=' + s.backgroundImage.slice(0, 90) + ' op=' + s.opacity); }
    return { box: [b.left, b.top, b.width, b.height].map(Math.round), fg: getComputedStyle(t).color, op: getComputedStyle(t).opacity, theme: document.documentElement.getAttribute('data-theme'), chain: chain.slice(0, 8), hover: t.closest(':hover') ? 1 : 0, focus: document.activeElement && document.activeElement.className }; });
  console.log(JSON.stringify(info, null, 1));
  await p.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}' }); await p.waitForTimeout(150);
  const [x, y, w, h] = info.box; await p.screenshot({ path: process.argv[2] + '/dark-390-calls-why.png', clip: { x: Math.max(0, x - 16), y: Math.max(0, y - 16), width: Math.min(w + 32, 390 - Math.max(0, x - 16)), height: h + 32 } });
  const shot = await p.screenshot({ type: 'png' }); const s = await p.evaluate(async ([b64, box]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const [x, y, w, h] = box; const o = new Set(); for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const d = cx.getImageData(Math.floor(x + (i + .5) * w / 7), Math.floor(y + (j + .5) * h / 5), 1, 1).data; o.add(d[0] + ',' + d[1] + ',' + d[2]); } return [...o]; }, [shot.toString('base64'), info.box]);
  console.log('bg pixels', s.join(' | ')); await b.close(); })();
