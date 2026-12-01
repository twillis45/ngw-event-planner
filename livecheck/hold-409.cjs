// #409 An open vendor card holds still after "Mark asked" and while typing in its Phone field, including where the
// browser does not anchor scrolling and the line above reflows late (600ms, 850ms). Made-up plan, writes aborted.
//   [WIDTHS=390,402,1194] node livecheck/hold-409.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-hold409'); fs.mkdirSync(OUT, { recursive: true });
const SHELLS = (process.env.SHELLS || 'default').split(',');
const MODES = (process.env.MODES || 'anchor,noanchor-late,phone').split(',');
const WIDTHS = (process.env.WIDTHS || '390,402,1194').split(',').map(Number); const H = { 390: 844, 402: 874, 1194: 834 };
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_h409', name: 'E2E_TEST_ Retirement dinner', type: 'Retirement Party', date: d(40), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', guestCount: 60, guestMode: 'count', guestCountSource: 'host', budget: [], guests: [], timeline: [],
  vendors: [{ id: 'v-a', name: 'Alder Rentals', category: 'Rentals', status: 'Quoted' }, { id: 'v-b', name: 'Birch Sound', category: 'DJ', status: 'Quoted' }, { id: 'v-cat', name: 'Example Rotisserie', contactName: 'Pat Example', category: 'Catering', status: 'Contracted', coiStatus: 'required' }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of SHELLS) for (const W of WIDTHS) for (const mode of MODES) { const r = { shell, W, mode }; const posts = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] }, hasTouch: W < 1300, isMobile: W < 700, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript(([e, na]) => { if (na) { const add = () => { const s = document.createElement('style'); s.textContent = '*{overflow-anchor:none !important}'; document.head.appendChild(s); }; if (document.head) add(); else document.addEventListener('DOMContentLoaded', add); }
      if (localStorage.getItem('ngw-hostv2-custom-events')) return; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, mode.startsWith('noanchor')]);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    const top = () => p.locator('.vcard.open').first().evaluate((x) => Math.round(x.getBoundingClientRect().top));
    try { await p.goto(B + ({ flags: '&shell=new&parts=new', shellnew: '&shell=new' }[shell] || ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      let opened = false; for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: /People you’re hiring/ }); if (!opened && await l.count()) { await l.first().click(); opened = true; } }
      if (!opened) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s2 = p.locator('[data-yp-section]:visible').filter({ hasText: /People you’re hiring/ }); if (await s2.count()) { await s2.first().click(); opened = true; } } }
      r.where = await p.evaluate(() => document.querySelector('.sheet .vcard') ? 'sheet' : (document.querySelector('[data-part]') ? 'part' : '?'));
      if (!opened) { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).first().click(); await p.waitForTimeout(500); await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: /People you’re hiring/ }).first().click(); }
      await p.waitForTimeout(1200);
      if (!(await p.locator('.vcard', { hasText: 'Example Rotisserie' }).count())) { const row = p.getByText('Example Rotisserie', { exact: false }).filter({ visible: true }); r.partRow = await row.count(); if (r.partRow) { await row.first().click(); await p.waitForTimeout(1200); } r.where2 = await p.evaluate(() => document.querySelector('.sheet .vcard.open') ? 'sheet-open' : document.querySelector('.sheet .vcard') ? 'sheet' : '?'); }
      if (!(await p.locator('.vcard.open').count())) await p.locator('.vcard', { hasText: 'Example Rotisserie' }).first().evaluate((x) => x.click());
      let last = null, same = 0; for (let i = 0; i < 40 && same < 4; i++) { await p.waitForTimeout(100); const n = await top(); same = n === last ? same + 1 : 0; last = n; }
      if (mode === 'phone') { const ph = p.locator('.vcard.open').getByLabel('Phone', { exact: true }).first(); await ph.scrollIntoViewIfNeeded(); await ph.click(); await p.waitForTimeout(300); const b0 = await top(); await p.keyboard.type('555'); await p.waitForTimeout(500); r.drift = (await top()) - b0; }
      else if (mode === 'noanchor-scroll') { const b0 = await top(); await p.locator('.vcard.open').getByRole('button', { name: /^Mark asked$/ }).first().evaluate((x) => x.click());
        await p.waitForTimeout(60); const box = await p.locator('.vcard.open').first().boundingBox(); await p.mouse.move(Math.min(box.x + 40, W - 10), Math.max(box.y + 20, 120)); await p.mouse.wheel(0, 300);
        await p.waitForTimeout(1800); r.drift = 0; r.moved = b0 - (await top()); r.scrollOk = r.moved >= 200; }
      else { const b0 = await top(); await p.locator('.vcard.open').getByRole('button', { name: /^Mark asked$/ }).first().evaluate((x, late) => { x.click(); if (late) { const n = () => document.querySelector('.fstat-note'); setTimeout(() => { const e = n(); if (e) { e.style.display = 'block'; e.style.maxWidth = '90px'; } }, 600); setTimeout(() => { const e = n(); if (e) e.style.maxWidth = '50px'; }, 850); } }, mode === 'noanchor-late');
        await p.waitForTimeout(1800); r.drift = (await top()) - b0; }
      await p.screenshot({ path: path.join(OUT, `${shell}-${W}-${mode}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x));
    r.ok = (r.scrollOk !== false) && r.drift !== undefined && Math.abs(r.drift) <= 2 && !errs.length && !r.error; res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();
