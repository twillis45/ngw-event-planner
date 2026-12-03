// #451 (.15): the older Invite page sheet (Share & invite, default shell). Signed out, E2E_TEST_ plan, non-GET aborted,
// share/clipboard/open stubbed. Measures as it opens: every color on screen, preview >= 60%, colors within 120px under
// or 64px beside, Layout after the colors; from 1024 the preview stays at the sheet's end; the preview iframe renders.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'b451'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_sc451', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: day(-12), date: day(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'e2e-test-sc451-code', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: day(10),
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };
const PANEL = '[data-invite-panel]';
const SIZES = (process.env.SIZES || '1194x834,834x1194,1024x1366,390x844,1440x900,1920x1080').split(',').map((x) => x.split('x').map(Number));
(async () => { const b = await chromium.launch(); let ok = 0, n = 0;
  for (const [W, H] of SIZES) for (const via of (process.env.VIA || 'url').split(',')) {
    const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (window.top !== window) return; if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'light'); }, EV);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); const r = { W, H, via };
    try { const base = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1';
      if (via === 'url') await p.goto(base + '&open=invite', { waitUntil: 'networkidle', timeout: 45000 });
      else { await p.goto(base, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1200);
        let door = null; for (const sel of ['.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: /Guests & invite|Share & invite/ }); if (await l.count()) { await l.first().click(); door = sel; } }
        if (!door) { const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: /Guests & invite|Share & invite/ }).first().click(); door = 'all'; } }
        r.door = door; await p.waitForTimeout(1200);
        const share = p.getByText(/^Share (&|and) invite/).filter({ visible: true }); r.share = await share.count(); if (r.share) { await share.first().click().catch(() => {}); await p.waitForTimeout(900); }
        const ip = p.locator('.sheet').last().getByText('Invite page', { exact: true }).filter({ visible: true }); r.ipBtn = await ip.count(); if (r.ipBtn) { await ip.first().scrollIntoViewIfNeeded(); await ip.first().click(); }
        else r.sheetText = (await p.locator('.sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300); }
      await p.locator('#sheet-title').filter({ hasText: 'Invite page' }).last().waitFor({ timeout: 15000 }); await p.locator(PANEL + ' [data-invite-preview]').waitFor({ state: 'visible', timeout: 15000 }); await p.waitForTimeout(1500);
      const where = () => p.evaluate((sel) => { const panel = document.querySelector(sel); let top = 0, bot = innerHeight;
        for (let n = panel.parentElement; n; n = n.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(n).overflowY)) { const q = n.getBoundingClientRect(); top = Math.max(top, q.top); bot = Math.min(bot, q.bottom); }
        const pr = panel.querySelector('[data-invite-preview]').getBoundingClientRect(); const s = panel.querySelector('[data-invite-colors]').getBoundingClientRect(); const lay = panel.querySelector('[role="radiogroup"][aria-label="Layout"]').getBoundingClientRect();
        const shown = (x) => Math.max(0, Math.min(x.bottom, bot) - Math.max(x.top, top)) / x.height; const beside = s.top < pr.bottom && s.bottom > pr.top;
        return { preview: +shown(pr).toFixed(2), colors: +shown(s).toFixed(2), beside, gap: Math.round(beside ? Math.max(pr.left - s.right, s.left - pr.right) : s.top - pr.bottom), layoutAfterColors: lay.top >= s.bottom, choices: panel.querySelectorAll('[data-invite-colors] [role="radio"]').length, previewH: Math.round(pr.height) }; }, PANEL);
      r.at = await where(); await p.screenshot({ path: path.join(OUT, `sheet-${W}x${H}-${via}.jpg`), type: 'jpeg', quality: 50 });
      r.previewText = (await p.locator(PANEL + ' [data-invite-preview]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60); r.previewLen = (await p.locator(PANEL + ' [data-invite-preview]').innerText().catch(() => '')).length;
      const fr = p.locator(PANEL + ' iframe[data-invite-preview], ' + PANEL + ' [data-invite-preview] iframe').first();
      if (await fr.count()) { const f = await (await fr.elementHandle()).contentFrame(); await p.waitForTimeout(2500); r.frameUrl = f ? f.url().slice(-60) : null; r.frameLen = f ? await f.evaluate(() => document.body.innerText.length).catch(() => 0) : 0; r.frameHead = f ? await f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 50)).catch(() => '') : ''; }
      else r.frame = 'no iframe (' + await p.locator(PANEL + ' [data-invite-preview]').evaluate((e) => e.tagName) + ')';
      if (W >= 1024) { await p.locator(PANEL).evaluate((x) => { for (let n = x.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) { n.scrollTop = n.scrollHeight; break; } }); await p.waitForTimeout(400); r.end = await where(); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    const a = r.at || {}; const ipad = [[1194, 834], [834, 1194], [1024, 1366]].some(([w, h]) => w === W && h === H);
    r.posts = posts.filter((y) => !/sentry|cloudflare|insights/i.test(y)); r.errs = errs;
    const frameOk = r.frame ? r.previewLen > 40 : (r.frameLen > 40 && !/chrome-error/.test(r.frameUrl || ''));
    r.ok = !r.err && frameOk && !errs.length && !r.posts.length && (!ipad || (a.colors >= 0.99 && a.preview >= 0.6 && (a.beside ? a.gap >= 0 && a.gap <= 64 : a.gap >= 0 && a.gap <= 120) && a.layoutAfterColors && (W < 1024 || (r.end && r.end.preview >= 0.6))));
    n++; if (r.ok) ok++; console.log((r.ok ? 'ok ' : 'BAD') + ' ' + JSON.stringify(r)); await c.close(); }
  console.log(`DONE ${ok}/${n}`); await b.close(); })();
